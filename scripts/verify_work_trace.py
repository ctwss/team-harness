"""Public activity and final delivery through both compiled clients."""
import json
import tempfile
from pathlib import Path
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
        assert evaluate("document.querySelector('[data-testid=composer-activity]').textContent.trim()==='任务已完成'"), 'completed status does not repeat the prompt above the editor'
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
        assert evaluate('!document.querySelector(' + json.dumps(turn+' [data-testid=turn-completion]') + ')'), 'a new turn removes the previous completion label while preserving its response'
        assert evaluate('!!document.querySelector(' + json.dumps(turn+' [data-testid=ai-answer]') + ')'), 'previous response remains available during the new turn'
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
        verify_chat_tool_states(command,evaluate,wait,screenshot,no_overflow,check,client)
        verify_project_cards(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,client)
        verify_manus_examples(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,client)
        verify_job_groups(command,evaluate,wait,desktop,mobile,no_overflow,check,client)
        verify_skill_tool(command,evaluate,wait,desktop,mobile,no_overflow,check,client)
        verify_connector_inspection(command,evaluate,wait,desktop,mobile,no_overflow,check,client)
        verify_resource_access(command,evaluate,wait,desktop,mobile,no_overflow,check,client)
        verify_trace_status(command,evaluate,wait,desktop,mobile,no_overflow,check,client)
    from verify_media_generation import verify_media_generation
    verify_media_generation(command,evaluate,wait,desktop,mobile,no_overflow,check)
    from verify_new_task_suggestion import verify_new_task_suggestion
    verify_new_task_suggestion(command,evaluate,wait,desktop,mobile,no_overflow,check)
    from verify_queue_card import verify_queue_card
    verify_queue_card(command,evaluate,wait,desktop,mobile,no_overflow,check)


def verify_job_groups(command,evaluate,wait,desktop,mobile,no_overflow,check,client):
    click=role_clicker(command)
    command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
    reset_desktop(desktop,click,wait)
    if client=='mobile':mobile()
    command('fill','[data-primary-editor=true]','并行任务组件测试')
    command('click','[data-testid=composer-send]')
    wait(f"{STORE}.tasks[0].status==='succeeded'")
    task_id=evaluate(f'{STORE}.tasks[0].id')
    evaluate("""(()=>{const data=STORE,task=data.tasks[0],job=(n,status)=>({id:'group-child-'+n,type:'job',jobId:'group-job-'+n,kind:'agent',title:'子任务 '+n,agent:'本地模拟',status,detail:'这是本地子任务 '+n+' 的详情。'}),schema=JSON.stringify({properties:{结论:{type:'string'},数量:{type:'number'}}});
      const large=Array.from({length:65},(_,i)=>({...job(i+1,'succeeded'),id:'large-child-'+(i+1),jobId:'large-job-'+(i+1),resultSchema:schema,resultPreview:i===0?'truncated':JSON.stringify({结论:'完成 '+(i+1),数量:i+1}),resultPreviewTruncated:i===0}));
      task.contentStream={schema:1,items:[{id:'group-intro',type:'chat',text:'准备并行任务。'},{id:'group-event',type:'job-group',title:'并行整理',pageSize:2,jobs:[job(1,'succeeded'),job(2,'failed'),job(3,'succeeded'),job(4,'stopped'),job(5,'succeeded')]},{id:'large-group',type:'job-group',title:'批量结果',jobs:large},{id:'loading-group',type:'job-group',title:'加载任务',jobs:[],loadState:'loading'},{id:'failed-group',type:'job-group',title:'加载失败的任务',jobs:[job(70,'succeeded'),job(71,'succeeded')],loadState:'error'},{id:'single-group',type:'job-group',title:'单个任务',jobs:[job(6,'succeeded')]},{id:'empty-group',type:'job-group',title:'空任务组',jobs:[]},{id:'group-summary',type:'job-summary',jobId:'group-job-3',agent:'本地模拟',content:'第三项已完成。'},{id:'group-answer',type:'answer'}]};delete task.workTrace;task.answer='本地组件示例已完成。';task.answerDeliveryKind='result';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE))
    command('reload')
    turn='[data-turn-id="'+task_id+'"]'
    toggle=turn+' [data-testid=progress-toggle]'
    wait('!!document.querySelector('+json.dumps(toggle)+')')
    if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('click',toggle)
    group=turn+' [data-step-item-id=group-event]'
    wait('!!document.querySelector('+json.dumps(group+' [data-testid=job-card]')+')')
    assert evaluate('document.querySelectorAll('+json.dumps(group+' [data-testid=job-card]')+').length===2'),'the first local page contains two saved children'
    assert evaluate('document.querySelector('+json.dumps(group)+').textContent.includes("5 / 5") && document.querySelector('+json.dumps(group)+').textContent.includes("1 个失败")'),'completed and failed child counts stay distinct'
    assert evaluate('!!document.querySelector('+json.dumps(turn+' [data-step-item-id=group-child-6]')+') && document.querySelector('+json.dumps(turn+' [data-step-item-id=empty-group]')+').textContent.includes("暂无子任务")'),'single and empty groups render their own states'
    heading=group+' .th-job-group-heading'
    command('focus',heading);command('press','Enter')
    wait('document.querySelector('+json.dumps(heading)+').getAttribute("aria-expanded")==="false"')
    assert evaluate('!document.querySelector('+json.dumps(group+' [data-testid=job-card]')+')'),'collapsing the group hides its child list'
    command('press','Enter');wait('!!document.querySelector('+json.dumps(group+' [data-testid=job-card]')+')')
    more=group+' .th-job-group-more'
    command('click',more);wait('document.querySelectorAll('+json.dumps(group+' [data-testid=job-card]')+').length===4')
    child=group+' [data-step-item-id=group-child-3] button'
    command('click',child)
    wait("document.querySelector('[data-testid=child-detail]')?.dataset.childId==='group-job-3'")
    assert evaluate("document.querySelector('[data-testid=child-detail]').textContent.includes('本地子任务 3')"),'child selection resolves its own details'
    command('click','[data-testid=resource-tabs] .th-resource-tab-close')
    wait("!document.querySelector('[data-testid=child-detail]')")
    large=turn+' [data-step-item-id=large-group] .th-job-group-open'
    evaluate('document.querySelector('+json.dumps(large)+').scrollIntoView({block:"center"})')
    command('click',large);wait("!!document.querySelector('[data-testid=job-group-detail]')")
    assert evaluate("document.querySelector('[data-testid=job-group-detail]').dataset.virtual==='true' && document.querySelector('[data-testid=job-group-detail] table').getAttribute('aria-rowcount')==='66'"),'more than 60 rows use a bounded table without losing the recorded count'
    assert evaluate("document.querySelector('[data-testid=job-group-detail] thead').textContent.includes('结论') && document.querySelector('[data-testid=job-group-detail] tbody').textContent.includes('结果过大')"),'recorded matching schemas and truncated output are presented honestly'
    assert evaluate("document.querySelectorAll('[data-testid=job-group-detail] [data-job-row]').length<65"),'the large group actually virtualizes its rows'
    evaluate("(()=>{const box=document.querySelector('.th-job-table-scroll');box.scrollTop=box.scrollHeight;box.dispatchEvent(new Event('scroll'));return true})()")
    wait("!!document.querySelector('[data-job-row=large-child-65]')")
    command('focus','[data-job-row=large-child-65] .th-job-table-open');command('press','Enter');wait("document.querySelector('[data-testid=child-detail]')?.dataset.childId==='large-job-65'")
    assert evaluate("document.querySelector('[data-testid=child-detail]').textContent.includes('完成 65')"),'the last virtual row opens its own recorded result'
    command('find','role','tab','click','--name','任务组','--exact');wait("!!document.querySelector('[data-testid=job-group-detail]')")
    command('click','[data-testid=resource-tabs] .th-resource-tab-close');wait("!document.querySelector('[data-testid=job-group-detail]')")
    loading=turn+' [data-step-item-id=loading-group]'
    failed=turn+' [data-step-item-id=failed-group]'
    assert evaluate('document.querySelector('+json.dumps(loading)+').textContent.includes("正在加载任务") && document.querySelector('+json.dumps(failed)+').textContent.includes("加载失败")'),'loading and error remain distinct from an empty group'
    command('click','[data-testid=resource-tabs] .th-resource-tab-close');wait("!document.querySelector('[data-testid=child-detail]')")
    group_open=failed+' .th-job-group-open';evaluate('document.querySelector('+json.dumps(group_open)+').scrollIntoView({block:"center"})');command('click',group_open)
    wait("document.querySelector('[data-testid=job-group-detail] [role=status]')?.textContent.includes('任务加载失败')")
    command('click','[data-testid=job-group-detail] .th-job-group-retry')
    wait("!!document.querySelector('[data-testid=job-group-detail]') && !document.querySelector('[data-testid=job-group-detail] [role=status]')")
    assert evaluate(f"!{STORE}.tasks[0].contentStream.items.find(item=>item.id==='failed-group').loadState"),'retry updates the same recorded local event'
    command('click','[data-testid=resource-tabs] .th-resource-tab-close');wait("!document.querySelector('[data-testid=job-group-detail]')")
    command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
    if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('click',toggle)
    wait('!!document.querySelector('+json.dumps(group)+')')
    assert evaluate('document.querySelector('+json.dumps(group)+').textContent.includes("并行整理")'),'the grouped event survives refresh'
    no_overflow()
    check(client+' grouped children preserve counts, disclosure, paging, scoped details, virtual result table and refresh')


def verify_skill_tool(command,evaluate,wait,desktop,mobile,no_overflow,check,client):
    click=role_clicker(command)
    command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
    reset_desktop(desktop,click,wait)
    if client=='mobile':mobile()
    command('fill','[data-primary-editor=true]','技能读取组件测试')
    command('click','[data-testid=composer-send]')
    wait(f"{STORE}.tasks[0].status==='succeeded'")
    task_id=evaluate(f'{STORE}.tasks[0].id')
    evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.contentStream={schema:1,items:[{id:'skill-intro',type:'chat',text:'准备读取技能。'},{id:'skill-read',type:'tool',tool:'file',title:'读取文件',status:'succeeded',skill:{name:'ui-iteration',duplicateName:true,owner:'team'},output:{kind:'file',operation:'read',path:'/demo/skills/ui-iteration/SKILL.md',content:'# 本地模拟技能\\n\\n仅供组件验证。'}},{id:'skill-answer',type:'answer'}]};delete task.workTrace;task.answer='本地组件示例已完成。';task.answerDeliveryKind='result';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE))
    command('reload')
    turn='[data-turn-id="'+task_id+'"]'
    toggle=turn+' [data-testid=progress-toggle]'
    wait('!!document.querySelector('+json.dumps(toggle)+')')
    if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('click',toggle)
    batch=turn+' [data-testid=step-group-toggle]'
    wait('!!document.querySelector('+json.dumps(batch)+')')
    command('click',batch)
    skill=turn+' [data-step-item-id=skill-read]'
    wait('!!document.querySelector('+json.dumps(skill)+')')
    assert evaluate('document.querySelector('+json.dumps(skill)+').textContent.includes("加载技能“ui-iteration”（团队版本）")'),'the event renders the recorded skill identity and duplicate owner'
    assert evaluate('!!document.querySelector('+json.dumps(skill+' [data-icon=bookOpen]')+')'),'the skill uses its own icon rather than the ordinary file icon'
    command('focus',skill);command('press','Enter')
    wait("document.querySelector('[data-testid=tool-detail]')?.dataset.toolId==='skill-read'")
    assert evaluate("document.querySelector('[data-testid=tool-detail]').textContent.includes('本地模拟技能') && document.querySelector('[data-testid=skill-path]').textContent==='/demo/skills/ui-iteration/SKILL.md'"),'the scoped detail shows only its recorded file content and path'
    command('click','[data-testid=resource-tabs] .th-resource-tab-close')
    wait("!document.querySelector('[data-testid=tool-detail]')")
    command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
    if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('click',toggle)
    wait('!!document.querySelector('+json.dumps(batch)+')')
    if evaluate('document.querySelector('+json.dumps(batch)+').getAttribute("aria-expanded")==="false"'):command('click',batch)
    wait('document.querySelector('+json.dumps(skill)+')?.textContent.includes("ui-iteration")')
    no_overflow()
    check(client+' skill event identity, owner, keyboard detail and recorded content survive refresh')


def verify_connector_inspection(command,evaluate,wait,desktop,mobile,no_overflow,check,client):
    click=role_clicker(command)
    command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
    reset_desktop(desktop,click,wait)
    if client=='mobile':mobile()
    command('fill','[data-primary-editor=true]','连接器检查组件测试')
    command('click','[data-testid=composer-send]')
    wait(f"{STORE}.tasks[0].status==='succeeded'")
    task_id=evaluate(f'{STORE}.tasks[0].id')
    evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.contentStream={schema:1,items:[{id:'connector-intro',type:'chat',text:'检查已记录的连接器。'},{id:'connector-read',type:'connector-inspection',connectors:[{id:'fixture-mcp',name:'虚构资料库',kind:'mcp',enabled:true,transport:'HTTP',endpoint:'https://example.invalid/mcp',tools:{status:'available',items:[{name:'lookup',description:'查询本地示例'}]},secrets:{status:'available',items:[{name:'示例变量',kind:'环境变量'}]}},{id:'fixture-api',name:'虚构接口',kind:'api',enabled:false,tools:{status:'authorization_required',items:[]},secrets:{status:'unavailable',items:[]}}]},{id:'connector-answer',type:'answer'}]};delete task.workTrace;task.answer='本地组件示例已完成。';task.answerDeliveryKind='result';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE))
    command('reload')
    turn='[data-turn-id="'+task_id+'"]'
    toggle=turn+' [data-testid=progress-toggle]'
    wait('!!document.querySelector('+json.dumps(toggle)+')')
    if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('click',toggle)
    card=turn+' [data-testid=connector-inspection]'
    wait('!!document.querySelector('+json.dumps(card)+')')
    assert evaluate('document.querySelectorAll('+json.dumps(card+' article')+').length===2'),'each recorded connector has an independent section'
    first=card+' [data-connector-id=fixture-mcp]'
    for section in ('configuration','tools','secrets'):
        summary=first+' [data-testid=inspection-'+section+'] summary'
        command('scrollintoview',summary);command('focus',summary);command('press','Enter')
        wait('document.querySelector('+json.dumps(first+' [data-testid=inspection-'+section+']')+').open===true')
    assert evaluate('document.querySelector('+json.dumps(first)+').textContent.includes("已启用") && document.querySelector('+json.dumps(first)+').textContent.includes("lookup") && document.querySelector('+json.dumps(first)+').textContent.includes("示例变量")'),'configuration, available tools and secret names use the saved snapshot'
    second=card+' [data-connector-id=fixture-api]'
    for section in ('configuration','tools','secrets'):
        summary=second+' [data-testid=inspection-'+section+'] summary'
        command('scrollintoview',summary);command('focus',summary);command('press','Enter')
    assert evaluate('document.querySelector('+json.dumps(second)+').textContent.includes("已停用") && document.querySelector('+json.dumps(second)+').textContent.includes("需要授权") && document.querySelector('+json.dumps(second)+').textContent.includes("不可用")'),'disabled, authorization-required and unavailable states remain distinct'
    evaluate("(()=>{const data="+STORE+";data.appConnections=[];localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
    command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
    if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('click',toggle)
    wait('!!document.querySelector('+json.dumps(first)+')')
    assert evaluate('document.querySelector('+json.dumps(first)+').textContent.includes("虚构资料库")'),'the historical inspection does not depend on the current connection list'
    no_overflow()
    check(client+' connector inspection snapshot, independent details and disabled/authorization states survive refresh')


def verify_resource_access(command,evaluate,wait,desktop,mobile,no_overflow,check,client):
    click=role_clicker(command)
    command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
    reset_desktop(desktop,click,wait)
    if client=='mobile':mobile()
    command('fill','[data-primary-editor=true]','资源访问组件测试')
    command('click','[data-testid=composer-send]')
    wait(f"{STORE}.tasks[0].status==='succeeded'")
    task_id=evaluate(f'{STORE}.tasks[0].id')
    evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.contentStream={schema:1,items:[{id:'resource-intro',type:'chat',text:'以下是记录中的资源。'},{id:'knowledge-read',type:'resource-access',resourceType:'knowledge',brief:'查阅知识资料',resources:[{id:'source-1',title:'本地记录一'},{id:'source-2',title:'本地记录二'}]},{id:'data-api-read',type:'resource-access',resourceType:'data_api',brief:'查询数据',quota:'exhausted',resources:[{id:'data-1',title:'虚构数据',provider:'本地模拟'}]},{id:'empty-data',type:'resource-access',resourceType:'data_api',brief:'空数据',resources:[]},{id:'resource-answer',type:'answer'}]};delete task.workTrace;task.answer='本地组件示例已完成。';task.answerDeliveryKind='result';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE))
    command('reload')
    turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]'
    wait('!!document.querySelector('+json.dumps(toggle)+')')
    if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('click',toggle)
    knowledge=turn+' [data-step-item-id=knowledge-read]';api=turn+' [data-step-item-id=data-api-read]'
    wait('!!document.querySelector('+json.dumps(knowledge)+') && !!document.querySelector('+json.dumps(api)+')')
    assert evaluate('document.querySelector('+json.dumps(knowledge)+').textContent.includes("查阅知识资料 (2)")'),'knowledge count is derived from recorded resources'
    assert evaluate('!document.querySelector('+json.dumps(turn+' [data-step-item-id=empty-data]')+')'),'an empty data API event does not manufacture a card'
    summary=knowledge+' summary';command('scrollintoview',summary);command('focus',summary);command('press','Enter')
    wait('document.querySelector('+json.dumps(knowledge)+').open===true')
    assert evaluate('document.querySelector('+json.dumps(knowledge)+').textContent.includes("本地记录一") && document.querySelector('+json.dumps(knowledge)+').textContent.includes("本地记录二")')
    command('press','Enter');wait('document.querySelector('+json.dumps(knowledge)+').open===false')
    assert evaluate('document.querySelector('+json.dumps(api)+').textContent.includes("虚构数据") && document.querySelector('+json.dumps(api)+').textContent.includes("配额不足（模拟）")'),'data API and quota states use a distinct card'
    command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
    if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('click',toggle)
    wait('!!document.querySelector('+json.dumps(knowledge)+')')
    assert evaluate('document.querySelector('+json.dumps(knowledge)+').textContent.includes("查阅知识资料")'),'the recorded resource event survives refresh'
    no_overflow()
    check(client+' knowledge disclosure and data API snapshot preserve order, empty behavior and quota state')


def verify_trace_status(command,evaluate,wait,desktop,mobile,no_overflow,check,client):
    click=role_clicker(command)
    command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
    reset_desktop(desktop,click,wait)
    if client=='mobile':mobile()
    command('fill','[data-primary-editor=true]','状态提示组件测试')
    command('click','[data-testid=composer-send]')
    wait(f"{STORE}.tasks[0].status==='succeeded'")
    task_id=evaluate(f'{STORE}.tasks[0].id')
    evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.contentStream={schema:1,items:[{id:'failed-tool',type:'tool',tool:'file',title:'读取失败',status:'failed'},{id:'status-notice',type:'status-update',severity:'error',description:'本地示例工具遇到错误，继续处理。'},{id:'recovered-tool',type:'tool',tool:'file',title:'恢复读取',status:'succeeded'},{id:'continued-text',type:'chat',text:'处理已继续。'},{id:'status-answer',type:'answer'}]};delete task.workTrace;task.answer='本地示例已完成。';task.answerDeliveryKind='result';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE))
    command('reload')
    turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]'
    wait('!!document.querySelector('+json.dumps(toggle)+')')
    if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('click',toggle)
    group=turn+' [data-step-group-id]';status=turn+' [data-testid=trace-status]'
    wait('!!document.querySelector('+json.dumps(status)+')')
    assert evaluate('document.querySelector('+json.dumps(group)+').dataset.state==="completed"'),'a recovered tool error does not mark the completed task as failed'
    assert evaluate('document.querySelector('+json.dumps(status)+').dataset.severity==="error" && document.querySelector('+json.dumps(status)+').textContent.includes("继续处理")')
    batches=turn+' [data-testid=step-group-toggle]'
    assert evaluate('document.querySelectorAll('+json.dumps(batches)+').length===2'),'the status event separates tool batches'
    for batch_id in ('content-work:failed-tool','content-work:failed-tool:recovered-tool'):
        selector=turn+' [data-tool-batch="'+batch_id+'"] [data-testid=step-group-toggle]'
        command('scrollintoview',selector);command('click',selector)
    assert evaluate('(()=>{const root=document.querySelector('+json.dumps(group)+'),ids=[...root.querySelectorAll("[data-step-item-id]")].map(node=>node.dataset.stepItemId);return ["failed-tool","status-notice","recovered-tool"].every(id=>ids.includes(id))&&ids.indexOf("failed-tool")<ids.indexOf("status-notice")&&ids.indexOf("status-notice")<ids.indexOf("recovered-tool")})()'),'failure, status and recovery retain their event order'
    assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).status==='succeeded'")
    no_overflow()
    check(client+' tool error, status update and recovery stay ordered without changing the final task result')
    evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.status='cancelled';task.answer='';task.answerDeliveryKind='progress';delete task.answerContents;task.contentStream={schema:1,items:[{id:'queue-before',type:'chat',text:'准备排队'},{id:'queue-cancel',type:'queue-cancelled'},{id:'queue-after',type:'chat',text:'保留后续过程'}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""".replace('STORE',STORE))
    command('reload');queue=turn+' [data-testid=queue-cancelled]'
    wait('!!document.querySelector('+json.dumps(queue)+')')
    assert evaluate('document.querySelector('+json.dumps(queue)+').textContent.includes("本地模拟") && document.querySelector('+json.dumps(queue)+').textContent.includes("已取消排队")')
    assert evaluate('(()=>{const root=document.querySelector('+json.dumps(turn)+'),contents=[...root.querySelectorAll("[data-content-id]")].map(node=>node.dataset.contentId),positions=[":activity:stream:queue-before",":queue-cancelled:queue-cancel",":activity:stream:queue-after"].map(suffix=>contents.findIndex(id=>id.endsWith(suffix)));return positions.every(index=>index>=0)&&positions[0]<positions[1]&&positions[1]<positions[2]})()'),'the cancellation remains an independent message between process segments'
    evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.status='succeeded';task.answer='后续结果';task.answerDeliveryKind='result';task.contentStream.items.push({id:'queue-answer',type:'answer'});localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""".replace('STORE',STORE))
    command('reload');wait('!!document.querySelector('+json.dumps(turn+' [data-testid=ai-answer]')+')')
    assert evaluate('!document.querySelector('+json.dumps(queue)+')'),'a completed final reply hides the history-invisible queue cancellation'
    assert evaluate('document.querySelectorAll('+json.dumps(turn+' [data-content-id*="activity:stream:"]')+').length===1'),'hiding the queue message does not split consecutive work groups'
    no_overflow()
    check(client+' canceled queue message survives refresh and hides after a final delivery without splitting history')


def verify_project_cards(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,client):
    click=role_clicker(command)
    reset_desktop(desktop,click,wait)
    if client=='mobile':mobile()
    command('fill','[data-primary-editor=true]','制作一个简单的网站，显示任务清单')
    command('press','Enter')
    wait(f"{STORE}.tasks[0].status==='succeeded'")
    wait("document.querySelector('[data-testid=ai-answer]')?.getAttribute('data-display-settled')==='true'")
    wait("!!document.querySelector('[data-testid=progress-toggle]')")
    if evaluate("document.querySelector('[data-testid=progress-toggle]').getAttribute('aria-expanded')==='false'"):
        command('scrollintoview','[data-testid=progress-toggle]')
        wait("(()=>{const b=document.querySelector('[data-testid=progress-toggle]');const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
        command('click','[data-testid=progress-toggle]')
    wait("document.querySelectorAll('[data-trace-card]').length===2")
    assert evaluate("Array.from(document.querySelectorAll('[data-trace-card]')).map(x=>x.dataset.traceCard).join(',')==='project,blueprint'"), 'project and blueprint keep their source order'
    command('scrollintoview','[data-trace-card=blueprint] summary')
    wait("(()=>{const b=document.querySelector('[data-trace-card=blueprint] summary');const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
    command('click','[data-trace-card=blueprint] summary')
    assert evaluate("document.querySelector('[data-trace-card=blueprint]').open && document.querySelector('[data-trace-card=blueprint]').textContent.includes('制作一个简单的网站')"), 'blueprint reveals the saved demo requirements'
    assert evaluate("!!document.querySelector('[data-testid=ai-answer]')"), 'opening the process leaves the final answer available'
    no_overflow();screenshot('assistant-ui-20261022/trace-'+client+'-project-cards.png')
    project='[data-trace-card=project] [data-testid=trace-project-open]'
    command('scrollintoview',project);command('click',project)
    wait("document.querySelector('[data-testid=development-workspace]')?.dataset.stage==='brief'")
    command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
    wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
    assert evaluate("document.querySelector('[data-testid=progress-toggle]')?.getAttribute('aria-expanded')==='true'"), 'opening the associated project preserves the inspected process'
    details='[data-testid=turn-activity] [data-testid=execution-details]'
    command('scrollintoview',details);command('click',details)
    detail_project='[data-detail-task] [data-trace-card=project] [data-testid=trace-project-open]'
    wait('!!document.querySelector('+json.dumps(detail_project)+')')
    command('scrollintoview',detail_project);command('click',detail_project)
    wait("document.querySelector('[data-testid=development-workspace]')?.dataset.stage==='brief'")
    command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
    wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
    check(client+' ordered project and blueprint cards survive completion and remain inspectable')


def verify_manus_examples(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,client):
    click=role_clicker(command)
    command('set','viewport',*(['1416','827'] if client=='desktop' else ['390','844']))
    for scenario in ('question','research','document','spreadsheet','code'):
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        example='[data-testid=assistant-example-demo-'+scenario+']'
        if client=='desktop':command('click','details:has('+example+') > summary')
        else:command('click','.mobile-examples-toggle')
        command('scrollintoview',example)
        command('click',example)
        wait("!!document.querySelector('[data-primary-editor=true]')?.dataset.editorSource")
        command('focus','[data-primary-editor=true]')
        command('press','Enter')
        wait(f"{STORE}.tasks[0].manusScenario==={json.dumps(scenario)}")
        task_id=evaluate(f'{STORE}.tasks[0].id')
        turn='[data-turn-id="'+task_id+'"]'
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        wait('document.querySelector('+json.dumps(turn+' [data-testid=ai-answer]')+')?.getAttribute("data-display-settled")==="true"')
        command('scrollintoview',turn+' [data-testid=ai-answer]')
        assert evaluate('document.querySelector("[data-testid=demo-boundary]")?.textContent.includes("本地演示")'), 'the conversation identifies itself as simulated'
        assert evaluate('(()=>{const node=document.querySelector("[data-testid=persistent-demo-label]"),r=node?.getBoundingClientRect();return node?.textContent.includes("本地演示") && !!r && r.width>0 && r.height>0 && r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight && node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()'), 'the simulated-data label remains visible when the conversation scrolls'
        if scenario!='question':assert evaluate('document.querySelector('+json.dumps(turn+' [data-testid=ai-answer]')+')?.textContent.includes("本地演示")'), 'task-specific simulated work also labels its result'
        if scenario=='question':
            assert evaluate('!document.querySelector('+json.dumps(turn+' [data-testid=turn-activity]')+')'), 'a simple answer does not invent tool steps'
            assert evaluate('!document.querySelector('+json.dumps(turn+' [data-testid=turn-time-divider]')+')'), 'a new question has no invented historical date'
            assert evaluate('(()=>{const c=document.querySelector('+json.dumps(turn+' [data-testid=ai-answer] p code')+');return !!c&&getComputedStyle(c).backgroundColor!=="rgba(0, 0, 0, 0)"})()'), 'inline code retains its distinct readable background'
            highlighted=turn+' [data-testid=ai-answer] .th-chat-code-highlight'
            wait('!!document.querySelector('+json.dumps(highlighted)+')')
            assert evaluate('(()=>{const spans=[...document.querySelectorAll('+json.dumps(highlighted+' .line span')+')],comment=spans.find(s=>s.textContent.includes("保存用户名")),keyword=spans.find(s=>s.textContent==="const");return !!comment&&getComputedStyle(comment).color==="rgb(160, 161, 167)"&&getComputedStyle(comment).fontStyle==="italic"&&!!keyword&&getComputedStyle(keyword).color==="rgb(166, 38, 164)"})()'), 'both clients use the observed official light code palette'
            markdown=turn+' [data-testid=ai-answer] :is(.th-chat-markdown,.conversation-markdown.chat)'
            assert evaluate('(()=>{const p=[...document.querySelector('+json.dumps(markdown)+').children].filter(x=>x.tagName==="P");if(p.length<3)return false;const a=p[0].getBoundingClientRect(),b=p[1].getBoundingClientRect(),c=p[2].getBoundingClientRect();return Math.abs(b.top-a.bottom-1)<1&&Math.abs(c.top-b.bottom-1)<1&&b.height>=30&&c.height>=30})()'), 'consecutive answer paragraphs retain the observed first and subsequent block geometry'
            assert evaluate('(()=>{const root=document.querySelector('+json.dumps(markdown)+'),p=[...root.children].filter(x=>x.tagName==="P"),card=root.querySelector(".md-code-block,.md-code");if(p.length<4||!card)return false;const last=p[2].getBoundingClientRect(),file=card.getBoundingClientRect(),tail=p[3].getBoundingClientRect();return Math.abs(file.top-last.bottom-5)<1&&Math.abs(tail.top-file.bottom-5)<1})()'), 'code and neighboring paragraphs keep their independent measured spacing'
            if client=='desktop':
                assert evaluate('(()=>{const use=document.querySelector("[data-code-block-banner] button[aria-label=复制代码] svg use"),ref=use?.getAttribute("href"),symbol=ref?.startsWith("#")?document.getElementById(ref.slice(1)):null;return !!symbol&&symbol.tagName.toLowerCase()==="symbol"&&symbol.childElementCount>0})()'), 'the visible copy control resolves its DSH icon sprite'
                assert evaluate('(()=>{const scroll=document.querySelector("[data-chat-scroll]"),page=document.querySelector("[data-testid=conversation-page]"),s=scroll.getBoundingClientRect(),p=page.getBoundingClientRect();return scroll.scrollHeight>scroll.clientHeight&&Math.abs((s.left+s.right-p.left-p.right)/2)<1})()'), 'a scrollbar does not shift the reading column away from the input center'
        else:
            toggle=turn+' [data-testid=progress-toggle]'
            command('scrollintoview',toggle)
            if scenario=='spreadsheet':
                # The captured official fold has a 20px label and 32px from its
                # top to the first answer line on both desktop and mobile.
                assert evaluate('(()=>{const b=document.querySelector('+json.dumps(toggle)+'),label=b?.querySelector("span,uni-text"),answer=document.querySelector('+json.dumps(turn+' [data-testid=ai-answer]')+');if(!b||!label||!answer)return false;const r=b.getBoundingClientRect(),l=label.getBoundingClientRect(),a=answer.getBoundingClientRect();return Math.abs(r.height-24)<1&&getComputedStyle(label).fontSize==="14px"&&Math.abs(a.top-l.top-32)<1})()'), 'completed process header and answer retain the observed compact geometry'
                assert evaluate('(()=>{const b=document.querySelector('+json.dumps(toggle)+'),r=b.getBoundingClientRect(),x=r.left+Math.min(r.width/2,30);return [r.top-8,r.bottom+8].every(y=>b.contains(document.elementFromPoint(x,y)))})()'), 'the compact process control keeps a 44px hit target'
            if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('click',toggle)
            wait('!!document.querySelector('+json.dumps(turn+' [data-step-group-id]')+')')
            if scenario=='spreadsheet':
                assert evaluate('(()=>{const a=document.querySelector('+json.dumps(turn+' [data-step-item-id$=":example:intro"] p')+'),b=document.querySelector('+json.dumps(turn+' [data-step-item-id$=":example:workbook"] p')+');return !!a&&!!b&&Math.abs(b.getBoundingClientRect().top-a.getBoundingClientRect().bottom-16)<1})()'), 'consecutive process messages retain the observed official block separation'
            patterns={'research':'chat,tool,chat,tool,chat,tool','document':'chat,tool,chat,tool,chat,tool','spreadsheet':'chat,chat,tool,chat,tool,chat,tool','code':'chat,tool,chat,tool'}
            assert evaluate(f"{STORE}.tasks.find(task=>task.id==={json.dumps(task_id)}).contentStream.items.filter(item=>item.type!=='answer').map(item=>item.type).join(',')==={json.dumps(patterns[scenario])}"), 'each simulated task retains its own ordered actions and narration'
            if scenario=='research':
                summaries=turn+' [data-testid=recorded-summary-toggle]'
                assert evaluate('Array.from(document.querySelectorAll('+json.dumps(summaries)+')).map(n=>n.textContent.trim()).join("|")')=='已搜索 3 个查询|浏览了 6 个网页 · 已搜索 3 个查询|编辑了 1 个文件 · 读取了 1 个文件', 'observed aggregate labels remain exact and ordered'
                first_summary=turn+' [data-step-item-id$=":example:search"] [data-testid=recorded-summary-toggle]'
                command('scrollintoview',first_summary)
                command('focus',first_summary);command('press','Enter')
                wait('document.querySelector('+json.dumps(first_summary)+')?.getAttribute("aria-expanded")==="true"')
                assert evaluate('document.querySelector('+json.dumps(first_summary)+').parentElement.querySelector("[data-testid=recorded-action]")?.textContent.includes("检索浏览器本地存储三种常见方式的权威公开资料")'), 'opening an aggregate shows its observed operation title'
                command('find','role','button','click','--name','检索浏览器本地存储三种常见方式的权威公开资料','--exact')
                wait('document.querySelector("[data-testid=tool-detail]")?.dataset.toolKind==="search"')
                assert evaluate('document.querySelector("[data-testid=tool-output]")?.querySelectorAll("article").length===15&&document.querySelector("[data-testid=tool-output]")?.textContent.includes("Client-side storage - Learn web development | MDN")'), 'the captured search opens its actual ordered sources'
                assert evaluate('document.querySelector("[data-testid=tool-output] a")?.getAttribute("href")==="https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Client-side_APIs/Client-side_storage"'), 'the source link belongs to the captured result'
                command('click', 'aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
                wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
            recorded={'document':(':example:sources','阅读MDN存储配额与驱逐标准'),'spreadsheet':(':example:count-tool','修正表格生成脚本并重新生成 Excel 文件'),'code':(':example:run','创建独立的 Python 文本统计脚本和示例输入')}
            if scenario in recorded:
                suffix,expected_action=recorded[scenario]
                summary=turn+' [data-step-item-id$='+json.dumps(suffix)+'] [data-testid=recorded-summary-toggle]'
                command('scrollintoview',summary);command('click',summary)
                wait('document.querySelector('+json.dumps(summary)+')?.getAttribute("aria-expanded")==="true"')
                assert evaluate('document.querySelector('+json.dumps(summary)+').parentElement.querySelector("[data-testid=recorded-action]")?.textContent.includes('+json.dumps(expected_action)+')'), 'each task unfolds its own observed operation names'
                if scenario=='document':
                    assert evaluate('document.querySelector('+json.dumps(summary)+').parentElement.querySelectorAll(".th-recorded-browser-icon").length===3'), 'the three captured web reads use the round browser icon on both clients'
            if scenario=='code':
                note=turn+' [data-step-item-id$=":example:run-note"]'
                assert evaluate('Array.from(document.querySelectorAll('+json.dumps(note+' code')+')).map(n=>n.textContent).join("|")')=='/home/ubuntu|text_stats_task', 'process narration renders recorded inline code instead of Markdown punctuation'
                recorded_action=turn+' [data-step-item-id$=":example:run"] [data-testid=recorded-action]'
                assert evaluate('document.querySelectorAll('+json.dumps(recorded_action)+').length===3'), 'the captured code group keeps all three observed actions'
                if client=='desktop':
                    assert evaluate('(()=>{const q=s=>document.querySelector('+json.dumps(turn)+'+" "+s),intro=q("[data-step-item-id$=\\\":example:intro\\\"] p"),first=q("[data-step-item-id$=\\\":example:script\\\"] [data-testid=recorded-summary-toggle] span span"),note=q("[data-step-item-id$=\\\":example:run-note\\\"] p"),second=q("[data-step-item-id$=\\\":example:run\\\"] [data-testid=recorded-summary-toggle] span span"),last=q("[data-step-item-id$=\\\":example:run\\\"] [data-testid=recorded-action]:last-child span:last-child"),answer=q("[data-testid=ai-answer] p");if(!intro||!first||!note||!second||!last||!answer)return false;const r=e=>e.getBoundingClientRect();return Math.abs(r(first).top-r(intro).bottom-12)<1&&Math.abs(r(note).top-r(first).top-32)<1&&Math.abs(r(second).top-r(note).bottom-12)<1&&Math.abs(r(answer).top-r(last).bottom-12)<1})()'), 'expanded code process matches observed narration, tool and answer spacing'
                command('find','role','button','click','--name','运行文本统计脚本并检查生成文件','--exact')
                wait('document.querySelector("[data-testid=tool-detail]")?.dataset.toolKind==="terminal"')
                assert evaluate('document.querySelector("[data-testid=tool-output]")?.textContent.includes("python3 text_stats.py example.txt")&&document.querySelector("[data-testid=tool-output]")?.textContent.includes("字符数：75")'), 'the right workspace displays the captured command and output'
                command('click','[data-testid=tool-history] [aria-label="上一条记录"]')
                wait('document.querySelector("[data-testid=tool-detail]")?.dataset.toolKind==="file"')
                assert evaluate('document.querySelector("[data-testid=tool-output]")?.textContent.includes("Text analysis can be useful and simple.")'), 'previous opens the actual captured example file'
                command('click','[data-testid=tool-history] [aria-label="上一条记录"]')
                wait('document.querySelector("[data-testid=tool-output]")?.textContent.includes("def main()")')
                wait('!!document.querySelector("[data-testid=tool-output] .shiki")')
                assert evaluate('(()=>{const p=document.querySelector("[data-testid=tool-output] .shiki"),code=p?.firstElementChild;return !!code&&getComputedStyle(code).fontFamily===getComputedStyle(p).fontFamily})()'), 'captured code keeps the editor monospace font after highlighting'
                assert evaluate('document.querySelector("[data-testid=tool-history] input[type=range]")?.getAttribute("aria-label")==="执行记录进度"'), 'captured records have an accessible history selector'
                assert evaluate('(()=>{const h=document.querySelector("[data-testid=tool-history]"),a=h.querySelector("[aria-label=上一条记录]").getBoundingClientRect(),b=h.querySelector("[aria-label=下一条记录]").getBoundingClientRect(),s=h.querySelector("input[type=range]").getBoundingClientRect();return Math.abs(a.top-b.top)<3&&Math.abs(a.top-s.top)<10&&a.right<=b.left&&b.right<=s.left})()'), 'history navigation and slider occupy a usable horizontal row'
                if client=='mobile':assert evaluate('(()=>{const h=document.querySelector("[data-testid=tool-history]"),s=h.querySelector("input[type=range]").getBoundingClientRect();return s.width>h.getBoundingClientRect().width*.5})()'), 'mobile history slider uses the available row width'
                command('focus','[data-testid=tool-history] input[type=range]');command('press','End')
                wait('document.querySelector("[data-testid=tool-detail]")?.dataset.toolKind==="terminal"')
                command('click', 'aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
                wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        expected=2 if scenario=='code' else 1 if scenario in ('document','research','spreadsheet') else 0
        files=turn+' [data-testid=ai-answer] [data-answer-block-id*=":block:"] [data-markdown-resource=attachment]'
        assert evaluate('document.querySelectorAll('+json.dumps(files)+').length')==expected
        if scenario in ('spreadsheet','code'):
            grid=turn+' [data-testid=ai-answer] .th-file-grid'
            assert evaluate('document.querySelector('+json.dumps(grid)+')?.querySelectorAll(".th-file-card").length==='+str(expected)), 'delivered files share the recorded card grid'
            assert evaluate('!!document.querySelector('+json.dumps(grid+' [data-testid=answer-all-files]')+')'), 'all files is part of the same card grid'
            if scenario=='spreadsheet':
                assert evaluate('document.querySelector('+json.dumps(grid)+')?.textContent.includes("电子表格 · 14.16 KB")'), 'file type and recorded size are presented together'
                assert evaluate('!!document.querySelector('+json.dumps(grid+' [data-file-kind=spreadsheet]')+')'), 'the spreadsheet card has its own file-type icon'
                if client=='desktop':
                    assert evaluate('(()=>{const g=document.querySelector('+json.dumps(grid)+'),a=g.querySelector(".th-file-card").getBoundingClientRect(),b=g.querySelector("[data-testid=answer-all-files]").getBoundingClientRect();return Math.abs(a.top-b.top)<1&&b.left>a.right})()'), 'desktop file and all-files cards occupy the same row'
        if expected:
            if scenario=='code':
                for filename,content in (('text_stats.py','def main('),('example.txt','Python makes text analysis simple.')):
                    inline=turn+' [data-answer-block-id$=":text"] [data-markdown-resource=attachment][aria-label="打开预览 '+filename+'"]'
                    command('scrollintoview',inline);command('click',inline)
                    wait('document.querySelector("[data-testid=attachment-reader-body]")?.textContent.includes('+json.dumps(content)+')')
                    command('press','Escape');wait("!document.querySelector('[data-testid=attachment-reader-body]')")
            if scenario=='research':
                assert evaluate('!!document.querySelector('+json.dumps(turn+' [data-answer-block-id$=":block:0"]')+')?.textContent.includes("先给结论")'), 'recorded document is visible inline'
                assert evaluate('!!document.querySelector('+json.dumps(turn+' [data-answer-block-id$=":block:0"] > [aria-hidden=true]')+')?.inert'), 'the visual document duplicate cannot receive keyboard focus'
            first=turn+' [data-answer-block-id$=":block:0"] [data-markdown-resource=attachment]'
            command('scrollintoview',first)
            wait("document.getAnimations().every(a=>a.effect?.getTiming().iterations===Infinity||a.playState!=='running')")
            wait('(()=>{const node=document.querySelector('+json.dumps(first)+'),r=node.getBoundingClientRect();return node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()')
            command('click',first)
            wait("!!document.querySelector('[data-testid=attachment-reader-body]')")
            if scenario=='spreadsheet':
                assert evaluate("document.querySelector('[data-testid=attachment-reader-body]')?.textContent.includes('原工作簿与 12 条任务明细未取得')"), 'the unavailable workbook is explicitly a statistics-only preview'
            if scenario=='code':
                assert evaluate("document.querySelector('[data-testid=attachment-code]')?.textContent.includes('def main(')"), 'the recorded source remains text rather than being parsed as Markdown'
                expected_text=evaluate(f"{STORE}.tasks.find(task=>task.id==={json.dumps(task_id)}).answerContents.blocks.find(block=>block.type==='attachment').attachment.excerpt")
                with tempfile.TemporaryDirectory(prefix='team-harness-reconstructed-') as directory:
                    destination=Path(directory)/'text_stats.py'
                    command('download','[data-testid=attachment-download]',str(destination))
                    assert destination.read_text()==expected_text, 'the reconstructed download contains the complete recorded text'
            else:
                assert evaluate("!document.querySelector('[data-testid=attachment-download]')"), 'partial previews are never offered as original downloads'
            command('press','Escape')
            wait("!document.querySelector('[data-testid=attachment-reader-body]')")
        no_overflow()
        screenshot('assistant-ui-20261022/'+client+'-demo-'+scenario+'.png')
        if expected:
            all_files=turn+' [data-testid=answer-all-files]'
            command('scrollintoview',all_files)
            command('click',all_files)
            wait("!!document.querySelector('[data-testid=task-files-dialog]')")
            library='[data-testid=conversation-file-library]'
            wait('document.querySelectorAll('+json.dumps(library+' [data-reply-file]')+').length==='+str(expected))
            assert evaluate('document.querySelector('+json.dumps(library)+').textContent.includes("回复附件摘要")'), 'reply files remain identified as summaries'
            assert evaluate('!document.querySelector('+json.dumps(library+' [data-download-archive]')+')'), 'reply summaries are not offered as generated downloads'
            # Select the first row by its exact file identity rather than a positional CSS assumption.
            file_id=evaluate('document.querySelector('+json.dumps(library+' [data-reply-file]')+').getAttribute("data-reply-file")')
            reply=library+' [data-reply-file="'+file_id+'"]'
            command('scrollintoview',reply)
            command('click',reply)
            wait("!!document.querySelector('[data-testid=attachment-reader-body]')")
            command('press','Escape')
            wait("!document.querySelector('[data-testid=attachment-reader-body]')")
            wait('!!document.querySelector('+json.dumps(library)+')')
            screenshot('assistant-ui-20261022/'+client+'-demo-'+scenario+'-files.png')
            command('press','Escape');wait("!document.querySelector('[data-testid=task-files-dialog]')")
        if scenario=='question':
            suggestions=turn+' [data-testid=turn-followups] [data-followup-id]'
            wait('document.querySelectorAll('+json.dumps(suggestions)+').length===3')
            first=suggestions+':first-child'
            count=evaluate(f'{STORE}.tasks.length')
            command('scrollintoview',first)
            command('click',first)
            wait("document.querySelector('[data-primary-editor=true]')?.dataset.editorSource.includes('localStorage 与 sessionStorage')")
            assert evaluate(f"{STORE}.tasks.length==={count}"), 'a follow-up suggestion first enters the draft'
            command('press','Enter')
            wait(f"{STORE}.tasks.some(item=>item.parentTaskId==={json.dumps(task_id)})")
        check(client+' local '+scenario+' example: submit, staged result, '+('file preview' if expected else 'process review' if scenario!='question' else 'follow-up'))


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
    wait("document.querySelector('[data-testid=composer-activity]')?.dataset.state==='completed'")
    assert evaluate(f"(()=>{{const b=document.querySelector('[data-testid=composer-activity]'),disabled=b.disabled===true||b.getAttribute('disabled')==='true'||b.getAttribute('aria-disabled')==='true';return !{STORE}.tasks[0].artifactId&&!document.querySelector('[data-testid=turn-activity]')&&disabled&&String(b.dataset.statusOnly)==='true'}})()"), 'ordinary completion is noninteractive and does not manufacture an artifact or work card'
    check(client+' queued chat takeover: native request, original-machine recovery, release, draft preservation and noninteractive completion')


def verify_chat_tool_states(command,evaluate,wait,screenshot,no_overflow,check,client):
    # An explicit unanswered question freezes the demo scheduler. A running
    # fixture would otherwise be replaced by the scheduler's fabricated trace.
    evaluate("""(()=>{const data=STORE;const task=data.tasks[0];task.status='running';task.started=Date.now();task.step=0;task.answer='';task.answerDeliveryKind='progress';delete task.answerContents;task.attachments=[{id:'trace-file',name:'trace.txt',type:'text/plain',size:12,excerpt:'过程材料'}];task.question={schema:1,id:'chat-question',prompt:'请选择下一步',multiple:false,options:[{id:'continue',label:'继续'}]};task.workTrace={schema:1,groups:[{id:'chat-work',title:'检查与恢复',items:[{id:'chat-intro',type:'chat',text:'先查看 [材料](attachment:trace-file)，再继续处理。'},{id:'chat-failed',type:'tool',tool:'file',title:'读取输入失败',status:'failed'},{id:'chat-resumed',type:'tool',tool:'terminal',title:'继续检查',status:'running'}]}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""".replace('STORE',STORE))
    command('reload')
    wait("!!document.querySelector('[data-testid=question-card]') && document.querySelector('[data-testid=turn-activity]')?.dataset.state==='waiting'")
    assert evaluate("!!document.querySelector('[data-testid=turn-activity] [data-step-item-id=chat-resumed]') && !document.querySelector('[data-testid=turn-activity] [data-step-item-id=chat-failed]')"), 'while waiting the current action remains visible and the earlier failure is folded'
    batch='[data-testid=turn-activity] [data-testid=step-group-toggle]'
    assert evaluate('document.querySelector('+json.dumps(batch)+').getAttribute("aria-expanded")==="false"')
    command('scrollintoview',batch);command('click',batch)
    wait("!!document.querySelector('[data-testid=turn-activity] [data-step-item-id=chat-failed]')")
    assert evaluate("!!document.querySelector('[data-testid=turn-activity] [data-step-item-id=chat-resumed]')"), 'expansion preserves both previous and current tool evidence'
    assert evaluate("!document.querySelector('[data-step-item-id=chat-resumed] [data-testid=tool-running-indicator]')"), 'the activity indicator stops while the agent waits for an answer'
    resource='[data-step-item-id=chat-intro] [data-markdown-resource=attachment]'
    command('scrollintoview',resource);command('click',resource)
    wait("document.querySelector('[data-testid=attachment-reader-body]')?.textContent.includes('过程材料')")
    command('press','Escape');wait("!document.querySelector('[data-testid=attachment-reader-body]')")
    details='[data-testid=turn-activity] [data-testid=execution-details]'
    command('scrollintoview',details);command('click',details)
    detail_resource='[data-detail-task] [data-step-item-id=chat-intro] [data-markdown-resource=attachment]'
    wait('!!document.querySelector('+json.dumps(detail_resource)+')')
    command('scrollintoview',detail_resource);command('click',detail_resource)
    wait("document.querySelector('[data-testid=attachment-reader-body]')?.textContent.includes('过程材料')")
    command('click','[data-testid=resource-tabs] [data-active] .th-resource-tab-close');wait("!document.querySelector('[data-testid=attachment-reader-body]')")
    wait('!!document.querySelector('+json.dumps(detail_resource)+')')
    command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
    wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
    no_overflow();screenshot('assistant-ui-20261022/trace-'+client+'-chat-question-with-work.png')
    check(client+' the current chat tool remains visible while waiting; expanding reveals the previous failure')
