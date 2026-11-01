"""Unified assistant intent, progressive disclosure and revision in both compiled clients."""
from verify_helpers import composer_tool
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_assistant_ui(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check):
    click = role_clicker(command)
    for client in ('desktop', 'mobile'):
        command('set', 'viewport', '1440' if client == 'desktop' else '390', '900' if client == 'desktop' else '844')
        reset_desktop(desktop, click, wait)
        if client == 'mobile':
            mobile()
        wait("!!document.querySelector('[data-home-template-trigger=build]')")
        no_overflow()
        assert evaluate("(()=>{const h=document.querySelector('[data-testid=assistant-home] h1,[data-testid=assistant-home] [role=heading]').getBoundingClientRect(),e=document.querySelector('[data-testid=task-composer-editor]').getBoundingClientRect(),s=document.querySelector('[data-home-template-trigger=create]').getBoundingClientRect();return h.bottom<s.top&&s.bottom<e.top&&e.left>=0&&e.right<=innerWidth})()"), 'studio cards precede the composer'
        screenshot('assistant-ui-20261022/' + client + '-home.png')
        evaluate("window.__homeFileRequested=false;document.addEventListener('click',function onFile(event){if(event.target instanceof HTMLInputElement&&event.target.type==='file'){window.__homeFileRequested=true;document.removeEventListener('click',onFile,true)}},true)")
        click('本地文件')
        assert evaluate('window.__homeFileRequested===true'), 'local-file card opens the existing composer file input'
        command('fill', '[data-primary-editor=true]', '未发送的首页草稿')
        click('构建')
        wait("!!document.querySelector('[data-testid=build-catalog]')")
        no_overflow()
        screenshot('assistant-ui-20261022/' + client + '-build-catalog.png')
        if client=='mobile':
            composer_tool(command,evaluate,wait,'选择连接器')
            command('press', 'Escape')
            wait("!document.querySelector('[role=menu],.ms-sheet[aria-label=选择连接器]')")
            assert evaluate("!!document.querySelector('[data-testid=build-catalog]')"), 'Escape closes the top configuration layer first'
            command('focus', '[data-testid=build-type-website]')
        command('press', 'Escape')
        wait("!document.querySelector('[data-testid=build-catalog]')")
        focus_selector='[data-home-template-trigger=build]'
        wait('document.activeElement===document.querySelector(' + json.dumps(focus_selector) + ')')
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='未发送的首页草稿'"), 'opening and closing the catalog preserves the draft'
        command('fill', '[data-primary-editor=true]', '')
        composer_tool(command,evaluate,wait,'构建类型')
        wait("!!document.querySelector('[data-testid=build-catalog]')")
        command('focus', '[data-testid=build-type-website]')
        command('press', 'Enter')
        wait("!!document.querySelector('[data-testid=build-website-panel]')")
        no_overflow()
        screenshot('assistant-ui-20261022/' + client + '-build-website.png')
        command('click', '[data-testid=build-website-panel] [aria-label="关闭构建目录"]')
        wait("!document.querySelector('[data-testid=build-website-panel]')")
        composer_tool(command,evaluate,wait,'选择连接器')
        wait("!!document.querySelector('[role=menu],.ms-sheet[aria-label=选择连接器]')")
        assert evaluate("(()=>{const node=document.querySelector('[role=menu],.ms-sheet[aria-label=选择连接器]');return node.textContent.includes('添加与管理')&&!node.textContent.includes('任务协调')&&!node.textContent.includes('执行位置')})()"), 'connector menu contains only application selection and management'
        screenshot('assistant-ui-20261022/' + client + '-configuration.png')
        command('press', 'Escape')
        wait("!document.querySelector('[role=menu],.ms-sheet[aria-label=选择连接器]')")
        assert evaluate("document.activeElement?.getAttribute('aria-label')==='选择连接器'"), 'connector menu restores its own trigger focus'
        count = evaluate(f'{STORE}.tasks.length')
        command('click', 'details[class*=homeExamples] > summary' if client=='desktop' else '.mobile-examples-toggle')
        command('click', '[data-testid=assistant-example-build]')
        assert evaluate("document.activeElement===document.querySelector('[data-primary-editor=true]') && document.querySelector('[data-primary-editor=true]').dataset.editorSource.includes('协作')")
        assert evaluate(f'{STORE}.tasks.length==={count}'), 'suggestions only fill a draft'
        command('press', 'Enter')
        wait(f'{STORE}.tasks.length>{count}')
        task_id = evaluate(f'{STORE}.tasks[0].id')
        turn = '[data-turn-id="' + task_id + '"]'
        wait('!!document.querySelector(' + json.dumps(turn + ' [data-testid=progress-live],'+turn+' [data-testid=progress-toggle]') + ')')
        evaluate("(()=>{const data=" + STORE + ";data.tasks[0].started=Date.now()-2500;data.tasks[0].pausedAt=Date.now();localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait('document.querySelector(' + json.dumps(turn + ' [data-testid=turn-activity]') + ')?.dataset.state===\'waiting\'')
        command('scrollintoview', turn + ' [data-testid=progress-toggle]')
        assert evaluate('document.querySelector(' + json.dumps(turn + ' [data-testid=progress-toggle]') + ')?.getAttribute(\'aria-expanded\')===\'true\'')
        assert evaluate('!document.querySelector(' + json.dumps(turn + ' [data-testid=collaboration-activity]') + ')'), 'collaboration lives in full details'
        if client=='desktop':
            assert evaluate("Array.from(document.querySelectorAll('[data-status] i')).every(dot=>{const q=dot.getBoundingClientRect();return q.width>0&&q.width<=12&&q.height>0&&q.height<=12})"), 'task status dots must not inherit dialog padding'

        command('click',turn+' [data-testid=execution-details]')
        assert evaluate("document.querySelector('[data-testid=execution-activity] [data-testid=collaboration-activity]')?.open===true")
        no_overflow()
        screenshot('assistant-ui-20261022/' + client + '-waiting-collaboration.png')
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        evaluate("(()=>{const data=" + STORE + ";data.tasks[0].started=Date.now()-9000;delete data.tasks[0].pausedAt;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        wait('document.querySelector(' + json.dumps(turn + ' [data-testid=progress-toggle]') + ')?.getAttribute(\'aria-expanded\')===\'false\'')
        assert evaluate('!document.querySelector(' + json.dumps(turn + ' [data-testid=conversation-plan]') + ')'), 'completed plan stays in resources, away from final delivery'
        assert evaluate('document.querySelector(' + json.dumps(turn + ' [data-testid=ai-answer]') + ')?.textContent.includes(\'预览\')')
        artifact = evaluate(f'{STORE}.tasks[0].artifactId')
        command('scrollintoview', turn + ' [data-testid=progress-toggle]')
        screenshot('assistant-ui-20261022/' + client + '-completed.png')
        before_top=evaluate('document.querySelector(' + json.dumps(turn + ' [data-testid=progress-toggle]') + ').getBoundingClientRect().top')
        command('click', turn + ' [data-testid=progress-toggle]')
        assert evaluate("!document.querySelector('[data-testid=chat-transcript] [data-testid=collaboration-activity]')")
        assert evaluate('Math.abs(document.querySelector(' + json.dumps(turn + ' [data-testid=progress-toggle]') + ').getBoundingClientRect().top-' + str(before_top) + ')<5'), 'opening collaboration preserves the reading position'
        screenshot('assistant-ui-20261022/' + client + '-expanded.png')
        command('click', turn + ' [data-testid=progress-toggle]')
        wait("document.getAnimations().every(a=>a.effect?.getTiming().iterations===Infinity||a.playState==='finished')")
        preview_trigger='[data-preview-open="'+artifact+'"]'
        command('scrollintoview',preview_trigger)
        wait("(()=>{const b=document.querySelector("+json.dumps(preview_trigger)+");const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
        command('click',preview_trigger)
        wait("!!document.querySelector('aside[data-open=true],.mobile-preview')")
        wait("!!document.querySelector('[data-testid=development-app]')")
        if client=='desktop':
            command('fill','[data-primary-editor=true]','查看成果时保留的草稿')
            for width,compact in [(1416,False),(1180,True)]:
                command('set','viewport',str(width),'827')
                wait("(document.querySelector('aside[aria-label=主导航]').getBoundingClientRect().width<100)==="+str(compact).lower())
                assert evaluate("!!document.querySelector('[data-testid=development-app]')&&document.querySelector('[data-primary-editor=true]').dataset.editorSource==='查看成果时保留的草稿'"), 'responsive preview keeps the result and conversation draft'
                no_overflow()
                screenshot('assistant-ui-20261022/desktop-preview-'+str(width)+'.png')
            command('set','viewport','1440','900')
            command('fill','[data-primary-editor=true]','')
        screenshot('assistant-ui-20261022/' + client + '-preview.png')
        click('添加批注')
        command('click', '[data-testid=development-app] [data-element="home.title"]')
        command('fill', '[data-testid=development-comment] textarea', '把标题改为“让好想法更快发生”')
        wait("(()=>{const b=document.querySelector('[data-testid=development-comment] > :last-child');return b?.textContent.trim()==='保存批注'&&!b.disabled&&b.getAttribute('disabled')!=='true'})()")
        command('scrollintoview','[data-testid=development-comment] > :last-child')
        click('保存批注')
        wait(f"{STORE}.feedback.some(item=>item.artifactId==={json.dumps(artifact)}&&item.status==='open')")
        wait("!document.querySelector('[data-testid=development-comment]')")
        screenshot('flow-polish-20261022/' + client + '-saved-comment.png')
        click('提交修改 · 1')
        wait(f'{STORE}.tasks[0].id!=={json.dumps(task_id)}')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        wait("document.querySelector('[data-testid=development-app]')?.textContent.includes('让好想法更快发生')")
        assert evaluate(f"!{STORE}.artifacts.find(item=>item.id==={json.dumps(artifact)}).development.changes['home.title']"), 'earlier revision remains unchanged'
        no_overflow()
        screenshot('assistant-ui-20261022/' + client + '-revision.png')
        command('click', 'aside[data-open=true] header [aria-label=关闭]' if client == 'desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        check(client + ' intent → optional collaboration → waiting → final delivery → preview annotation → linked revision')
        # The separate simple-chat path should have no invented process or deliverable.
        if client == 'desktop':
            desktop()
        else:
            mobile()
        command('click', 'details[class*=homeExamples] > summary' if client=='desktop' else '.mobile-examples-toggle')
        command('click', '[data-testid=assistant-example-learn]')
        command('press', 'Enter')
        wait(f'{STORE}.tasks[0].chatOnly===true')
        simple_id = evaluate(f'{STORE}.tasks[0].id')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        simple = '[data-turn-id="' + simple_id + '"]'
        assert evaluate('!document.querySelector(' + json.dumps(simple + ' [data-testid=turn-activity]') + ')')
        assert evaluate(f'{STORE}.tasks[0].artifactId===undefined')
        screenshot('assistant-ui-20261022/' + client + '-simple-chat.png')
        # Dark mode and narrow layouts exercise real theme variables and touch targets.
        evaluate("(()=>{const data=" + STORE + ";data.theme='dark';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        if client == 'desktop':
            desktop()
        else:
            command('set', 'viewport', '320', '568')
            mobile()
        command('reload')
        wait("!!document.querySelector('[data-testid=assistant-home]')")
        no_overflow()
        assert evaluate("(()=>{const node=document.querySelector('.screen')||document.documentElement,s=getComputedStyle(node);return s.getPropertyValue('--bg').trim()==='#242424'&&s.filter==='none'})()"), 'dark palette stays dark without whole-page inversion'
        screenshot('assistant-ui-20261022/' + client + '-dark-home.png')
        command('set', 'media', 'dark', 'reduced-motion')
        assert evaluate("Array.from(document.getAnimations()).every(item=>item.playState!=='running')"), 'reduced motion disables automatic animation'
        command('set', 'media', 'light')
        check(client + ' simple questions, dark theme, narrow layout and reduced motion')
        for page in ('inbox','team','machines','artifacts','settings'):
            desktop(page) if client=='desktop' else mobile(page)
            no_overflow()
            screenshot('assistant-ui-20261022/' + client + '-dark-' + page + '.png')
        if client=='desktop':
            click('应用与工具')
            wait("!!document.querySelector('[data-panel=assistantCapabilities]')")
            screenshot('assistant-ui-20261022/desktop-capabilities.png')
            click('协作成员');wait("!!document.querySelector('[data-capabilities] [data-capability-object=developer]')")
            command('press','Escape');wait("!document.querySelector('[role=dialog]')")
        else:
            click('协作成员');wait("!!document.querySelector('[data-capabilities] [data-capability-object=developer]')")
        check(client + ' inbox, agents, environments, artifacts and settings remain reachable and fit the viewport')

        # Explicit build-type selection must travel through submission and persistence.
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        click('构建')
        wait("!!document.querySelector('[data-testid=build-type-website]')")
        command('click','[data-testid=build-type-website]')
        wait("!!document.querySelector('[data-testid=build-website-panel]')")
        command('fill','[data-primary-editor=true]','请制作个人主页')
        command('press','Enter')
        wait(f"{STORE}.tasks[0]?.messageFeature==='website'")
        feature_id=evaluate(f'{STORE}.tasks[0].id')
        feature_turn='[data-turn-id="'+feature_id+'"]'
        wait('document.querySelector('+json.dumps(feature_turn+' [data-testid=message-feature]')+')?.textContent.includes("网站")')
        command('reload')
        wait('document.querySelector('+json.dumps(feature_turn+' [data-testid=message-feature]')+')?.textContent.includes("网站")')
        assert evaluate('!document.querySelector('+json.dumps(feature_turn+' [data-testid=turn-time-divider]')+')'), 'a fresh task has no historical time divider'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(feature_id)+");task.started=Date.now()-7200000;task.events=[{status:'queued',at:task.started}];localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait('!!document.querySelector('+json.dumps(feature_turn+' [data-testid=turn-time-divider]')+')')
        assert evaluate('!document.querySelector('+json.dumps(feature_turn+' [data-testid=turn-time-divider]')+').textContent.includes("1970")'), 'historical label uses the recorded task time'
        no_overflow()
        check(client + ' explicit website selection survives submission and refresh')
