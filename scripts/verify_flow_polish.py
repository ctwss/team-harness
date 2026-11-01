"""Live response motion and width changes through the compiled Web clients."""
from verify_helpers import composer_tool, install_long_fixture
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_flow_polish(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check):
    click = role_clicker(command)
    for client in ('desktop', 'mobile'):
        command('set', 'viewport', '1440', '900')
        reset_desktop(desktop, click, wait)
        if client == 'mobile':
            command('set', 'viewport', '834', '1194')
            mobile()
        command('fill', '[data-primary-editor=true]', '请设计并实现一个简洁的产品发布网页')
        # Capture actual browser frames, including entry/exit frames between commands.
        evaluate("""(()=>{window.__flowFrames=[];let remaining=720;const frame=()=>{const turn=Array.from(document.querySelectorAll('[data-turn-id][data-latest=true]')).find(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden');if(turn){const answer=turn.querySelector('[data-testid=ai-answer]'),toggle=turn.querySelector('[data-testid=progress-toggle]');window.__flowFrames.push({state:turn.dataset.state,waiting:!!turn.querySelector('[data-testid=response-wait]'),streaming:answer?.getAttribute('data-streaming')==='true',length:answer?.textContent.length??0,settled:answer?.getAttribute('data-display-settled'),expanded:toggle?.getAttribute('aria-expanded'),moving:document.getAnimations().some(a=>a.effect?.getTiming().iterations!==Infinity&&a.playState==='running')})}if(--remaining>0)requestAnimationFrame(frame)};requestAnimationFrame(frame)})()""")
        command('press', 'Enter')
        wait("!!document.querySelector('[data-testid=ai-answer][data-streaming=true]')")
        screenshot('flow-polish/' + client + '-streaming.png')
        task_id = evaluate(f'{STORE}.tasks[0].id')
        turn = '[data-turn-id="' + task_id + '"]'
        wait('document.querySelector(' + json.dumps(turn) + ')?.dataset.state===\'succeeded\'')
        wait('document.querySelector(' + json.dumps(turn + ' [data-testid=progress-toggle]') + ')?.getAttribute(\'aria-expanded\')===\'false\'')
        frames=evaluate("({count:window.__flowFrames.length,waiting:window.__flowFrames.some(f=>f.waiting),streaming:window.__flowFrames.some(f=>f.streaming),moving:window.__flowFrames.some(f=>f.moving),increments:window.__flowFrames.filter((f,i,a)=>i&&f.streaming&&f.length>a[i-1].length).length,earlyCollapse:window.__flowFrames.some(f=>f.state==='succeeded'&&f.settled==='false'&&f.expanded==='false')})")
        print(client,frames,flush=True)
        assert frames['waiting'] and frames['streaming'] and frames['moving'], frames
        assert frames['increments']>4 and not frames['earlyCollapse'], 'visible text advances across frames and final process waits for its tail: '+str(frames)
        assert evaluate('!document.querySelector(' + json.dumps(turn + ' [data-streaming=true]') + ')'), 'terminal response stops streaming motion'
        toggle = turn + ' [data-testid=progress-toggle]'
        command('scrollintoview', toggle)
        command('click', toggle)
        command('click', toggle)
        command('click', toggle)
        wait('document.querySelector(' + json.dumps(toggle) + ')?.getAttribute(\'aria-expanded\')===\'true\'')
        assert evaluate('!document.querySelector(' + json.dumps(turn + ' .th-disclosure') + ').inert'), 'rapid toggles leave final content interactive'
        command('click', toggle)
        wait('getComputedStyle(document.querySelector(' + json.dumps(turn + ' .th-disclosure') + ')).visibility===\'hidden\'')
        assert evaluate('document.querySelector(' + json.dumps(turn + ' .th-disclosure') + ').inert'), 'collapsed content cannot receive keyboard focus'
        screenshot('flow-polish/' + client + '-completed.png')
        no_overflow()
        check(client + ' real send: waiting, streamed response, entry motion, completion, rapid disclosure and inert closed content')
        if client == 'desktop':
            command('fill','[data-primary-editor=true]','保留桌面缩窄后的草稿')
            artifact=evaluate(f'{STORE}.tasks[0].artifactId')
            command('scrollintoview','[data-preview-open="' + artifact + '"]')
            command('click','[data-preview-open="' + artifact + '"]')
            wait("!!document.querySelector('aside[data-open=true]')")
            evaluate("void(window.__desktopPreview=document.querySelector('aside[data-open=true]'))")
            command('focus','[data-primary-editor=true]')
            command('set','viewport','800','700')
            wait("!!document.querySelector('[data-preview-only=true] main[inert]') && window.__desktopPreview.contains(document.activeElement)")
            assert evaluate("window.__desktopPreview===document.querySelector('aside[data-open=true]') && document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留桌面缩窄后的草稿'")
            assert evaluate("(()=>{const w=document.querySelector('[data-preview-only=true]'),r=w.getBoundingClientRect(),p=window.__desktopPreview.getBoundingClientRect();return w.querySelector('main').getBoundingClientRect().width<1&&Math.abs(p.left-r.left)<1&&p.right<=innerWidth+1&&Math.abs(p.width-w.clientWidth)<1})()"), 'hidden conversation takes no space and the entire preview fits the workspace'
            no_overflow();screenshot('flow-polish/desktop-preview-narrow.png')
            command('click','aside[data-open=true] header [aria-label=关闭]')
            wait("!document.querySelector('aside[data-open=true]') && !document.querySelector('main[inert]')")
            assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留桌面缩窄后的草稿'")
            command('set','viewport','1440','900')
            check('desktop narrow preview retains its instance and draft, moves focus out of hidden conversation, and restores the conversation on close')
        if client == 'mobile':
            command('fill', '[data-primary-editor=true]', '保留平板旋转后的草稿')
            artifact = evaluate(f'{STORE}.tasks[0].artifactId')
            command('click', '[data-preview-open="' + artifact + '"]')
            wait("!!document.querySelector('.mobile-preview')")
            evaluate('void(window.__previewNode=document.querySelector(\'.mobile-preview\'))')
            for width, height in [(768,1024),(820,1180),(834,1194),(1024,768),(1180,820),(1366,1024),(1023,768),(1024,768),(600,900),(430,932),(390,844),(320,640)]:
                command('set', 'viewport', str(width), str(height))
                docked = width >= 1024
                wait("document.querySelector('.mobile-preview').getAttribute('role')==='" + ('region' if docked else 'dialog') + "'")
                assert evaluate('window.__previewNode===document.querySelector(\'.mobile-preview\')'), 'resize keeps the same preview instance and its local state'
                assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留平板旋转后的草稿'"), 'resize preserves composer draft'
                assert evaluate("document.querySelector('.input-dock').inert===" + ('false' if docked else 'true'))
                no_overflow()
                screenshot(f'flow-polish/preview-{width}x{height}.png')
            command('set', 'viewport', '1180', '820')
            command('click', '.preview-close')
            wait("!document.querySelector('.mobile-preview') && document.querySelector('.screen').classList.contains('nav-pinned')")
            command('click', '[aria-label="任务操作"]')
            wait("!!document.querySelector('.ms-anchored .ms-sheet')")
            assert evaluate("(()=>{const r=document.querySelector('.ms-anchored .ms-sheet').getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()"), 'anchored menu stays within viewport'
            screenshot('flow-polish/tablet-menu.png')
            command('press', 'Escape')
            wait("!document.querySelector('.ms-sheet')")
            assert evaluate("document.activeElement?.getAttribute('aria-label')==='任务操作'")
            check('mobile/tablet portrait, landscape, split widths and breakpoint transitions retain draft/preview; dock semantics, navigation restoration and anchored menu focus')

            command('click','.menu-button')
            wait("!document.querySelector('.screen').classList.contains('nav-pinned')")
            command('scrollintoview','[data-preview-open="' + artifact + '"]')
            wait("(()=>{const r=document.querySelector('[data-preview-open=\"" + artifact + "\"]').getBoundingClientRect(),dock=document.querySelector('.input-dock').getBoundingClientRect();return r.top>=56&&r.bottom<=dock.top})()")
            command('click','[data-preview-open="' + artifact + '"]')
            wait("!!document.querySelector('.mobile-preview[data-docked=true]')")
            command('click','.menu-button')
            wait("!!document.querySelector('.mask.is-modal')")
            assert evaluate("document.querySelector('.mobile-preview').inert && getComputedStyle(document.querySelector('.mask.is-modal')).zIndex>getComputedStyle(document.querySelector('.mobile-preview')).zIndex"), 'navigation covers and disables a docked preview'
            command('set','viewport','834','1194')
            wait("document.querySelector('.mobile-preview').getAttribute('role')==='dialog' && document.querySelector('.mobile-preview').inert")
            command('press','Escape')
            wait("!document.querySelector('.mask.is-modal')")
            assert evaluate("!!document.querySelector('.mobile-preview') && document.querySelector('.mobile-preview').contains(document.activeElement)"), 'rotation keeps navigation above the preview and Escape returns focus to the modal preview'
            command('set','viewport','1180','820')
            wait("document.querySelector('.mobile-preview').getAttribute('role')==='region'")
            command('click','.preview-close')
            wait("!document.querySelector('.mobile-preview')")
            assert evaluate("!document.querySelector('.screen').classList.contains('nav-pinned')"), 'closing preview preserves manually collapsed navigation'
            check('docked preview respects modal navigation through rotation, layered Escape focus and the user-selected collapsed sidebar')
            for width,height in [(834,1194),(1180,820)]:
                command('set','viewport',str(width),str(height))
                for page in ('index','tasks','inbox','artifacts','settings','customize'):
                    mobile(page)
                    no_overflow()
                    screenshot(f'flow-polish/tablet-{width}-{page}.png')
            check('tablet portrait/landscape home, conversations, pending work, artifacts, settings and assistant capabilities')
            install_long_fixture(command,evaluate,wait)
            for width,height in [(390,844),(834,1194)]:
                command('set','viewport',str(width),str(height))
                mobile('task','?id=example-project-32')
                command('click','.task-topbar [aria-label=关联内容]')
                wait("!!document.querySelector('.ms-search input')")
                wait("document.getAnimations().every(a=>a.effect?.getTiming().iterations===Infinity||a.playState==='finished')")
                count=evaluate("document.querySelectorAll('.ms-option').length")
                assert count>8
                assert evaluate("(()=>{const s=document.querySelector('.ms-sheet').getBoundingClientRect(),o=document.querySelector('.ms-options'),r=o.getBoundingClientRect(),c=document.querySelector('.ms-close').getBoundingClientRect();return o.scrollHeight>o.clientHeight&&r.bottom<=s.bottom&&c.width>=44&&c.height>=44&&!!document.querySelector('.ms-search input').getAttribute('aria-label')})()"), 'long options scroll inside the menu; its close target and search remain accessible'
                command('fill','.ms-search input','没有此资源')
                wait("document.querySelectorAll('.ms-option').length===0 && !!document.querySelector('.ms-empty')")
                command('fill','.ms-search input','')
                wait(f"document.querySelectorAll('.ms-option').length==={count}")
                command('focus','.ms-option:last-child')
                assert evaluate("(()=>{const r=document.querySelector('.ms-option:last-child').getBoundingClientRect(),o=document.querySelector('.ms-options').getBoundingClientRect();return r.top>=o.top-1&&r.bottom<=o.bottom+1})()"), 'last option can be reached without clipping'
                screenshot(f'flow-polish/{width}-resource-search.png')
                if width>=600:
                    evaluate("""(()=>{const panel=document.querySelector('.ms-sheet'),r=panel.getBoundingClientRect();window.__menuExit={left:panel.style.left,top:panel.style.top,maxHeight:panel.style.maxHeight,x:r.x,y:r.y,frames:[]};const sample=()=>{if(!panel.isConnected)return;const b=panel.getBoundingClientRect();if(panel.closest('[inert]'))window.__menuExit.frames.push({left:panel.style.left,top:panel.style.top,maxHeight:panel.style.maxHeight,x:b.x,y:b.y});requestAnimationFrame(sample)};requestAnimationFrame(sample)})()""")
                command('press','Escape');wait("!document.querySelector('.ms-sheet')")
                if width>=600:
                    exit_frames=evaluate('window.__menuExit')
                    assert exit_frames['frames'], 'anchored menu retains an inert visual exit'
                    assert all(frame['left']==exit_frames['left'] and frame['top']==exit_frames['top'] and frame['maxHeight']==exit_frames['maxHeight'] and abs(frame['x']-exit_frames['x'])<8 and abs(frame['y']-exit_frames['y'])<12 for frame in exit_frames['frames']), 'closing stops anchor observation without clearing its position before the exit finishes: '+str(exit_frames)
                assert evaluate("document.activeElement?.getAttribute('aria-label')==='关联内容'")
                check(f'{width}px long resource menu: internal scroll, last option access, search empty/reset, 44px close and focus return')

    verify_composer_details(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)


def verify_composer_details(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check):
    """Short windows must retain readable history and usable source dialogs."""
    click = role_clicker(command)
    draft = '\n'.join(['这是一段需要继续修改的详细说明，保留信息层次和交互行为。'] * 24)
    measure = """(()=>{const t=document.querySelector('[data-primary-editor=true]'),root=document.querySelector('[role=region][aria-label=对话]');let p=root.parentElement;while(p&&!['auto','scroll'].includes(getComputedStyle(p).overflowY))p=p.parentElement;const editor=t.getBoundingClientRect(),send=document.querySelector('[data-testid=composer-send]').getBoundingClientRect(),h=document.querySelector('.screen')?.clientHeight??innerHeight;return {height:h,reading:p.clientHeight,editor:editor.height,scrolling:t.scrollHeight>t.clientHeight,send:send.bottom<=h+1&&send.left>=0&&send.right<=innerWidth}})()"""
    settled = "document.getAnimations().every(a=>a.effect?.getTiming().iterations===Infinity||a.playState==='finished')"
    for client in ('desktop','mobile'):
        command('set','viewport','1440','900')
        reset_desktop(desktop,click,wait)
        install_long_fixture(command,evaluate,wait)
        if client=='desktop':desktop('task/example-project-32')
        else:mobile('task','?id=example-project-32')
        field='[data-primary-editor=true]'
        command('fill',field,draft)
        assert evaluate('document.querySelector('+json.dumps(field)+').innerText').strip().replace('\n\n','\n')==draft, 'all entered lines remain in the rich editor'
        saved_draft=evaluate('document.querySelector('+json.dumps(field)+').dataset.editorSource')
        sizes=[(800,400),(1024,768)] if client=='desktop' else [(667,375),(390,360),(834,700),(1180,820)]
        for width,height in sizes:
            command('set','viewport',str(width),str(height))
            wait(settled)
            geometry=evaluate(measure)
            assert geometry['reading']>=100 and geometry['editor']<=height*.28+1 and geometry['send'] and geometry['scrolling'], geometry
            assert evaluate('document.querySelector('+json.dumps(field)+').dataset.editorSource')==saved_draft
            no_overflow()
            screenshot(f'flow-polish/{client}-long-draft-{width}.png')
        command('set','viewport', '800' if client=='desktop' else '390', '400' if client=='desktop' else '360')
        panel='[role=dialog][aria-label=最近任务]' if client=='desktop' else '.source-panel'
        list_selector='[class*=sourceList]' if client=='desktop' else '.source-list'
        row='button[class*=sourceRow]' if client=='desktop' else '.source-row'
        search=panel+' input'
        for kind,label in [('tasks','最近任务'),('artifacts','最近成果')]:
            panel=f'[role=dialog][aria-label={label}]' if client=='desktop' else '.source-panel'
            search=panel+' input'
            click('添加内容');command('find','role','menuitem' if client=='desktop' else 'button','click','--name',label,'--exact')
            wait('!!document.querySelector('+json.dumps(panel)+') && document.querySelector('+json.dumps(panel)+').contains(document.activeElement)')
            wait(settled)
            assert evaluate('!!document.querySelector('+json.dumps(search)+').getAttribute("aria-label")')
            count=evaluate('document.querySelectorAll('+json.dumps(panel+' '+row)+').length')
            assert count>=5
            command('fill',search,'完全不存在的条目')
            wait('document.querySelectorAll('+json.dumps(panel+' '+row)+').length===0')
            assert evaluate('document.querySelector('+json.dumps(panel)+').textContent.includes("没有")')
            command('focus',search)
            command('press','Control+A')
            command('press','Backspace')
            wait('document.querySelectorAll('+json.dumps(panel+' '+row)+').length==='+str(count))
            command('focus',panel+' '+row+':last-child')
            assert evaluate("(()=>{const p=document.querySelector(PANEL),list=p.querySelector(LIST),last=p.querySelector(ROW+':last-child'),r=last.getBoundingClientRect(),l=list.getBoundingClientRect(),d=p.getBoundingClientRect();return list.scrollHeight>list.clientHeight&&r.top>=l.top-1&&r.bottom<=l.bottom+1&&l.bottom<=d.bottom&&d.top>=0&&d.bottom<=innerHeight+1})()".replace('PANEL',json.dumps(panel)).replace('LIST',json.dumps(list_selector)).replace('ROW',json.dumps(row))), 'last source row fits inside an independently scrolling list'
            command('press','Tab')
            assert evaluate('document.querySelector('+json.dumps(panel)+').contains(document.activeElement)'), 'Tab stays in the dialog'
            screenshot(f'flow-polish/{client}-{kind}-short-dialog.png')
            command('press','Escape');wait('!document.querySelector('+json.dumps(panel)+')')
            assert evaluate("document.activeElement===document.querySelector('[data-primary-editor=true]')" if client=='desktop' else "document.activeElement?.getAttribute('aria-label')==='添加内容'")
        # Selected context has its own bound; the message editor and send remain reachable.
        click('添加内容');command('find','role','menuitem' if client=='desktop' else 'button','click','--name','最近成果','--exact')
        panel='[role=dialog][aria-label=最近成果]' if client=='desktop' else '.source-panel'
        command('click',panel+' '+row+':first-child');wait('!document.querySelector('+json.dumps(panel)+')')
        command('upload','[data-testid=composer-file-input]' if client=='desktop' else 'input[type=file]', 'tests/fixtures/chat-brief.txt')
        wait("!!document.querySelector('[data-testid=composer-context] [data-chat-attachments]')")
        assert evaluate('document.querySelector('+json.dumps(field)+').dataset.editorSource')==saved_draft
        assert evaluate("!document.querySelector('[data-testid=composer-context-details]').open"),'selected context starts as a compact summary'
        command('click','[data-testid=composer-context-details] > summary')
        bound='.2' if client=='desktop' else '.36'
        assert evaluate("(()=>{const n=document.querySelector('[data-testid=composer-context]');return getComputedStyle(n).overflowY==='auto'&&n.clientHeight<=innerHeight*"+bound+"+1&&n.querySelector('[data-chat-attachments]').getBoundingClientRect().height>0})()"), 'expanded attachments and references use the bounded context scroll area'
        geometry=evaluate(measure);assert geometry['reading']>=40 and geometry['send'],geometry
        wait("!document.querySelector('[data-testid=toast]')")
        geometry=evaluate(measure);assert geometry['reading']>=80 and geometry['send'],geometry
        assert evaluate("""(()=>{const root=document.querySelector('[role=region][aria-label=对话]');let p=root.parentElement;while(p&&!['auto','scroll'].includes(getComputedStyle(p).overflowY))p=p.parentElement;const bounds=p.getBoundingClientRect(),top=Math.max(bounds.top,root.querySelector('[data-chat-sticky]')?.getBoundingClientRect().bottom??bounds.top),walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=walk.nextNode()){if(!n.textContent.trim()||n.parentElement.closest('[inert],[data-chat-sticky]')||getComputedStyle(n.parentElement).visibility==='hidden')continue;const range=document.createRange();range.selectNodeContents(n);if([...range.getClientRects()].some(r=>r.width>32&&Math.min(r.bottom,bounds.bottom)-Math.max(r.top,top)>=12))return true}return false})()"""), 'actual conversation text remains readable above the composer'
        screenshot(f'flow-polish/{client}-short-draft-with-context.png')
        check(client+' short windows: long draft, rotation, visible history/send, bounded attachments/references, source search/empty/reset/last-row/focus/Escape')
        if client=='mobile':
            command('set','viewport','834','700')
            composer_tool(command,evaluate,wait,'执行位置');wait("!!document.querySelector('.ms-sheet[aria-label=执行位置]')")
            assert evaluate("document.querySelector('.ms-sheet').contains(document.activeElement)")
            command('press','Escape');wait("!document.querySelector('.ms-sheet')")
            assert evaluate("document.activeElement?.getAttribute('aria-label')==='执行位置'")
            command('set','media','light','reduced-motion')
            composer_tool(command,evaluate,wait,'执行位置');wait("!!document.querySelector('.ms-sheet')")
            assert evaluate("getComputedStyle(document.querySelector('.ms-sheet')).transitionDuration==='0s'")
            command('press','Escape');wait("!document.querySelector('.ms-sheet')")
            command('set','media','light')
            command('set','viewport','390','844')
            evaluate("Object.defineProperty(window.visualViewport,'height',{value:360,configurable:true});window.dispatchEvent(new Event('resize'))")
            wait("document.querySelector('.screen')?.classList.contains('keyboard-open')")
            geometry=evaluate(measure);assert geometry['height']==360 and geometry['reading']>=40 and geometry['editor']<=102 and geometry['send'],geometry
            screenshot('flow-polish/mobile-keyboard-long-draft.png')
            evaluate("delete window.visualViewport.height;window.dispatchEvent(new Event('resize'))")
            wait("!document.querySelector('.screen')?.classList.contains('keyboard-open')")
            check('mobile nested settings: layered Escape/focus, reduced motion, and visual viewport keyboard sizing with long draft/context')
