#!/usr/bin/env python3
"""Capture a local example in the same BrowserSkill profile as a reference.

The caller supplies a temporary, isolated local origin and a previously captured
reference. The command never opens the official site or submits a remote task.
"""
import argparse
import ipaddress
import json
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import urlsplit


def invoke(bsk, *args, session=None):
    command = [str(bsk), '--json', *args]
    if session:
        command.extend(['--session', session])
    result = subprocess.run(command, capture_output=True, text=True, timeout=55)
    try:
        data = json.loads(result.stdout)
    except ValueError as error:
        raise RuntimeError('BrowserSkill did not return JSON') from error
    if result.returncode or data.get('exit_code', 0):
        raise RuntimeError('BrowserSkill command failed: ' + str(data.get('message', data.get('code'))))
    return data


def evaluate(bsk, session, expression):
    result = invoke(bsk, 'evaluate', expression, session=session)
    if not result.get('ok'):
        raise RuntimeError('BrowserSkill evaluation failed')
    return result['value']


def wait_for(bsk, session, selector, state='attached'):
    result = invoke(bsk, 'wait-for-element', selector, '--state', state, '--timeout', '40s', session=session)
    if not result.get('satisfied'):
        raise RuntimeError('Element did not become ready: ' + selector)


def observe(bsk, session):
    return invoke(bsk, 'observe', '--max-tokens', '4000', session=session)['text']


def ref_for(observation, label):
    for line in observation.splitlines():
        line = line.strip()
        if line.startswith('@e') and ('button "' + label) in line and '[disabled]' not in line:
            return line.split()[0]
    raise RuntimeError('Enabled control not found in the latest observation: ' + label)


def expected_answer(reference):
    return '\n\n'.join(
        item['language'] + '\n' + item['content'] if item['type'] == 'code' else item['content']
        for item in reference['blocks']
    )


def capture(bsk, browser, origin, output, reference, scenario, focus_editor=False, replay_timing=None, client_filter='both'):
    session = None
    owns_storage = False
    owned_keys = ['team-harness.demo.v1', 'team-harness.composers.desktop.v1', 'team-harness.composers.mobile.v1', '__DC_STAT_UUID']

    def cleanup_storage():
        if evaluate(bsk, session, 'location.origin') != origin:
            raise RuntimeError('Unexpected origin; browser data was left untouched')
        # The mobile runtime can write asynchronously while its page is open.
        invoke(bsk, 'navigate', origin + '/qa-preflight', '--wait-until', 'domcontentloaded', '--timeout', '15s', session=session)
        check = evaluate(bsk, session, '({origin:location.origin,keys:Object.keys(localStorage)})')
        if check['origin'] != origin or any(key not in owned_keys for key in check['keys']):
            raise RuntimeError('Unexpected origin or storage key; browser data was left untouched')
        expression = '(()=>{for(const key of ' + json.dumps(owned_keys) + ')localStorage.removeItem(key);return localStorage.length})()'
        if evaluate(bsk, session, expression) != 0:
            raise RuntimeError('Task-owned browser storage remains')

    try:
        started = invoke(bsk, 'session', 'start', '--browser', browser, '--name', 'team-harness-matched-fixture', '--width', '1440', '--height', '1000')
        session = started['session_id']
        invoke(bsk, 'navigate', origin + '/qa-preflight', '--wait-until', 'domcontentloaded', '--timeout', '15s', session=session)
        initial = evaluate(bsk, session, '({origin:location.origin,local:localStorage.length,session:sessionStorage.length})')
        if initial != {'origin': origin, 'local': 0, 'session': 0}:
            raise RuntimeError('The chosen browser origin is not empty; refusing to alter it')
        owns_storage = True
        for client, viewport in [('desktop', [1416, 827]), ('mobile', [390, 844])]:
            if client_filter not in ('both', client):
                continue
            if client == 'mobile':
                cleanup_storage()
                invoke(bsk, 'emulate', '--width', '390', '--height', '844', '--dpr', '1', '--mobile', '--touch', session=session)
            invoke(bsk, 'navigate', origin + '/' + client + '/', '--wait-until', 'domcontentloaded', '--timeout', '15s', session=session)
            example = '[data-testid=assistant-example-demo-' + scenario + ']'
            wait_for(bsk, session, example if client == 'desktop' else '.mobile-examples-toggle')
            page = observe(bsk, session)
            if client == 'desktop':
                invoke(bsk, 'scroll-to', 'details:has(' + example + ') > summary', session=session)
                invoke(bsk, 'click', 'details:has(' + example + ') > summary', session=session)
            else:
                invoke(bsk, 'click', ref_for(page, '从这些想法开始'), session=session)
            page = observe(bsk, session)
            wait_for(bsk, session, example)
            invoke(bsk, 'scroll-to', example, session=session)
            invoke(bsk, 'click', example, session=session)
            page = observe(bsk, session)
            invoke(bsk, 'click', ref_for(page, '发送'), session=session)
            wait_for(bsk, session, '[data-testid=ai-answer][data-display-settled=true]', 'visible')
            replay = None
            if replay_timing:
                hour, minute, seconds = replay_timing
                # Only this capture origin is modified; the replayed timestamps
                # describe a recorded official reference, not local execution.
                replay = evaluate(bsk, session, '''(()=>{const data=JSON.parse(localStorage.getItem('team-harness.demo.v1')||'{}'),task=data.tasks?.find(item=>item.manusScenario===SCENARIO);if(!task||task.status!=='succeeded'||task.attempt!==1)throw new Error('Expected a completed first-attempt fixture');const date=new Date(),now=date.getTime(),start=HOUR===null?now-SECONDS*1000:new Date(date.getFullYear(),date.getMonth(),date.getDate(),HOUR,MINUTE,0,0).getTime();if((HOUR!==null&&start>now-3600000)||start+SECONDS*1000>now)throw new Error('Recorded time is not a completed turn');task.started=start;task.executionStartedAt=start;task.events=[{status:'queued',at:start},{status:'running',at:start},{status:'succeeded',at:start+SECONDS*1000}];localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return {startedAt:start,durationSeconds:SECONDS,source:HOUR===null?'recorded official elapsed duration':'recorded official presentation'}})()'''.replace('SCENARIO',json.dumps(scenario)).replace('HOUR','null' if hour is None else str(hour)).replace('MINUTE','null' if minute is None else str(minute)).replace('SECONDS',str(seconds)))
                invoke(bsk, 'reload', '--wait-until', 'domcontentloaded', '--timeout', '15s', session=session)
                wait_for(bsk, session, '[data-testid=ai-answer][data-display-settled=true]', 'visible')
                if hour is not None:
                    wait_for(bsk, session, '[data-testid=turn-time-divider]')
            if scenario != 'website':
                wait_for(bsk, session, '[data-testid=turn-followups] [data-followup-id]')
            else:
                # The saved official website reference has the first process open.
                wait_for(bsk, session, '[data-testid=progress-toggle]')
                expanded = evaluate(bsk, session, "document.querySelector('[data-testid=progress-toggle]').getAttribute('aria-expanded')")
                if expanded != 'true':
                    invoke(bsk, 'click', '[data-testid=progress-toggle]', session=session)
            if focus_editor:
                invoke(bsk, 'click', '[data-primary-editor=true]', session=session)
            invoke(bsk, 'scroll-to', '[data-user-message]', session=session)
            invoke(bsk, 'wheel', '--delta-y', '-20000', session=session)
            data = evaluate(bsk, session, '''(async()=>{await document.fonts.ready;const a=document.querySelector('[data-testid=ai-answer]'),u=document.querySelector('[data-user-message] [data-message-role=user]'),bubble=document.querySelector('[data-testid=user-bubble]'),band=document.querySelector('[data-testid=composer-activity]'),code=a?.querySelector('.md-code-block,.md-code'),pre=code?.querySelector('pre'),banner=code?.querySelector('[data-code-block-banner],header');let sc=u;while(sc&&!(sc.scrollHeight>sc.clientHeight+1&&/(auto|scroll)/.test(getComputedStyle(sc).overflowY)))sc=sc.parentElement;return {prompt:u?.innerText,promptTop:bubble?.getBoundingClientRect().top,answer:a?.innerText,answerLead:a?.querySelector('[data-answer-block-id$=":text"]')?.innerText,documentPreview:a?.querySelector('[data-answer-block-id$=":block:0"]')?.innerText,suggestions:[...document.querySelectorAll('[data-testid=suggestion-text]')].map(x=>x.innerText),viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,scrollTop:sc?.scrollTop,userAgent:navigator.userAgent,statusOnly:band?.getAttribute('data-status-only'),disabled:band?.disabled===true||band?.getAttribute('disabled')==='true'||band?.getAttribute('aria-disabled')==='true',bandTag:band?.tagName,codeColor:code&&getComputedStyle(code).backgroundColor,preColor:pre&&getComputedStyle(pre).backgroundColor,bannerColor:banner&&getComputedStyle(banner).backgroundColor,codeToken:code&&getComputedStyle(code).getPropertyValue('--th-chat-code-bg')}})()''')
            data['geometry'] = evaluate(bsk, session, '''(()=>{const selectors=['[data-testid=conversation-page]','[data-testid=chat-transcript]','[data-assistant-message]','[data-testid=turn-activity]','[data-testid=progress-toggle]','[data-testid=progress-toggle] span','[data-testid=ai-answer]','[data-testid=user-bubble]','[data-testid=ai-answer] p','[data-testid=ai-answer] p code','[data-testid=ai-answer] pre'];return Object.fromEntries(selectors.map(selector=>{const node=document.querySelector(selector);if(!node)return [selector,null];const rect=node.getBoundingClientRect(),style=getComputedStyle(node);return [selector,{left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom,width:rect.width,height:rect.height,font:style.font,margin:style.margin,padding:style.padding,background:style.backgroundColor,scrollLeft:node.scrollLeft,scrollWidth:node.scrollWidth,clientWidth:node.clientWidth}]}))})()''')
            data['focus'] = evaluate(bsk, session, '''(()=>{const editor=document.querySelector('[data-primary-editor=true]'),active=document.activeElement;return {editorFocused:!!editor&&(editor===active||editor.contains(active)),activeTag:active?.tagName}})()''')
            if scenario == 'spreadsheet':
                data['progressHitTest'] = evaluate(bsk, session, '''(()=>{const b=document.querySelector('[data-testid=progress-toggle]');if(!b)return null;const r=b.getBoundingClientRect(),x=r.left+Math.min(r.width/2,30);return {bounds:{top:r.top,bottom:r.bottom},points:[r.top-8,r.bottom+8].map(y=>({y,stack:document.elementsFromPoint(x,y).slice(0,8).map(hit=>({inside:b.contains(hit),tag:hit.tagName,class:typeof hit.className==='string'?hit.className:''}))})),zIndex:getComputedStyle(b).zIndex}})()''')
            if replay:
                replay['rendered'] = evaluate(bsk, session, '''(()=>({time:document.querySelector('[data-testid=turn-time-divider]')?.textContent??null,work:document.querySelector('[data-testid=progress-toggle]')?.textContent}))()''')
                data['recordedTimingReplay'] = replay
                if hour is None and replay['rendered']['time'] is not None:
                    raise RuntimeError(client + ' recent replay unexpectedly displays a historical date')
            if focus_editor and not data['focus']['editorFocused']:
                raise RuntimeError(client + ' editor focus was not retained for the capture')
            shot = output / (client + '-top.png')
            invoke(bsk, 'screenshot', '--out', str(shot.resolve()), session=session)
            (output / (client + '-content.json')).write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
            if scenario == 'website':
                # This first turn was captured before a real follow-up, and has
                # no suggestion cards. Compare the visible response ignoring
                # only layout whitespace, not its words or punctuation.
                prompt = reference['mainText'].splitlines()[2]
                if data['prompt'] != prompt or ''.join(data['answer'].split()) != ''.join(reference['reply'].split()):
                    raise RuntimeError(client + ' rendered website prompt or reply differs from the reference')
            elif scenario in ('document', 'spreadsheet', 'code'):
                lead = data.get('answerLead') or ''
                annotation = {'document': ' （本地演示：仅提供内容预览）', 'spreadsheet': ' （本地演示：仅提供统计摘要）'}.get(scenario)
                if annotation:
                    if annotation not in lead:
                        raise RuntimeError(client + ' recorded file must disclose its preview-only boundary')
                    lead = lead.replace(annotation, '')
                if data['prompt'] != reference['prompt'] or ''.join(lead.split()) != ''.join(reference['reply'].split()):
                    raise RuntimeError(client + ' rendered recorded prompt or answer differs from the reference')
            elif scenario == 'question':
                answer = data['answer']
            else:
                lead = data.get('answerLead') or ''
                annotation = ' （本地演示：仅提供内容预览）'
                if annotation not in lead:
                    raise RuntimeError(client + ' recorded file must disclose its preview-only boundary')
                answer = lead.replace(annotation, '').strip()
            if scenario in ('question', 'research') and (data['prompt'] != reference['prompt'] or answer != expected_answer(reference).strip() or data['suggestions'] != reference['suggestions']):
                raise RuntimeError(client + ' rendered content differs from the reference')
            if scenario == 'research' and not all(value in (data.get('documentPreview') or '') for value in ('浏览器本地存储三种常见方式比较','先给结论','References')):
                raise RuntimeError(client + ' recorded document preview is missing content')
            if data['viewport'] != viewport or data['dpr'] != 1 or data['scrollTop'] != 0 or not 48 <= data.get('promptTop', -1) < 200:
                raise RuntimeError(client + ' viewport, DPR or scroll position differs from the reference')
            if scenario == 'question' and (str(data.get('statusOnly')).lower() != 'true' or not data.get('disabled')):
                raise RuntimeError(client + ' ordinary completion must not open a fabricated work panel')
            print('PASS', client, 'matched content and capture conditions', flush=True)
        cleanup_storage()
        owns_storage = False
    except Exception:
        if session:
            try:
                invoke(bsk, 'screenshot', '--out', str((output / 'failure.png').resolve()), session=session)
            except Exception as error:
                print('Failure screenshot unavailable:', error, file=sys.stderr, flush=True)
            # Keep the page state and the session-scoped browser diagnostics:
            # an empty screenshot alone cannot distinguish a failed boot from
            # a navigation or resource failure. This session only visits the
            # caller's isolated, private-IP demo origin.
            diagnostics = {}
            try:
                diagnostics['page'] = evaluate(bsk, session, '''(()=>({path:location.pathname,readyState:document.readyState,title:document.title,bodyChildren:document.body?.children.length,bodyTextLength:document.body?.innerText.length,appChildren:document.querySelector('#app')?.children.length,resources:performance.getEntriesByType('resource').map(x=>({path:new URL(x.name).pathname,transferSize:x.transferSize,duration:x.duration}))}))()''')
            except Exception as error:
                diagnostics['pageError'] = str(error)
            for command in ('console', 'network'):
                try:
                    diagnostics[command] = invoke(bsk, command, '--limit', '200', session=session)
                except Exception as error:
                    diagnostics[command + 'Error'] = str(error)
            (output / 'failure-diagnostics.json').write_text(json.dumps(diagnostics, ensure_ascii=False, indent=2) + '\n')
        raise
    finally:
        if session:
            if owns_storage:
                try:
                    cleanup_storage()
                except Exception as error:
                    print('Browser storage cleanup needs attention:', error, file=sys.stderr, flush=True)
            try:
                invoke(bsk, 'emulate', '--off', session=session)
            except Exception:
                pass
            try:
                invoke(bsk, 'session', 'stop', session)
            except Exception as error:
                print('BrowserSkill session cleanup needs attention:', error, file=sys.stderr, flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--bsk', required=True, type=Path, help='Existing BrowserSkill CLI wrapper')
    parser.add_argument('--browser', required=True, help='Verified BrowserSkill browser instance or label')
    parser.add_argument('--origin', required=True, help='Temporary private-IP origin serving the compiled demo')
    parser.add_argument('--reference', required=True, type=Path, help='Locally captured official content JSON')
    parser.add_argument('--output', required=True, type=Path, help='New private evidence directory')
    parser.add_argument('--scenario', default='question', choices=['question','research','document','spreadsheet','code','website'], help='Recorded example id')
    parser.add_argument('--client', default='both', choices=['both','desktop','mobile'], help='Capture one client or both')
    parser.add_argument('--focus-editor', action='store_true', help='Retain and verify editor focus before capturing')
    parser.add_argument('--recorded-time', help='Replay a captured local-clock timestamp as HH:MM (requires --recorded-duration)')
    parser.add_argument('--recorded-duration', type=int, help='Replay captured work duration in seconds; without a timestamp keep the turn recent')
    args = parser.parse_args()
    parsed = urlsplit(args.origin)
    try:
        private_ip = ipaddress.ip_address(parsed.hostname or '').is_private
    except ValueError:
        private_ip = False
    if parsed.scheme != 'http' or not private_ip or not parsed.port or parsed.port == 3004 or parsed.username or parsed.password or parsed.path not in ('', '/') or parsed.query or parsed.fragment:
        raise SystemExit('Use a private-IP temporary origin with an explicit port other than 3004')
    replay_timing = None
    if args.recorded_time is not None or args.recorded_duration is not None:
        match = re.fullmatch(r'([01]\d|2[0-3]):([0-5]\d)', args.recorded_time) if args.recorded_time else None
        if (args.recorded_time and not match) or args.recorded_duration is None or not 0 <= args.recorded_duration < (86400 if match else 3600):
            raise SystemExit('Provide a valid optional --recorded-time HH:MM and --recorded-duration from 0 to less than 86400 seconds (or less than one hour for a recent turn)')
        replay_timing = (int(match.group(1)) if match else None, int(match.group(2)) if match else None, args.recorded_duration)
    args.output.mkdir(parents=True, exist_ok=False)
    reference = json.loads(args.reference.read_text())
    capture(args.bsk, args.browser, args.origin.rstrip('/'), args.output, reference, args.scenario, args.focus_editor, replay_timing, args.client)


if __name__ == '__main__':
    main()
