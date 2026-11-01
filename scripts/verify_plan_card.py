"""Plan edits and decisions are local, event-scoped and shared with the workspace."""
import json
import tempfile
from pathlib import Path
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_plan_card(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,740)]:
        command('set','viewport',str(width),str(height))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地计划组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        table='| 项目 | 结果 |\n| --- | --- |\n| 甲 | 乙 |'
        long_plan='# 原计划\n\n'+'\n\n'.join('步骤 '+str(i) for i in range(1,16))+'\n\n'+table
        def plan(ident,title,status='pending',tool_status='succeeded'):
            return {'id':ident,'type':'tool','tool':'plan','title':'提交计划','status':tool_status,'output':{'kind':'plan','title':title,'path':'/demo/'+ident+'.md','content':long_plan,'status':status,**({'error':'本地模拟准备失败'} if status=='failed' else {})}}
        rich=plan('plan-rich','富文本计划');rich['output']['content']='准备材料'
        paste=plan('plan-paste','粘贴计划');paste['output']['content']='原有内容'
        todo=plan('plan-todo','待办计划');todo['output']['content']='- [ ] 准备\n- [x] 完成'
        wrapped=plan('plan-wrapped','自动换行计划');wrapped['output']['content']='短段落自动换行'*90
        events=[{'id':'plan-intro','type':'chat','text':'整理模拟计划。'},plan('plan-one','第一份计划'),plan('plan-two','第二份计划'),plan('plan-failed','失败计划','failed','failed'),plan('plan-stale','失败但保留的计划','pending','failed'),plan('plan-stopped','停止但保留的计划','pending','running'),rich,paste,todo,wrapped,{'id':'plan-answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        one=turn+' [data-plan-id=plan-one]';two=turn+' [data-plan-id=plan-two]';failed=turn+' [data-plan-id=plan-failed]'
        wait('!!document.querySelector('+json.dumps(one)+') && !!document.querySelector('+json.dumps(failed)+')')
        assert evaluate('document.querySelector('+json.dumps(failed)+').textContent.includes("本地模拟准备失败") && !document.querySelector('+json.dumps(failed+' [data-plan-decision]')+')')
        assert evaluate('document.querySelector("[data-plan-id=plan-stale]").textContent.includes("计划失败（模拟）") && !document.querySelector("[data-plan-id=plan-stale] [data-plan-decision]")'),'a failed tool cannot present a stale pending plan as actionable'
        assert evaluate('document.querySelector("[data-plan-id=plan-stopped]").textContent.includes("计划已停止（模拟）") && !document.querySelector("[data-plan-id=plan-stopped] [data-plan-decision]")'),'an interrupted tool cannot present a stale pending plan as actionable'
        wrap=turn+' [data-plan-id=plan-wrapped]';measurement=wrap+' .th-plan-measure';wrap_button=wrap+' [data-plan-expand]'
        wait('document.querySelector('+json.dumps(measurement)+')?.getBoundingClientRect().width>0')
        if client=='mobile':
            wait('document.querySelector('+json.dumps(measurement)+').getBoundingClientRect().height>400 && !!document.querySelector('+json.dumps(wrap_button)+')')
            command('scrollintoview',wrap_button);command('click',wrap_button);wait('document.querySelector('+json.dumps(wrap_button)+').getAttribute("aria-expanded")==="true"')
            assert evaluate('document.querySelector('+json.dumps(wrap+' .th-plan-body')+').getBoundingClientRect().height>400'),'a wrapped paragraph can be read in full'
            evaluate('document.querySelector('+json.dumps(wrap_button)+').scrollIntoView({block:"center"})')
            wait('(()=>{const e=document.querySelector('+json.dumps(wrap_button)+'),r=e?.getBoundingClientRect();return r&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()')
            command('click',wrap_button);wait('document.querySelector('+json.dumps(wrap_button)+').getAttribute("aria-expanded")==="false"')
        else:
            assert evaluate('document.querySelector('+json.dumps(measurement)+').getBoundingClientRect().height<=400 && !document.querySelector('+json.dumps(wrap_button)+')'),'short rendered content has no unnecessary expansion'
        expand=one+' [data-plan-expand]';command('scrollintoview',expand);command('click',expand);wait('document.querySelector('+json.dumps(expand)+').getAttribute("aria-expanded")==="true"')
        command('click',one+' [data-plan-edit]');editor=one+' [data-plan-content]';wait('document.querySelector('+json.dumps(editor)+')?.tagName==="TEXTAREA"')
        assert evaluate('getComputedStyle(document.querySelector('+json.dumps(one+' [data-plan-edit]')+')).borderRadius==="8px" && document.querySelector('+json.dumps(editor)+').getBoundingClientRect().height>=180'),'native plan controls keep their styles through both CSS compilers'
        assert evaluate('document.querySelector('+json.dumps(editor)+').tagName==="TEXTAREA" && document.querySelector('+json.dumps(editor)+').value.includes("| 项目 | 结果 |")'),'unsupported table Markdown falls back to an exact source editor'
        command('scrollintoview',editor)
        wait('(()=>{const e=document.querySelector('+json.dumps(editor)+'),r=e?.getBoundingClientRect();return r&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()')
        command('click',editor);command('press','Control+A');command('press','Backspace');wait('document.querySelector('+json.dumps(one+' [data-plan-decision=accept]')+').disabled')
        command('fill',editor,'# 对话中编辑\n\n第一版\n\n'+table);wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].output.content.includes('第一版')")
        launch=one+' [data-plan-open]';command('scrollintoview',launch);command('click',launch)
        pane='[data-testid=tool-detail][data-tool-id=plan-one] [data-plan-id=plan-one]';wait('!!document.querySelector('+json.dumps(pane)+')')
        command('click',pane+' [data-plan-edit]');command('fill',pane+' [data-plan-content]','# 工作区编辑\n\n第二版')
        wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].output.content.includes('第二版')")
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait('!document.querySelector('+json.dumps(pane)+')');wait('document.activeElement===document.querySelector('+json.dumps(launch)+')')
        wait('document.querySelector('+json.dumps(editor)+')?.value.includes("第二版")')
        with tempfile.TemporaryDirectory(prefix='team-harness-plan-') as directory:
            path=Path(directory)/'plan.md';command('scrollintoview',one+' [data-plan-download]');command('download',one+' [data-plan-download]',str(path))
            assert path.read_text()=='# 工作区编辑\n\n第二版','download contains only the current recorded local text'
        for card,decision,status in [(two,'cancel','cancelled'),(one,'accept','accepted')]:
            button=card+' [data-plan-decision='+decision+']';command('scrollintoview',button);command('click',button)
            wait('document.querySelector('+json.dumps(card)+')?.dataset.planStatus==='+json.dumps(status))
            wait('document.activeElement===document.querySelector('+json.dumps(card)+')')
        command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        wait('document.querySelector('+json.dumps(one)+')?.dataset.planStatus==="accepted" && document.querySelector('+json.dumps(two)+')?.dataset.planStatus==="cancelled"')
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].output.content.includes('第二版')")
        rich_card=turn+' [data-plan-id=plan-rich]';command('scrollintoview',rich_card+' [data-plan-edit]');command('click',rich_card+' [data-plan-edit]')
        rich_editor=rich_card+' [data-testid=plan-rich-editor] [data-plan-content]';wait('!!document.querySelector('+json.dumps(rich_editor)+')')
        assert evaluate('document.querySelectorAll("[data-primary-editor=true]").length===1'),'the plan editor is independent of the conversation composer'
        command('focus',rich_editor);command('press','Control+A');toolbar='[role=toolbar][aria-label=文本格式]:not([hidden])';wait('!!document.querySelector('+json.dumps(toolbar+' [data-plan-block]')+')')
        command('click',toolbar+' [data-format=bold]');wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='plan-rich').output.content==='**准备材料**'")
        command('select',toolbar+' [data-plan-block]','h2');wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='plan-rich').output.content.startsWith('## ')")
        command('select',toolbar+' [data-plan-block]','todo');wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='plan-rich').output.content.includes('- [ ]')")
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.contentStream.items.find(item=>item.id==='plan-rich').output.content="+json.dumps(table,ensure_ascii=False)+";const value=JSON.stringify(data);localStorage.setItem('team-harness.demo.v1',value);window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',newValue:value}));return true})()")
        wait('document.querySelector('+json.dumps(rich_card+' textarea[data-plan-content]')+')?.value==='+json.dumps(table,ensure_ascii=False))
        paste_card=turn+' [data-plan-id=plan-paste]';command('scrollintoview',paste_card+' [data-plan-edit]');command('click',paste_card+' [data-plan-edit]')
        paste_editor=paste_card+' [data-testid=plan-rich-editor] [data-plan-content]';wait('!!document.querySelector('+json.dumps(paste_editor)+')')
        evaluate("(()=>{const data=new DataTransfer();data.setData('text/plain',"+json.dumps(table,ensure_ascii=False)+");return document.querySelector("+json.dumps(paste_editor)+").dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}))})()")
        wait('!!document.querySelector('+json.dumps(paste_card+' .th-plan-rich-notice')+')')
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='plan-paste').output.content==='原有内容'"),'unsupported paste must not change source'
        source_button=paste_card+' [data-plan-source-edit]';command('scrollintoview',source_button)
        wait('(()=>{const e=document.querySelector('+json.dumps(source_button)+'),r=e?.getBoundingClientRect();return r&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()')
        command('click',source_button);wait('document.activeElement===document.querySelector('+json.dumps(paste_card+' textarea[data-plan-content]')+')')
        command('fill',paste_card+' textarea[data-plan-content]',table);wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='plan-paste').output.content==="+json.dumps(table,ensure_ascii=False))
        todo_card=turn+' [data-plan-id=plan-todo]';command('scrollintoview',todo_card+' [data-plan-edit]');command('click',todo_card+' [data-plan-edit]')
        checkbox=todo_card+' [data-plan-content] li[data-type=taskItem] input[type=checkbox]';wait('document.querySelectorAll('+json.dumps(checkbox)+').length===2')
        assert evaluate('!document.querySelectorAll('+json.dumps(checkbox)+')[0].checked && document.querySelectorAll('+json.dumps(checkbox)+')[1].checked'),'the recorded task states are editable'
        assert evaluate('getComputedStyle(document.querySelector('+json.dumps(checkbox)+')).width==="15px" && document.querySelector('+json.dumps(checkbox)+').getAttribute("aria-label").includes("准备")'),'native task control keeps its style and accessible name'
        command('click',todo_card+' [data-plan-content] li[data-type=taskItem]:first-child input[type=checkbox]');wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='plan-todo').output.content.startsWith('- [x] 准备')")
        command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        command('scrollintoview',todo_card+' [data-plan-edit]');command('click',todo_card+' [data-plan-edit]');wait('document.querySelectorAll('+json.dumps(checkbox)+').length===2')
        assert evaluate('document.querySelectorAll('+json.dumps(checkbox)+')[0].checked && document.querySelectorAll('+json.dumps(checkbox)+')[1].checked'),'task completion survives refresh'
        no_overflow();check(client+' '+str(width)+' plan formatting, task lists, exact fallback and paste, workspace sync, decisions and refresh')
