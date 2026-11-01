"""An explicit website suggestion sends one local continuation and respects read-only records."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_website_suggestion(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地网站建议测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.chatOnly=false;task.answer='已记录的成果。';task.answerDeliveryKind='result';delete task.answerContents;delete task.question;delete task.workTrace;task.contentStream={schema:1,items:[{id:'answer',type:'answer',isBuildWebsiteSuggestion:true,readOnly:true}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';wait('!!document.querySelector('+json.dumps(turn+' [data-testid=ai-answer]')+')')
        assert evaluate('!document.querySelector('+json.dumps(turn+' [data-testid=website-suggestion]')+')'),'read-only suggestions are hidden'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.contentStream.items[0].readOnly=false;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');button=turn+' [data-testid=website-suggestion]';wait('!!document.querySelector('+json.dumps(button)+')')
        mode_selector='[data-testid=task-composer]' if client=='desktop' else '[data-testid=task-composer-editor]'
        mode=evaluate('document.querySelector('+json.dumps(mode_selector)+').dataset.mode')
        command('fill','[data-primary-editor=true]','保留网站建议草稿');command('scrollintoview',button);command('click',button)
        wait(f"{STORE}.tasks.some(task=>task.parentTaskId==={json.dumps(task_id)}&&task.prompt==='请根据之前的结果创建网站')")
        wait('!document.querySelector('+json.dumps(button)+')')
        assert evaluate('document.querySelector('+json.dumps(mode_selector)+').dataset.mode')==mode,'the website suggestion keeps the selected conversation mode'
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留网站建议草稿'"),'the explicit action leaves the unsent draft intact'
        no_overflow();check(client+' explicit website suggestion, read-only gating, local continuation and draft preservation')
