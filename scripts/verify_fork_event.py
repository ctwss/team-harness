"""A fork divider follows recorded event order and only links known local sources."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker, message_tool, install_long_fixture


def verify_fork_event(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait);install_long_fixture(command,evaluate,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地来源事件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        events=[{'id':'fork-known','type':'session-forked','sourceSessionId':'example-project-32'}, {'id':'fork-missing','type':'session-forked','sourceSessionId':'missing-source','title':'已移除的示例'+('长标题'*30)}, {'id':'fork-chat','type':'chat','text':'继续记录。'}, {'id':'fork-answer','type':'answer'}, {'id':'fork-last','type':'session-forked','sourceSessionId':'missing-source'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer.text='本地示例完成。';task.answer.deliveryKind='result';delete task.answer.contents;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');known='[data-testid=fork-event][data-fork-id=fork-known]';missing='[data-testid=fork-event][data-fork-id=fork-missing]'
        wait('!!document.querySelector('+json.dumps(known)+') && !!document.querySelector('+json.dumps(missing)+')')
        assert evaluate('!document.querySelector("[data-fork-id=fork-last]") && !document.querySelector('+json.dumps(missing+' button')+') && document.querySelector('+json.dumps(missing)+').textContent.includes("来源任务不可用")')
        no_overflow()
        link=known+' button';command('scrollintoview',link);command('click',link)
        wait("!!document.querySelector('[data-turn-id=example-project-32]')")
        command('back');wait('!!document.querySelector('+json.dumps(known)+')')
        if client=='desktop':desktop('task/example-project-32')
        else:mobile('task','?id=example-project-32')
        wait("!!document.querySelector('[data-turn-id=example-project-32]')")
        message_tool(command,evaluate,wait,'在新任务中继续');wait("!!document.querySelector('[data-testid=branch-context]')")
        command('fill','[data-primary-editor=true]','基于已有对话继续');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].branch?.turns.length===32");command('reload')
        wait("!!document.querySelector('.th-branch-origin button')")
        assert evaluate("document.querySelector('.th-branch-origin').textContent.includes('继续自') && document.querySelector('.th-branch-origin button').getAttribute('aria-label').includes('共 32 轮')")
        command('scrollintoview','.th-branch-origin button');command('click','.th-branch-origin button')
        wait("!!document.querySelector('[data-turn-id=example-project-32] [data-search-match]')")
        no_overflow();check(client+' recorded fork ordering, missing source, legacy branch and navigation')
