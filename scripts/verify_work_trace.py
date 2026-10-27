"""Public activity and final delivery through both compiled clients."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker, composer_tool


def verify_work_trace(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check):
    click = role_clicker(command)
    for client in ('desktop', 'mobile'):
        command('set', 'viewport', '1440' if client == 'desktop' else '390', '900' if client == 'desktop' else '844')
        reset_desktop(desktop, click, wait)
        if client == 'mobile':
            mobile()
        no_overflow()
        screenshot('assistant-ui-20261022/trace-' + client + '-home.png')
        command('fill', '[data-primary-editor=true]', '生成需求文档：公开过程与最终交付验收')
        command('press', 'Enter')
        wait(f"{STORE}.tasks[0].status==='running'")
        task_id = evaluate(f'{STORE}.tasks[0].id')
        turn = '[data-turn-id="' + task_id + '"]'
        groups = turn + ' [data-step-group-id]'
        wait('document.querySelector(' + json.dumps(groups) + ')?.dataset.state===\'running\'')
        # Freeze the existing mock run at a known point; no browser/user data is shared.
        evaluate("(()=>{const data=" + STORE + ";const task=data.tasks.find(item=>item.id===" + json.dumps(task_id) + ");task.started=Date.now()-2300;task.pausedAt=Date.now();localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait('document.querySelector(' + json.dumps(groups) + ')?.dataset.state===\'waiting\'')
        assert evaluate('!document.querySelector(' + json.dumps(turn + ' [data-testid=step-status-glyph]') + ')')
        assert evaluate('document.querySelector(' + json.dumps(turn + ' [data-step-item-id]') + ')?.textContent.length>0')
        screenshot('assistant-ui-20261022/trace-' + client + '-waiting.png')
        assert evaluate("document.querySelector('[data-testid=composer-activity]')?.dataset.state==='waiting'"), 'waiting is reflected above the editor'
        check(client + ' waiting preserves public activity without a completion glyph')

        evaluate("(()=>{const data=" + STORE + ";const task=data.tasks.find(item=>item.id===" + json.dumps(task_id) + ");task.started=Date.now()-4300;delete task.pausedAt;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait('document.querySelectorAll(' + json.dumps(groups) + ').length===2')
        assert evaluate('Array.from(document.querySelectorAll(' + json.dumps(groups) + ')).map(node=>node.dataset.state).join(\',\')===\'completed,running\'')
        assert evaluate('document.querySelector(' + json.dumps(turn+' [data-testid=progress-toggle]') + ')?.getAttribute(\'aria-expanded\')===\'true\''), 'running progress opens by default'
        command('focus', groups + ' [data-testid=step-group-toggle]')
        command('press', 'Enter')
        wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).status==='succeeded'")
        wait('document.querySelector(' + json.dumps(turn + ' [data-testid=task-result]') + ')!==null')
        assert evaluate('document.querySelectorAll(' + json.dumps(groups + ' [data-testid=step-group-toggle][aria-expanded=true]') + ').length===1'), 'explicitly opened process stays open'
        assert evaluate('document.querySelectorAll(' + json.dumps(groups + ' [data-testid=step-group-toggle][aria-expanded=false]') + ').length===1'), 'untouched process folds on final delivery'
        assert evaluate('document.querySelector(' + json.dumps(turn + ' [data-testid=ai-answer]') + ')?.textContent.length>0')
        command('click', groups + ' [data-testid=step-group-toggle][aria-expanded=true]')
        command('click', groups + ' [data-testid=step-group-toggle][aria-expanded=false]')
        assert evaluate('document.querySelector(' + json.dumps(turn + ' [data-testid=ai-answer]') + ')?.textContent.length>0'), 'process disclosure must not hide the final answer'
        command('click', groups + ' [data-testid=step-group-toggle][aria-expanded=true]')
        wait("document.querySelector('[data-testid=composer-activity]')?.dataset.state==='completed'")
        assert evaluate("document.querySelector('[data-testid=composer-activity]').dataset.taskId==="+json.dumps(task_id)), 'status band targets the current turn'
        assert evaluate("(()=>{const b=document.querySelector('[data-testid=composer-activity]'),e=document.querySelector('[data-testid=task-composer-editor]');const h=e.getBoundingClientRect().top-b.getBoundingClientRect().top;return h>=44&&h<=48})()"), 'compact status band keeps a full touch target above the editor'
        assert evaluate("(()=>{const e=document.querySelector('[data-testid=task-composer-editor]'),r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+8))})()"), 'status band must not cover the top of the editor'

        assert evaluate("(()=>{const b=document.querySelector('[data-testid=composer-activity]');const e=document.querySelector('[data-primary-editor=true]');const r=b.getBoundingClientRect();return r.top<e.getBoundingClientRect().top&&r.top>=0&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+20))})()"), 'status band is visible and clickable above the editor'
        if client == 'mobile':
            assert evaluate("document.querySelector('[data-testid=composer-activity] [data-icon=check] img')?.src.includes('/success/check.svg')"), 'mobile completion icon uses the success resource tone'
        assert evaluate('Array.from(document.querySelectorAll(' + json.dumps(groups) + ')).every(group=>Array.from(group.querySelectorAll("[data-step-item-id]")).some(item=>!item.querySelector("[data-testid=step-tool-title]")))'), 'folding tools preserves narration in every stage'
        wait('!!document.querySelector(' + json.dumps(turn + ' [data-testid=turn-completion]') + ')')
        assert evaluate("(()=>{const label=document.querySelector("+json.dumps(turn+' [data-testid=turn-completion]')+");const probe=document.createElement('span');probe.style.color='var(--success)';label.appendChild(probe);const expected=getComputedStyle(probe).color;probe.remove();return getComputedStyle(label).color===expected})()"),'completed text uses the same success color on both clients'
        screenshot('assistant-ui-20261022/trace-' + client + '-completed.png')
        command('click', '[data-testid=composer-activity]')
        wait('!!document.querySelector(' + json.dumps('[data-detail-task="'+task_id+'"]') + ')')
        assert evaluate(f"{STORE}.tasks[0].id==={json.dumps(task_id)} && {STORE}.tasks[0].status==='succeeded'"), 'opening the band reads the same completed turn without executing again'
        command('click', 'aside[data-open=true] header [aria-label=关闭]' if client == 'desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        wait("document.getAnimations().every(a=>a.effect?.getTiming().iterations===Infinity||a.playState==='finished')")
        result_trigger=turn+(' [data-preview-open]' if client=='desktop' else ' [data-testid=task-result]')
        command('scrollintoview',result_trigger)
        wait("(()=>{const b=document.querySelector("+json.dumps(result_trigger)+");const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
        command('click',result_trigger)
        wait("!!document.querySelector('aside[data-open=true],.mobile-preview')")
        command('click', 'aside header [aria-label=关闭]' if client == 'desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        check(client + ' final answer, default folding, explicit expansion and artifact open/close')

        command('fill', '[data-primary-editor=true]', '生成停止测试文档')
        command('press', 'Enter')
        wait(f'{STORE}.tasks[0].id!=={json.dumps(task_id)}')
        stopped_id = evaluate(f'{STORE}.tasks[0].id')
        assert evaluate('!!document.querySelector(' + json.dumps(turn+' [data-testid=turn-completion]') + ')'), 'previous turn completion stays visible during the new turn'
        assert evaluate("document.querySelector('[data-testid=composer-activity]')?.dataset.taskId==="+json.dumps(stopped_id)), 'only the new execution owns the composer band'
        command('fill', '[data-primary-editor=true]', '停止后保留的草稿')
        if client == 'mobile':
            command('set', 'viewport', '320', '568')
            assert evaluate("!document.querySelector('[data-testid=build-trigger]') && !document.querySelector('[aria-label=模型与模式]') && !!document.querySelector('[aria-label=选择连接器]') && !!document.querySelector('[aria-label=执行位置]')"), 'narrow composer starts with materials, connectors, environment and send controls'
        wait("document.querySelector('[data-testid=composer-stop]')!==null && document.querySelector('[data-testid=composer-send]')!==null")
        assert evaluate("Array.from(document.querySelectorAll('[data-testid=composer-stop],[data-testid=composer-send]')).every(node=>{const r=node.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1})"), 'stop and queue send remain visible with a draft'
        no_overflow()
        click('停止')
        wait(f"{STORE}.tasks[0].status==='cancelled'")
        stopped = '[data-turn-id="' + stopped_id + '"]'
        wait('document.querySelector(' + json.dumps(stopped + ' [data-step-group-id][data-state=stopped]') + ')!==null')
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='停止后保留的草稿'")
        assert evaluate('!document.querySelector(' + json.dumps(stopped + ' [data-testid=step-status-glyph]') + ')')
        assert evaluate("document.querySelector('[data-testid=composer-activity]')?.dataset.state==='stopped'")
        count = evaluate(f'{STORE}.tasks.length')
        wait("document.querySelector(" + json.dumps(stopped + " [data-testid=ai-answer]") + ")?.getAttribute('data-display-settled')==='true'")
        wait("document.getAnimations().every(a=>a.effect?.getTiming().iterations===Infinity||a.playState==='finished')")
        command('scrollintoview',stopped+' [data-testid=turn-continue]')
        wait("(()=>{const b=document.querySelector("+json.dumps(stopped+' [data-testid=turn-continue]')+");const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
        command('click',stopped+' [data-testid=turn-continue]')
        wait("document.activeElement===document.querySelector('[data-primary-editor=true]') && document.querySelector('[data-primary-editor=true]').dataset.editorSource==='停止后保留的草稿\\n\\n继续完成上一条任务'")
        assert evaluate(f'{STORE}.tasks.length') == count
        assert evaluate('!document.querySelector(' + json.dumps(stopped + ' [data-testid=turn-retry]') + ')')
        screenshot('assistant-ui-20261022/trace-' + client + '-stopped.png')
        check(client + ' stop preserves public process; continue appends to the draft without submitting')
        if client == 'mobile':
            command('set', 'viewport', '390', '844')

        command('fill', '[data-primary-editor=true]', '生成失败恢复测试文档')
        command('press', 'Enter')
        wait(f'{STORE}.tasks[0].id!=={json.dumps(stopped_id)}')
        failed_id = evaluate(f'{STORE}.tasks[0].id')
        evaluate("(()=>{const data=" + STORE + ";data.tasks[0].failFirst=true;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait(f"{STORE}.tasks[0].status==='failed'")
        failed = '[data-turn-id="' + failed_id + '"]'
        wait('document.querySelector(' + json.dumps(failed + ' [data-step-group-id][data-state=failed]') + ')!==null')
        assert evaluate('document.querySelector(' + json.dumps(failed + ' [data-testid=progress-toggle]') + ')?.getAttribute(\'aria-expanded\')===\'true\''), 'failure keeps the public progress open unless the user chose otherwise'
        assert evaluate('!document.querySelector(' + json.dumps(failed + ' [data-step-group-id][data-state=failed] [data-testid=step-status-glyph]') + ')')
        assert evaluate('!document.querySelector(' + json.dumps(failed + ' [data-testid=turn-completion]') + ')')
        assert evaluate("document.querySelector('[data-testid=composer-activity]')?.dataset.state==='failed'")
        assert evaluate('!document.querySelector(' + json.dumps(failed + ' [data-testid=turn-failure-hint]') + ')'),'retry block is the single failure notice'
        evaluate("(()=>{const data="+STORE+";data.tasks[0].answer='**中断内容';delete data.tasks[0].answerContents;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait('document.querySelector(' + json.dumps(failed + ' [data-testid=ai-answer] strong') + ')?.textContent===' + json.dumps('中断内容'))
        assert evaluate(STORE+".tasks[0].answer==='**中断内容'"),'display repair preserves original interrupted content'
        screenshot('assistant-ui-20261022/trace-' + client + '-failed.png')
        command('fill', '[data-primary-editor=true]', '重试后保留的草稿')
        evaluate("""(()=>{window.__traceFrames=[];window.__traceCapture=true;const frame=()=>{if(!window.__traceCapture)return;window.__traceFrames.push([...document.querySelectorAll('[data-trace-slice]')].map(node=>({motion:node.dataset.traceMotion,inert:node.inert,ids:[...node.querySelectorAll('[data-step-item-id]')].map(item=>item.dataset.stepItemId)})));requestAnimationFrame(frame)};requestAnimationFrame(frame)})()""")
        click('重新执行本轮')
        wait(f"{STORE}.tasks[0].attempt===2 && ['queued','running'].includes({STORE}.tasks[0].status)")
        wait('document.querySelector(' + json.dumps(failed + ' [data-step-group-id]') + ')?.dataset.state===\'running\'')
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='重试后保留的草稿'")
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        wait('document.querySelector(' + json.dumps(failed + ' [data-testid=ai-answer]') + ')?.getAttribute(\'data-display-settled\')===\'true\'')
        wait('document.querySelector(' + json.dumps(failed + ' [data-testid=progress-toggle]') + ')?.getAttribute(\'aria-expanded\')===\'false\'')
        assert evaluate("(()=>{window.__traceCapture=false;const exits=window.__traceFrames.flat().filter(frame=>frame.motion==='exit');return exits.length>0&&exits.every(frame=>frame.inert)})()"), 'real retry retains exiting process rows and removes them from keyboard interaction'
        assert evaluate(f'{STORE}.artifacts.filter(item=>item.taskId==={json.dumps(failed_id)}).length===1')
        assert evaluate('document.querySelectorAll(' + json.dumps(failed + ' [data-step-group-id] [data-testid=step-group-toggle][aria-expanded=false]') + ').length===2')
        no_overflow()
        check(client + ' failure retry resets activity, preserves draft and delivers one artifact')
        evaluate("(()=>{const data=" + STORE + ";data.theme='dark';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        command('mouse','move','0','0')
        wait("(()=>{const label=document.querySelector("+json.dumps(failed+' [data-testid=step-group-title]')+");if(!label)return false;const probe=document.createElement('span');probe.style.color='var(--muted)';label.appendChild(probe);const expected=getComputedStyle(probe).color;probe.remove();return getComputedStyle(label).color===expected})()")
        assert evaluate("getComputedStyle(document.querySelector('.screen')||document.documentElement).filter==='none'"), 'icon colors must not invert the entire dark page'
        no_overflow()
        screenshot('assistant-ui-20261022/trace-' + client + '-dark.png')
        check(client + ' public process follows the dark theme palette')
        # A terminal run can arrive before its final answer; preserve its last operation.
        evaluate("(()=>{const data="+STORE+";data.tasks[0].answerDeliveryKind='progress';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait('document.querySelector(' + json.dumps(failed + ' [data-testid=progress-toggle]') + ')?.getAttribute(\'aria-expanded\')===\'true\'')
        assert evaluate('!!document.querySelector(' + json.dumps(failed + ' [data-step-group-id]:last-child [data-tool-status=succeeded]') + ')'), 'terminal progress retains the last completed tool without manual expansion'
        assert evaluate('!document.querySelector(' + json.dumps(failed + ' [data-testid=turn-completion]') + ')')
        assert evaluate("document.querySelector('[data-testid=composer-activity]')?.textContent.includes('执行记录')"), 'terminal progress does not claim final delivery'
        no_overflow()
        screenshot('assistant-ui-20261022/trace-' + client + '-terminal-progress.png')
        check(client + ' terminal run without final delivery keeps its last operation visible')
        evaluate("(()=>{const data="+STORE+";const task=data.tasks[0];task.answerDeliveryKind='result';delete task.answer;delete task.answerContents;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait("document.querySelector('[data-testid=composer-activity]')?.textContent.includes('任务已完成')")
        wait('!!document.querySelector(' + json.dumps(failed + ' [data-testid=turn-completion]') + ')')
        check(client + ' legacy final reply and activity band agree on delivery')
        verify_chat_takeover(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,client)


def verify_chat_takeover(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,client):
    click=role_clicker(command)
    reset_desktop(desktop,click,wait)
    if client=='mobile':mobile()
    command('fill','[data-primary-editor=true]','你好')
    command('press','Enter')
    wait(f"{STORE}.tasks[0].chatOnly===true")
    task_id=evaluate(f'{STORE}.tasks[0].id')
    machine_id=evaluate(f'{STORE}.tasks[0].machineId')
    machine_name=evaluate(f'{STORE}.machines.find(m=>m.id==={json.dumps(machine_id)}).name')
    # Keep the queued chat available while navigating real control actions.
    evaluate("(()=>{const data="+STORE+";data.tasks[0].started=Date.now()+60000;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
    command('reload')
    wait("!!document.querySelector('[data-primary-editor=true]')")
    conversation_route=evaluate('location.hash')
    assert evaluate("!document.querySelector('[data-testid=composer-activity]')"), 'ordinary chat stays quiet'
    command('fill','[data-primary-editor=true]','接管后保留的草稿')
    composer_tool(command,evaluate,wait,'执行位置')
    command('find','role','menuitem' if client=='desktop' else 'button','click','--name','管理运行环境','--exact')
    wait('!!document.querySelector('+json.dumps('[data-capability-object="'+machine_id+'"]')+')')
    command('click','[data-capability-object="'+machine_id+'"]')
    command('find','role','tab','click','--name','屏幕','--exact')
    click('体验等待接管')
    wait(f"{STORE}.tasks[0].pausedAt!==undefined")
    command('click','[data-settings-dialog] [aria-label=关闭]')
    wait("document.querySelector('[data-testid=composer-activity]')?.dataset.state==='waiting'")
    assert evaluate("document.querySelector('[data-testid=composer-activity]').dataset.taskId==="+json.dumps(task_id)), 'takeover band belongs to the paused chat'
    no_overflow();screenshot('assistant-ui-20261022/trace-'+client+'-chat-takeover.png')
    command('click','[data-testid=composer-activity]')
    wait("Array.from(document.querySelectorAll('[data-settings-dialog] h2,[data-settings-dialog] [role=heading]')).some(n=>n.textContent==="+json.dumps(machine_name)+")")
    command('find','role','tab','click','--name','屏幕','--exact')
    click('接管屏幕');click('交还 Bot')
    wait(f"{STORE}.tasks[0].pausedAt===undefined")
    command('click','[data-settings-dialog] [aria-label=关闭]')
    wait("!document.querySelector('[data-settings-dialog]')&&!document.querySelector('[data-testid=composer-activity]')")
    assert evaluate('location.hash')==conversation_route, 'control round trip preserves the conversation route'
    assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='接管后保留的草稿'"), 'control round trip preserves the chat draft'
    evaluate("(()=>{const data="+STORE+";data.tasks[0].started=Date.now()-9000;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
    command('reload');wait(f"{STORE}.tasks[0].status==='succeeded'")
    assert evaluate(f"!{STORE}.tasks[0].artifactId&&!document.querySelector('[data-testid=composer-activity]')"), 'released chat completes without manufacturing an artifact or work card'
    check(client+' queued chat takeover: native request, original-machine recovery, release, draft preservation and quiet completion')
