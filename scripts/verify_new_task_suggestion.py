"""The new-task suggestion remains distinct from a follow-up draft."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_new_task_suggestion(command, evaluate, wait, desktop, mobile, no_overflow, check, clients=('desktop','mobile')):
    click=role_clicker(command)
    prompt='整理一个新的本地示例计划'
    for client in clients:
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','新任务建议组件验证')
        command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        task_id=evaluate(f'{STORE}.tasks[0].id')
        if client=='desktop':desktop()
        else:mobile()
        command('fill','[data-primary-editor=true]','原有新任务草稿')
        if client=='desktop':desktop('task/'+task_id)
        else:mobile('task','?id='+task_id)
        wait("location.hash.includes('/task/')")
        evaluate("""(()=>{const data=STORE,task=data.tasks.find(item=>item.id===TASK);task.answer.text='本轮结果';task.answer.deliveryKind='result';delete task.answer.contents;task.contentStream={schema:1,items:[{id:'before-suggest',type:'chat',text:'开始整理'},{id:'suggest-event',type:'new-task-suggestion',title:'另建计划',prompt:PROMPT,reason:'范围适合单独处理'},{id:'after-suggest',type:'chat',text:'本轮继续'},{id:'suggest-answer',type:'answer'}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE).replace('TASK',json.dumps(task_id)).replace('PROMPT',json.dumps(prompt,ensure_ascii=False)))
        command('reload')
        card='[data-testid=new-task-suggestion][data-suggestion-id=suggest-event]';view=card+' [data-suggestion-action=view]'
        wait('!!document.querySelector('+json.dumps(view)+')')
        assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("本地模拟")')
        command('scrollintoview',view);command('focus',view);command('press','Enter')
        modal='[role=dialog][aria-modal=true]:has([data-suggestion-modal-accept])'
        wait('!!document.querySelector('+json.dumps(modal+' [data-suggestion-modal-accept]')+')')
        assert evaluate('document.querySelector('+json.dumps(modal)+').textContent.includes("范围适合单独处理") && document.querySelector('+json.dumps(modal)+').textContent.includes('+json.dumps(prompt,ensure_ascii=False)+')'),'the dialog presents the recorded reason and prompt'
        command('press','Escape');wait('!document.querySelector('+json.dumps(modal+' [data-suggestion-modal-accept]')+')')
        wait('document.activeElement===document.querySelector('+json.dumps(view)+')')
        command('press','Enter');wait('!!document.querySelector('+json.dumps(modal+' [data-suggestion-modal-accept]')+')')
        count=evaluate(f'{STORE}.tasks.length')
        command('click',modal+' [data-suggestion-modal-accept]')
        wait("document.querySelector('[data-primary-editor=true]')?.dataset.editorSource==="+json.dumps('原有新任务草稿\n\n'+prompt,ensure_ascii=False))
        assert evaluate(f'{STORE}.tasks.length==={count}'),'starting a suggestion only fills the new draft'
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='suggest-event').decision==='accepted'")
        if client=='desktop':desktop('task/'+task_id)
        else:mobile('task','?id='+task_id)
        wait("location.hash.includes('/task/')")
        wait('!!document.querySelector('+json.dumps(card)+')')
        dismiss=card+' [data-suggestion-action=dismiss]';command('scrollintoview',dismiss);command('click',dismiss)
        wait('!document.querySelector('+json.dumps(card)+')')
        route=evaluate('location.hash')
        assert '/task/' in route,'dismissing a suggestion must stay in its conversation: '+str(route)
        command('reload');wait("!!document.querySelector('[data-testid=conversation-page]')")
        assert evaluate('!document.querySelector('+json.dumps(card)+')'),'a dismissed suggestion stays hidden after reload'
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='suggest-event').decision==='dismissed'")
        if client=='desktop':desktop()
        else:mobile()
        wait("document.querySelector('[data-primary-editor=true]')?.dataset.editorSource==="+json.dumps('原有新任务草稿\n\n'+prompt,ensure_ascii=False))
        assert evaluate(f'{STORE}.tasks.length==={count}'),'dismissal neither clears the new draft nor creates a task'
        no_overflow()
        check(client+' new-task suggestion details, focus, draft preservation, local decision and refresh')
