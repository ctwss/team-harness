"""File reader metadata uses recorded mock status and scoped latest identity."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_file_brief(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,740)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','文件标题状态测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        old={'id':'old','name':'示例.txt','type':'text/plain','size':3,'excerpt':'old'}
        new={'id':'new','name':'新版.txt','type':'text/plain','size':3,'excerpt':'new'}
        target={'taskId':task_id,'attempt':1,'fileId':'new','origin':'reply','file':new}
        brief={'taskId':task_id,'attempt':1,'fileId':'old','origin':'reply','file':old,'detail':{'kind':'editable','state':'outdated','location':'cloud','latest':target},'simulated':True}
        history={'taskId':task_id,'attempt':1,'fileId':'old','origin':'reply','file':old,'status':'ready','canRestore':False,'changed':False,'currentVersionId':'v1','versions':[{'id':'v1','createdAt':1000,'author':'成员','file':{'id':'v1-file','name':'示例.txt','type':'text/plain','size':3,'excerpt':'old','reconstructedText':True}}],'simulated':True}
        events=[{'id':'old-event','type':'resource','file':old},{'id':'new-event','type':'resource','file':new},{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.answer='本地演示完成';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};data.fileBriefs=["+json.dumps(brief,ensure_ascii=False)+"];data.fileHistories=["+json.dumps(history,ensure_ascii=False)+"];localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        if client=='desktop':desktop('task/'+task_id)
        else:mobile('task','?id='+task_id)
        wait('!!document.querySelector('+json.dumps('[data-turn-id="'+task_id+'"] [data-testid=content-resource]')+')')
        def open_old():
            command('find','role','button','click','--name','示例.txt','--exact');wait("!!document.querySelector('[data-testid=workspace-attachment]')")
        def update(detail):
            evaluate("(()=>{const data="+STORE+";data.fileBriefs[0].detail="+json.dumps(detail,ensure_ascii=False)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()")
        open_old();wait("document.querySelector('[data-testid=file-brief]')?.textContent.includes('切换至最新')")
        assert evaluate('!document.querySelector("[data-file-brief-latest]").disabled && document.querySelector("[data-testid=file-brief]").textContent.includes("本地模拟")')
        hit=evaluate('(()=>{const n=document.querySelector("[data-file-brief-latest]"),r=n.getBoundingClientRect(),h=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);return {width:r.width,left:r.left,right:r.right,reachable:h===n||n.contains(h)}})()')
        assert hit['width']>=35 and hit['left']>=0 and hit['right']<=width and hit['reachable'],'the latest-version action must be visible and reachable: '+str(hit)
        command('click','[data-file-brief-latest]');wait("document.querySelector('[data-testid=attachment-title]')?.textContent==='新版.txt'")
        wait('document.activeElement===document.querySelector("[data-testid=attachment-title]")')
        assert evaluate('!document.querySelector("[data-testid=file-brief]")'),'another file cannot inherit this status'
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')");open_old()
        for state,label in [('saved','已保存'),('saving','保存中'),('error','保存失败'),('running','结束后可编辑'),('running-while-editing','编辑仍可继续')]:
            update({'kind':'editable','state':state,'location':'local'});wait('document.querySelector("[data-testid=file-brief]")?.dataset.fileBriefState==='+json.dumps(state))
            assert evaluate('document.querySelector("[data-testid=file-brief]").textContent.includes('+json.dumps(label,ensure_ascii=False)+')')
        update({'kind':'pasted'});wait("document.querySelector('[data-testid=file-brief]')?.textContent.includes('自动保存')")
        update({'kind':'skill','owner':'team','updatedAt':1000,'creator':'成员'});wait("document.querySelector('[data-testid=file-brief]')?.textContent.includes('团队') && document.querySelector('[data-testid=file-brief]')?.textContent.includes('成员')")
        update({'kind':'local','updatedAt':1000});wait("document.querySelector('[data-testid=file-brief]')?.textContent.includes('最后修改')")
        update({'kind':'editable','state':'outdated','location':'cloud','latest':{**target,'taskId':'other'}});wait('document.querySelector("[data-file-brief-latest]")?.disabled')
        update({'kind':'editable','state':'outdated','location':'cloud','latest':{**target,'file':{**new,'excerpt':'replaced'}}});wait('document.querySelector("[data-file-brief-latest]")?.disabled')
        command('click','[data-testid=attachment-more] > summary');wait('document.querySelector("[data-testid=attachment-more]")?.open');command('click','[data-file-history]');wait('!!document.querySelector("[data-testid=file-history]")')
        assert evaluate('!document.querySelector("[data-testid=file-brief]")'),'history has its own title, not the current file status'
        command('press','Escape');wait('!document.querySelector("[data-testid=file-history]")');wait('!!document.querySelector("[data-testid=file-brief]")')
        evaluate("(()=>{const data="+STORE+";data.fileBriefs[0].file.excerpt='replaced';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()")
        wait('!document.querySelector("[data-testid=file-brief]")')
        no_overflow();check(client+' '+str(width)+' file brief statuses, history isolation, scoped latest and focus')
