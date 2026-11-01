"""Exercise recorded memory update components using isolated, simulated snapshots."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_memory_update(command, evaluate, wait, desktop, mobile, no_overflow, check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地记忆组件测试')
        command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        task_id=evaluate(f'{STORE}.tasks[0].id')
        summary={'id':'memory-summary','type':'memory-update','timestamp':1793350800000,'created':[{'id':'added','content':'新增模拟记录'}],'updated':[{'id':'changed','content':'更新后的内容','previous':'更新前的内容'}],'deleted':[{'id':'removed','content':'删除的内容'}],'snapshot':{'kind':'summary','summary':'模拟摘要','edits':['第一条指令','第二条指令']}}
        listing={'id':'memory-list','type':'memory-update','timestamp':1793350800000,'created':[],'updated':[],'deleted':[],'snapshot':{'kind':'list','items':[{'id':'one','content':'模拟记忆一'},{'id':'two','content':'模拟记忆二'}]}}
        brief={'id':'memory-brief','type':'memory-update','timestamp':1793350800000,'brief':'仅提供模拟摘要说明'}
        events=[{'id':'before-memory','type':'chat','text':'执行前。'},summary,{'id':'after-memory','type':'chat','text':'执行后。'},listing,brief,{'id':'memory-answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='本地示例完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';wait('document.querySelectorAll('+json.dumps(turn+' [data-testid=memory-update]')+').length===3')
        summary_button=turn+' [data-memory-id=memory-summary] button';list_button=turn+' [data-memory-id=memory-list] button';brief_button=turn+' [data-memory-id=memory-brief] button';dialog='[role=dialog]:has([data-memory-close])'
        assert evaluate('document.querySelector('+json.dumps(summary_button)+').textContent.includes("3 项变更") && document.querySelector('+json.dumps(turn+' [data-memory-id=memory-summary]')+').textContent.includes("本地模拟")')
        command('scrollintoview',summary_button);command('click',summary_button);wait('!!document.querySelector('+json.dumps(dialog)+')')
        assert evaluate('(()=>{const n=document.querySelector('+json.dumps(dialog)+');return n.textContent.includes("新增模拟记录")&&n.textContent.includes("更新前的内容")&&n.textContent.includes("删除的内容")&&n.scrollWidth<=n.clientWidth+1})()')
        command('press','Shift+Tab')
        assert evaluate('document.querySelector('+json.dumps(dialog)+').contains(document.activeElement)'),'reverse keyboard navigation remains within the memory dialog'
        command('click','[data-memory-view]');wait('!!document.querySelector("[data-memory-instruction]")')
        command('fill','[data-memory-instruction]','第三条指令');command('click','[data-memory-add]')
        wait('document.querySelector("[data-memory-manage]").textContent.includes("3")')
        command('click','[data-memory-manage]');wait('!!document.querySelector(\'[data-memory-remove-edit="0"]\')')
        command('click','[data-memory-remove-edit="0"]');command('click','[data-memory-back]');wait('!!document.querySelector("[data-memory-discard]")')
        command('click','[data-memory-resume]');wait('!!document.querySelector("[data-memory-save]")')
        command('click','[data-memory-back]');command('click','[data-memory-discard]');wait('document.querySelector("[data-memory-manage]")?.textContent.includes("3")')
        command('click','[data-memory-manage]');command('click','[data-memory-remove-edit="0"]');command('click','[data-memory-save]');wait('document.querySelector("[data-memory-manage]")?.textContent.includes("2")')
        command('click','[data-memory-close]');wait('!!document.querySelector("[data-memory-view]")')
        command('click','[data-memory-close]');wait('!document.querySelector(".th-memory-dialog[role=dialog]")')
        wait('document.activeElement===document.querySelector('+json.dumps(summary_button)+')')
        command('scrollintoview',list_button);command('click',list_button);command('click','[data-memory-view]');wait('!!document.querySelector("[data-memory-delete=one]")')
        command('click','[data-memory-delete=one]');wait('!!document.querySelector("[data-memory-confirm-delete]")');command('press','Escape');wait('!!document.querySelector("[data-memory-delete=one]")')
        command('click','[data-memory-delete=one]');command('click','[data-memory-confirm-delete]');wait('!document.querySelector("[data-memory-delete=one]") && !!document.querySelector("[data-memory-delete=two]")')
        command('click','[data-memory-close]');wait('!!document.querySelector("[data-memory-view]")');command('click','[data-memory-close]');command('scrollintoview',brief_button);command('click',brief_button);wait('!!document.querySelector("[data-memory-view]")')
        assert evaluate('document.querySelector("[data-memory-view]").disabled && document.querySelector(".th-memory-dialog[role=dialog]").textContent.includes("仅提供模拟摘要说明")')
        command('click','[data-memory-close]');command('reload');wait('!!document.querySelector('+json.dumps(summary_button)+')')
        command('scrollintoview',summary_button);command('click',summary_button);command('click','[data-memory-view]');wait('document.querySelector("[data-memory-manage]")?.textContent.includes("2")')
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].snapshot.edits.join(',')==='第一条指令,第二条指令'"),'local edits do not mutate the recorded snapshot'
        command('click','[data-memory-close]');wait('!!document.querySelector("[data-memory-view]")');command('click','[data-memory-close]');no_overflow()
        check(client+' simulated memory updates, details, temporary summary edits, list deletion and refresh')
