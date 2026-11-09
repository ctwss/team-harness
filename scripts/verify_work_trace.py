"""Public activity and final delivery through both compiled clients."""
import json
import tempfile
from pathlib import Path
from verify_helpers import STORE, reset_desktop, role_clicker, composer_tool


def verify_work_trace(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check, clients=('desktop', 'mobile')):
    click = role_clicker(command)
    for client in clients:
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
        wait('document.querySelectorAll(' + json.dumps(groups) + ').length===1 && document.querySelector(' + json.dumps(groups) + ').dataset.state===\'running\'')
        assert evaluate('document.querySelectorAll(' + json.dumps(groups + ' [data-testid=step-group-toggle]') + ').length===1 && !!document.querySelector(' + json.dumps(groups + ' [data-tool-status=running]') + ')'), 'the prior tool is folded while the current action remains visible within the same process'
        assert evaluate('!!document.querySelector(' + json.dumps(turn+' [data-testid=progress-live]') + ') && !document.querySelector(' + json.dumps(turn+' [data-testid=progress-toggle]') + ')'), 'the live process stays visible without a completion disclosure'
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
        assert evaluate("(()=>{const label=document.querySelector("+json.dumps(turn+' [data-testid=turn-completion]')+");const probe=document.createElement('span');probe.style.color='var(--success-text,var(--success))';label.appendChild(probe);const expected=getComputedStyle(probe).color;probe.remove();return getComputedStyle(label).color===expected})()"),'completed text uses the same success color on both clients'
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
        answer_selector=json.dumps(stopped + ' [data-testid=ai-answer]')
        if evaluate(f"!!{STORE}.tasks.find(item=>item.id==={json.dumps(stopped_id)}).answer.text"):
            wait("document.querySelector("+answer_selector+")?.getAttribute('data-display-settled')==='true'")
        else:
            assert evaluate('!document.querySelector('+answer_selector+')'), 'an early stop without recorded answer does not create one'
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
        evaluate("(()=>{const data="+STORE+";data.tasks[0].answer.text='**中断内容';delete data.tasks[0].answer.contents;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait('document.querySelector(' + json.dumps(failed + ' [data-testid=ai-answer] strong') + ')?.textContent===' + json.dumps('中断内容'))
        assert evaluate(STORE+".tasks[0].answer.text==='**中断内容'"),'display repair preserves original interrupted content'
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
        evaluate("(()=>{const data="+STORE+";data.tasks[0].answer.deliveryKind='progress';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait('document.querySelector(' + json.dumps(failed + ' [data-testid=progress-toggle]') + ')?.getAttribute(\'aria-expanded\')===\'true\'')
        assert evaluate('!!document.querySelector(' + json.dumps(failed + ' [data-step-group-id]:last-child [data-tool-status=succeeded]') + ')'), 'terminal progress retains the last completed tool without manual expansion'
        assert evaluate('!document.querySelector(' + json.dumps(failed + ' [data-testid=turn-completion]') + ')')
        assert evaluate("document.querySelector('[data-testid=composer-activity]')?.textContent.includes('执行记录')"), 'terminal progress does not claim final delivery'
        no_overflow()
        screenshot('assistant-ui-20261022/trace-' + client + '-terminal-progress.png')
        check(client + ' terminal run without final delivery keeps its last operation visible')
        evaluate("(()=>{const data="+STORE+";const task=data.tasks[0];task.answer.deliveryKind='result';task.answer.text='';delete task.answer.contents;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait("document.querySelector('[data-testid=composer-activity]')?.textContent.includes('执行记录')")
        assert evaluate('!document.querySelector(' + json.dumps(failed + ' [data-testid=turn-completion]') + ')'), 'an empty saved answer does not create a final delivery'
        check(client + ' empty saved reply stays undelivered')
        verify_chat_takeover(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,client)
        verify_chat_tool_states(command,evaluate,wait,screenshot,no_overflow,check,client)
        verify_project_cards(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,client)
        verify_job_groups(command,evaluate,wait,desktop,mobile,no_overflow,check,client)
        verify_skill_tool(command,evaluate,wait,desktop,mobile,no_overflow,check,client)
        verify_connector_inspection(command,evaluate,wait,desktop,mobile,no_overflow,check,client)
        verify_resource_access(command,evaluate,wait,desktop,mobile,no_overflow,check,client)
        verify_trace_status(command,evaluate,wait,desktop,mobile,no_overflow,check,client)
    from verify_media_generation import verify_media_generation
    verify_media_generation(command,evaluate,wait,desktop,mobile,no_overflow,check,clients)
    from verify_new_task_suggestion import verify_new_task_suggestion
    verify_new_task_suggestion(command,evaluate,wait,desktop,mobile,no_overflow,check,clients)
    from verify_queue_card import verify_queue_card
    verify_queue_card(command,evaluate,wait,desktop,mobile,no_overflow,check,clients)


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
      task.contentStream={schema:1,items:[{id:'group-intro',type:'chat',text:'准备并行任务。'},{id:'group-event',type:'job-group',title:'并行整理',pageSize:2,jobs:[job(1,'succeeded'),{...job(2,'failed'),kind:'exec',error:'本地示例执行失败',resultPreview:'exit 1'},{...job(3,'succeeded'),completionMarkdown:'已完成本地整理。',resultPreview:'{\"count\":2}',activity:[{id:'child-note',type:'chat',text:'先核对材料。'},{id:'child-read',type:'tool',tool:'file',title:'读取本地材料',status:'succeeded'},{id:'child-status',type:'status-update',severity:'info',description:'继续整理结果。'}]},job(4,'stopped'),job(5,'succeeded')]},{id:'large-group',type:'job-group',title:'批量结果',jobs:large},{id:'loading-group',type:'job-group',title:'加载任务',jobs:[],loadState:'loading'},{id:'loading-single-group',type:'job-group',title:'部分加载的任务组',jobs:[job(87,'succeeded')],loadState:'loading'},{id:'failed-group',type:'job-group',title:'加载失败的任务',jobs:[job(70,'succeeded'),job(71,'succeeded')],loadState:'error'},{id:'single-group',type:'job-group',title:'单个任务',jobs:[{...job(6,'running'),stopAllowed:true}]},{id:'stop-group',type:'job-group',title:'可停止的任务组',identity:{parentJobId:'local-parent',groupKey:'local-group'},stopAllowed:true,jobs:[job(80,'succeeded'),job(81,'failed'),job(82,'pending'),job(83,'queued'),job(84,'running'),job(85,'paused')]},{id:'waiting-group',type:'job-group',title:'等待任务',jobs:[job(7,'pending'),job(8,'queued'),job(9,'paused')]},{id:'empty-group',type:'job-group',title:'空任务组',jobs:[]},{id:'group-summary',type:'job-summary',jobId:'group-job-3',agent:'本地模拟',content:'第三项已完成。'},{id:'group-answer',type:'answer'}]};task.answer.text='本地组件示例已完成。';task.answer.deliveryKind='result';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE))
    command('reload')
    turn='[data-turn-id="'+task_id+'"]'
    toggle=turn+' [data-testid=progress-toggle]'
    wait('!!document.querySelector('+json.dumps(toggle)+')')
    if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('click',toggle)
    group=turn+' [data-step-item-id=group-event]'
    wait('!!document.querySelector('+json.dumps(group+' [data-testid=job-card]')+')')
    assert evaluate('document.querySelectorAll('+json.dumps(group+' [data-testid=job-card]')+').length===2'),'the first local page contains two saved children'
    assert evaluate('document.querySelector('+json.dumps(group)+').textContent.includes("5 / 5") && document.querySelector('+json.dumps(group)+').textContent.includes("1 个失败")'),'completed and failed child counts stay distinct'
    assert evaluate('!!document.querySelector('+json.dumps(group+' .th-job-group-status [data-job-status-icon=stopped]')+')'), 'a finished group with a stopped child uses the source stopped icon'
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
    command('click','.th-child-steps summary')
    assert evaluate("[...document.querySelectorAll('[data-child-event-type]')].map(node=>node.dataset.childEventType).join(',')==='chat,tool,status-update'"), 'the child reader preserves distinct recorded event types and their order'
    assert evaluate("document.querySelector('[data-child-event-id=child-read]').textContent.includes('读取本地材料')"), 'the child tool uses the saved operation'
    assert evaluate("document.querySelector('[data-testid=child-detail]').textContent.includes('已完成本地整理') && !document.querySelector('[data-testid=child-raw-output]').open"), 'the completion and raw output have separate presentation'
    command('click','[data-testid=child-raw-output] summary')
    assert evaluate("document.querySelector('[data-child-output-kind=json]').textContent.includes('\"count\": 2')"), 'the raw JSON can be expanded without altering the saved output'
    command('click','[data-testid=resource-tabs] .th-resource-tab-close')
    wait("!document.querySelector('[data-testid=child-detail]')")
    failed_child=group+' [data-step-item-id=group-child-2] button'
    command('scrollintoview',failed_child);command('click',failed_child)
    wait("document.querySelector('[data-testid=child-detail]')?.dataset.childId==='group-job-2'")
    assert evaluate("document.querySelector('[data-testid=child-detail] [role=alert]').textContent.includes('本地示例执行失败') && document.querySelector('[data-child-output-kind=terminal]').textContent==='这是本地子任务 2 的详情。\\nexit 1' && !document.querySelector('[data-child-assignment]') && document.querySelector('.th-child-status').textContent.includes('子任务已结束')"), 'failed executions show their recorded error, literal detail and output, without an agent assignment'
    command('click','[data-testid=resource-tabs] .th-resource-tab-close');wait("!document.querySelector('[data-testid=child-detail]')")
    running_child=turn+' [data-step-item-id=group-child-6] button'
    command('scrollintoview',running_child);command('click',running_child)
    wait("document.querySelector('[data-testid=child-detail]')?.dataset.childId==='group-job-6'")
    assert evaluate("!!document.querySelector('.th-child-steps') && !document.querySelector('.th-child-status')"), 'a running agent exposes activity without an ended status'
    command('click','.th-child-steps summary')
    assert evaluate("document.querySelector('.th-child-event-working')?.textContent.includes('工作中')"), 'the live status appears in the expanded process'
    wait("getComputedStyle(document.querySelector('.th-child-event-working .th-spinning')).animationName==='th-spin'")
    command('set','media','light','reduced-motion')
    wait("getComputedStyle(document.querySelector('.th-child-event-working .th-spinning')).animationName==='none'")
    command('set','media','light')
    command('click','[data-testid=child-stop]')
    wait("document.querySelector('[data-testid=child-detail]')?.dataset.childStatus==='stopped' && !document.querySelector('[data-testid=child-stop]')")
    wait("document.activeElement===document.querySelector('[data-testid=child-detail]')")
    assert evaluate(f"{STORE}.tasks[0].status==='succeeded' && {STORE}.tasks[0].contentStream.items.find(item=>item.id==='single-group').jobs[0].status==='stopped'"), 'stopping one local child preserves the parent turn and its event identity'
    command('click','[data-testid=resource-tabs] .th-resource-tab-close');wait("!document.querySelector('[data-testid=child-detail]')")
    waiting=turn+' [data-step-item-id=waiting-group]'
    assert evaluate('document.querySelector('+json.dumps(waiting)+').textContent.includes("0 / 3")'), 'pending, queued and paused children do not count as completed'
    assert evaluate('!!document.querySelector('+json.dumps(waiting+' .th-job-group-status [data-job-status-icon=pending]')+')'), 'a group with waiting children uses the source pending icon'
    for number,state,label in ((7,'pending','待处理'),(8,'queued','排队中'),(9,'paused','已暂停')):
        card=waiting+' [data-step-item-id=group-child-'+str(number)+'] button'
        command('scrollintoview',card)
        assert evaluate('document.querySelector('+json.dumps(card)+' ).textContent.includes('+json.dumps('子任务 '+str(number))+') && document.querySelector('+json.dumps(card+' [data-job-status-icon='+state+']')+')!==null'), state+' has its own recorded icon'
        assert evaluate('document.querySelector('+json.dumps(card+' .th-job-status')+').getAttribute("aria-label")==='+json.dumps(label)), state+' has its own accessible status'
        command('click',card);wait("document.querySelector('[data-testid=child-detail]')?.dataset.childStatus==="+json.dumps(state))
        if state!='paused':
            command('click','.th-child-steps summary')
            assert evaluate('document.querySelector(".th-child-event-working").textContent.includes('+json.dumps(label)+')'), state+' appears inside the live process'
        else:
            assert evaluate("!document.querySelector('.th-child-steps') && document.querySelector('.th-child-status').textContent.includes('子任务已结束')")
        command('click','[data-testid=resource-tabs] .th-resource-tab-close');wait("!document.querySelector('[data-testid=child-detail]')")
    large=turn+' [data-step-item-id=large-group] .th-job-group-open'
    evaluate('document.querySelector('+json.dumps(large)+').scrollIntoView({block:"center"})')
    command('click',large);wait("!!document.querySelector('[data-testid=job-group-detail]')")
    if client=='mobile':
        assert evaluate("document.querySelector('.mobile-preview .preview-head').textContent.includes('批量结果')"), 'the group workspace uses the selected group title'
    else:
        assert evaluate("document.querySelector('[data-testid=job-panel-header]').textContent.includes('批量结果') && document.querySelector('[data-testid=resource-tabs] [aria-selected=true]').textContent.includes('子代理')"), 'the shared job tab and group heading retain their separate roles'
    assert evaluate("document.querySelector('[data-testid=job-group-detail]').dataset.virtual==='true' && document.querySelector('[data-testid=job-group-detail] table').getAttribute('aria-rowcount')==='66'"),'more than 60 rows use a bounded table without losing the recorded count'
    assert evaluate("document.querySelector('[data-testid=job-group-detail] thead').textContent.includes('结论') && document.querySelector('[data-testid=job-group-detail] tbody').textContent.includes('结果过大')"),'recorded matching schemas and truncated output are presented honestly'
    assert evaluate("document.querySelectorAll('[data-testid=job-group-detail] [data-job-row]').length<65"),'the large group actually virtualizes its rows'
    evaluate("(()=>{const box=document.querySelector('.th-job-table-scroll');box.scrollTop=box.scrollHeight;box.dispatchEvent(new Event('scroll'));return true})()")
    wait("!!document.querySelector('[data-job-row=large-child-65]')")
    command('focus','[data-job-row=large-child-65] .th-job-table-open');command('press','Enter');wait("document.querySelector('[data-testid=child-detail]')?.dataset.childId==='large-job-65'")
    assert evaluate("document.querySelector('[data-testid=child-detail]').textContent.includes('完成 65')"),'the last virtual row opens its own recorded result'
    assert evaluate("document.querySelectorAll('[data-resource-tab^=job]').length===1"),'a single job workspace is reused for the group and child'
    command('click','[aria-label=返回任务列表]');wait("!!document.querySelector('[data-testid=job-group-detail]')")
    wait("document.activeElement===document.querySelector('[data-job-row=large-child-65] .th-job-table-open')")
    assert evaluate("document.querySelector('.th-job-table-scroll').scrollTop>0"),'returning to the group preserves the virtual table position and focused row'
    command('click','[data-testid=resource-tabs] .th-resource-tab-close');wait("!document.querySelector('[data-testid=job-group-detail]')")
    loading=turn+' [data-step-item-id=loading-group]'
    failed=turn+' [data-step-item-id=failed-group]'
    assert evaluate('document.querySelector('+json.dumps(loading)+').textContent.includes("正在加载任务") && document.querySelector('+json.dumps(failed)+').textContent.includes("加载失败")'),'loading and error remain distinct from an empty group'
    partial=turn+' [data-step-item-id=loading-single-group]'
    assert evaluate('document.querySelector('+json.dumps(partial)+')?.textContent.includes("正在加载任务")'), 'one loaded child does not hide the group loading state'
    assert evaluate("!document.querySelector('[data-resource-tab^=job]')"),'closing the shared workspace leaves no stale child or group tab'
    group_open=failed+' .th-job-group-open';evaluate('document.querySelector('+json.dumps(group_open)+').scrollIntoView({block:"center"})');command('click',group_open)
    wait("document.querySelector('[data-testid=job-group-detail] [role=status]')?.textContent.includes('任务加载失败')")
    command('click','[data-testid=job-group-detail] .th-job-group-retry')
    wait("!!document.querySelector('[data-testid=job-group-detail]') && !document.querySelector('[data-testid=job-group-detail] [role=status]')")
    assert evaluate(f"!{STORE}.tasks[0].contentStream.items.find(item=>item.id==='failed-group').loadState"),'retry updates the same recorded local event'
    command('click','[data-testid=resource-tabs] .th-resource-tab-close');wait("!document.querySelector('[data-testid=job-group-detail]')")
    stoppable=turn+' [data-step-item-id=stop-group] .th-job-group-open'
    command('scrollintoview',stoppable);command('click',stoppable)
    wait("!!document.querySelector('[data-testid=job-group-stop]')")
    command('click','[data-testid=job-group-stop]')
    wait("!document.querySelector('[data-testid=job-group-stop]') && document.activeElement?.dataset.testid==='job-group-detail'")
    assert evaluate(f"{STORE}.tasks[0].contentStream.items.find(item=>item.id==='stop-group').jobs.map(job=>job.status).join(',')==='succeeded,failed,stopped,stopped,stopped,stopped'"),'group stop preserves completed and failed children'
    assert evaluate(f"{STORE}.tasks[0].contentStream.items.find(item=>item.id==='waiting-group').jobs.map(job=>job.status).join(',')==='pending,queued,paused'"),'group stop does not touch another group'
    command('click','[data-testid=resource-tabs] .th-resource-tab-close');wait("!document.querySelector('[data-testid=job-group-detail]')")
    command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
    if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('click',toggle)
    wait('!!document.querySelector('+json.dumps(group)+')')
    assert evaluate('document.querySelector('+json.dumps(group)+').textContent.includes("并行整理")'),'the grouped event survives refresh'
    assert evaluate(f"{STORE}.tasks[0].contentStream.items.find(item=>item.id==='stop-group').jobs[2].status==='stopped'"),'the group stop survives refresh'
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
    evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.contentStream={schema:1,items:[{id:'skill-intro',type:'chat',text:'准备读取技能。'},{id:'skill-read',type:'tool',tool:'file',title:'读取文件',status:'succeeded',skill:{name:'ui-iteration',duplicateName:true,owner:'team'},output:{kind:'file',operation:'read',path:'/demo/skills/ui-iteration/SKILL.md',content:'# 本地模拟技能\\n\\n仅供组件验证。'}},{id:'skill-answer',type:'answer'}]};task.answer.text='本地组件示例已完成。';task.answer.deliveryKind='result';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE))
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
    evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.contentStream={schema:1,items:[{id:'connector-intro',type:'chat',text:'检查已记录的连接器。'},{id:'connector-read',type:'connector-inspection',connectors:[{id:'fixture-mcp',name:'虚构资料库',kind:'mcp',enabled:true,transport:'HTTP',endpoint:'https://example.invalid/mcp',tools:{status:'available',items:[{name:'lookup',description:'查询本地示例'}]},secrets:{status:'available',items:[{name:'示例变量',kind:'环境变量'}]}},{id:'fixture-api',name:'虚构接口',kind:'api',enabled:false,tools:{status:'authorization_required',items:[]},secrets:{status:'unavailable',items:[]}}]},{id:'connector-answer',type:'answer'}]};task.answer.text='本地组件示例已完成。';task.answer.deliveryKind='result';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE))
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
    evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.contentStream={schema:1,items:[{id:'resource-intro',type:'chat',text:'以下是记录中的资源。'},{id:'knowledge-read',type:'resource-access',resourceType:'knowledge',brief:'查阅知识资料',resources:[{id:'source-1',title:'本地记录一'},{id:'source-2',title:'本地记录二'}]},{id:'data-api-read',type:'resource-access',resourceType:'data_api',brief:'查询数据',quota:'exhausted',resources:[{id:'data-1',title:'虚构数据',provider:'本地模拟'}]},{id:'empty-data',type:'resource-access',resourceType:'data_api',brief:'空数据',resources:[]},{id:'resource-answer',type:'answer'}]};task.answer.text='本地组件示例已完成。';task.answer.deliveryKind='result';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE))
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
    evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.contentStream={schema:1,items:[{id:'failed-tool',type:'tool',tool:'file',title:'读取失败',status:'failed'},{id:'status-notice',type:'status-update',severity:'error',description:'本地示例工具遇到错误，继续处理。'},{id:'recovered-tool',type:'tool',tool:'file',title:'恢复读取',status:'succeeded'},{id:'continued-text',type:'chat',text:'处理已继续。'},{id:'status-answer',type:'answer'}]};task.answer.text='本地示例已完成。';task.answer.deliveryKind='result';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE))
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
    evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.status='cancelled';task.answer.text='';task.answer.deliveryKind='progress';delete task.answer.contents;task.contentStream={schema:1,items:[{id:'queue-before',type:'chat',text:'准备排队'},{id:'queue-cancel',type:'queue-cancelled'},{id:'queue-after',type:'chat',text:'保留后续过程'}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""".replace('STORE',STORE))
    command('reload');queue=turn+' [data-testid=queue-cancelled]'
    wait('!!document.querySelector('+json.dumps(queue)+')')
    assert evaluate('document.querySelector('+json.dumps(queue)+').textContent.includes("本地模拟") && document.querySelector('+json.dumps(queue)+').textContent.includes("已取消排队")')
    assert evaluate('(()=>{const root=document.querySelector('+json.dumps(turn)+'),contents=[...root.querySelectorAll("[data-content-id]")].map(node=>node.dataset.contentId),positions=[":activity:stream:queue-before",":queue-cancelled:queue-cancel",":activity:stream:queue-after"].map(suffix=>contents.findIndex(id=>id.endsWith(suffix)));return positions.every(index=>index>=0)&&positions[0]<positions[1]&&positions[1]<positions[2]})()'),'the cancellation remains an independent message between process segments'
    evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.status='succeeded';task.answer.text='后续结果';task.answer.deliveryKind='result';task.contentStream.items.push({id:'queue-answer',type:'answer'});localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""".replace('STORE',STORE))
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
    evaluate("""(()=>{const data=STORE;const task=data.tasks[0];task.status='running';task.started=Date.now();task.step=0;task.answer.text='';task.answer.deliveryKind='progress';delete task.answer.contents;task.attachments=[{id:'trace-file',name:'trace.txt',type:'text/plain',size:12,excerpt:'过程材料'}];task.contentStream={schema:1,items:[{id:'chat-question',type:'question',question:{schema:1,id:'chat-question',prompt:'请选择下一步',multiple:false,options:[{id:'continue',label:'继续'}]}},{id:'chat-intro',type:'chat',text:'先查看 [材料](attachment:trace-file)，再继续处理。'},{id:'chat-failed',type:'tool',tool:'file',title:'读取输入失败',status:'failed'},{id:'chat-resumed',type:'tool',tool:'terminal',title:'继续检查',status:'running'}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""".replace('STORE',STORE))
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
