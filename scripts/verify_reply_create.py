"""The reply creation menu sends a simulated continuation without consuming the draft."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_reply_create(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地讨论任务')
        command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        task_id=evaluate(f'{STORE}.tasks[0].id')
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.chatOnly=true;task.mode='chat';task.answer='已记录的讨论结果。';task.answerDeliveryKind='result';delete task.answerContents;delete task.question;delete task.workTrace;delete task.artifactId;delete task.development;task.contentStream={schema:1,items:[{id:'answer',type:'answer'}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';trigger=turn+' [data-testid=reply-create]';wait('!!document.querySelector('+json.dumps(trigger)+')')
        assert evaluate('!!document.querySelector('+json.dumps(turn+' [data-start-agent]')+')'),'a completed discussion exposes its Agent action directly'
        for field,value in [('readOnly',True),('errorType','quota_limit')]:
            evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+"),answer=task.contentStream.items.find(item=>item.id==='answer');answer["+json.dumps(field)+"]="+json.dumps(value)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
            command('reload');wait('!!document.querySelector('+json.dumps(turn+' [data-testid=ai-answer]')+')')
            assert evaluate('!document.querySelector('+json.dumps(trigger)+') && !document.querySelector('+json.dumps(turn+' [data-start-agent]')+')'),'read-only and error replies must not offer creation or Agent continuation'
            evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");delete task.contentStream.items.find(item=>item.id==='answer')["+json.dumps(field)+"];localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('!!document.querySelector('+json.dumps(trigger)+') && !!document.querySelector('+json.dumps(turn+' [data-start-agent]')+')')
        command('fill','[data-primary-editor=true]','保留未发送草稿')
        count=evaluate(STORE+'.tasks.length');start=turn+' [data-start-agent]'
        command('scrollintoview',start);command('focus',start);command('press','Enter')
        mode_selector='[data-testid=task-composer]' if client=='desktop' else '[data-testid=task-composer-editor]'
        wait('document.querySelector('+json.dumps(mode_selector)+')?.dataset.mode==="agent" && document.querySelector("[data-primary-editor=true]").dataset.editorSource.includes("请基于以上对话开始执行")')
        assert evaluate(STORE+'.tasks.length')==count and evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource.startsWith('保留未发送草稿')"),'the direct Agent action prepares a continuation without submitting or losing the draft'
        command('fill','[data-primary-editor=true]','保留未发送草稿')
        command('scrollintoview',trigger)
        if client=='desktop':command('click',trigger)
        else:command('click',trigger+' [role=button]')
        wait("!!document.querySelector('[role=menu],[role=dialog][aria-label=创建]')")
        assert evaluate("document.querySelector('[role=menu],[role=dialog][aria-label=创建]').textContent.includes('幻灯片') && document.querySelector('[role=menu],[role=dialog][aria-label=创建]').textContent.includes('网站')")
        command('press','Escape');wait("!document.querySelector('[role=menu],[role=dialog][aria-label=创建]')")
        command('scrollintoview',trigger)
        if client=='desktop':command('click',trigger)
        else:command('click',trigger+' [role=button]')
        choice='网站' if client=='desktop' else '幻灯片'
        command('find','role','menuitem' if client=='desktop' else 'button','click','--name',choice,'--exact')
        prompt='根据之前的回答创建网页' if client=='desktop' else '根据之前的回答制作幻灯片'
        wait(f"{STORE}.tasks.some(task=>task.parentTaskId==={json.dumps(task_id)}&&task.prompt==={json.dumps(prompt,ensure_ascii=False)})")
        wait('!document.querySelector('+json.dumps(trigger)+')')
        wait('document.querySelector('+json.dumps(mode_selector)+')?.dataset.mode==="agent"')
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留未发送草稿'"),'creating from the answer preserves the unsent draft'
        wait(f"{STORE}.tasks.find(task=>task.parentTaskId==={json.dumps(task_id)}&&task.prompt==={json.dumps(prompt,ensure_ascii=False)})?.status==='succeeded'")
        child=evaluate(f"{STORE}.tasks.find(task=>task.parentTaskId==={json.dumps(task_id)}&&task.prompt==={json.dumps(prompt,ensure_ascii=False)}).id")
        assert evaluate('!document.querySelector('+json.dumps('[data-turn-id="'+child+'"] [data-testid=reply-create]')+')'),'the resulting agent turn does not masquerade as a discussion'
        no_overflow();check(client+' reply create menu, simulated follow-up, stale action and draft preservation')
