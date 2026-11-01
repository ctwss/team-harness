"""Recorded local file history previews and restores immutable text versions."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_file_history(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,740)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','文件历史测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        original={'id':'file','name':'示例.txt','size':12,'type':'text/plain','excerpt':'原始引用'}
        def text_file(file_id,text):
            return {'id':file_id,'name':'示例.txt','size':len(text.encode()),'type':'text/plain','excerpt':text,'reconstructedText':True}
        versions=[{'id':'v2','createdAt':2000,'author':'成员','file':text_file('v2-file','最新版本正文')},{'id':'v1','createdAt':1000,'author':'成员','file':text_file('v1-file','较早版本正文')}]
        policy={'taskId':task_id,'attempt':1,'fileId':'file','origin':'reply','file':original,'status':'ready','canRestore':True,'changed':False,'currentVersionId':'v2','versions':versions,'simulated':True}
        events=[{'id':'file-event','type':'resource','file':original},{'id':'answer','type':'answer'}]
        def inject(record):
            evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.answer.text='本地演示完成。';task.answer.deliveryKind='result';delete task.answer.contents;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};data.fileHistories=["+json.dumps(record,ensure_ascii=False)+"];localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
            command('reload')
            if client=='desktop':desktop('task/'+task_id)
            else:mobile('task','?id='+task_id)
            wait('!!document.querySelector('+json.dumps('[data-turn-id="'+task_id+'"] [data-testid=content-resource]')+')')
        def open_file():
            command('find','role','button','click','--name','示例.txt','--exact');wait("!!document.querySelector('[data-testid=workspace-attachment]')")
        def open_history():
            command('click','[data-testid=attachment-more] > summary');wait('document.querySelector("[data-testid=attachment-more]")?.open')
            command('click','[data-file-history]');wait('!!document.querySelector("[data-testid=file-history]")')
            wait('document.querySelector("[data-testid=file-history]").contains(document.activeElement)')
        inject(policy);open_file();wait("document.querySelector('[data-testid=workspace-attachment]').textContent.includes('最新版本正文')")
        open_history()
        assert evaluate('(()=>{const r=document.querySelector("[data-testid=file-history]").getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})()')
        assert evaluate('document.querySelector("[data-history-select=v2]").getAttribute("aria-current")==="true"&&!document.querySelector("[data-history-restore=v2]")')
        command('click','[data-history-select=v1]');wait("document.querySelector('[data-testid=workspace-attachment]').textContent.includes('较早版本正文')")
        command('click','[data-history-restore=v1]')
        wait('(()=>{const h='+STORE+'.fileHistories[0];return h.changed&&h.versions.length===3&&h.currentVersionId===h.versions[0].id})()')
        wait('document.activeElement===document.querySelector("[data-testid=file-history] [aria-current=true]")')
        assert evaluate('(()=>{const h='+STORE+'.fileHistories[0],t='+STORE+'.tasks.find(t=>t.id==='+json.dumps(task_id)+');return h.versions[0].file.excerpt==="较早版本正文"&&h.versions[1].id==="v2"&&h.versions[2].id==="v1"&&t.contentStream.items[0].file.excerpt==="原始引用"})()'),'restore appends a new version without rewriting its source'
        command('press','Escape');wait('!document.querySelector("[data-testid=file-history]")')
        assert evaluate('document.activeElement===document.querySelector("[data-testid=attachment-more] > summary")'),'closing history restores the trigger'
        wait("document.querySelector('[data-testid=workspace-attachment]').textContent.includes('较早版本正文')")
        with TemporaryDirectory(prefix='team-harness-file-history-') as directory:
            destination=Path(directory)/'restored.txt';command('download','[data-testid=attachment-download]',str(destination))
            assert destination.read_text()=='较早版本正文','download follows the simulated current version'
        command('reload')
        if client=='desktop':desktop('task/'+task_id)
        else:mobile('task','?id='+task_id)
        wait('!!document.querySelector('+json.dumps('[data-turn-id="'+task_id+'"] [data-testid=content-resource]')+')');open_file()
        wait("document.querySelector('[data-testid=workspace-attachment]').textContent.includes('较早版本正文')");open_history()
        assert evaluate('document.querySelectorAll("[data-history-version]").length===3'),'restored history persists across refresh'
        command('press','Escape');wait('!document.querySelector("[data-testid=file-history]")');wait('document.activeElement===document.querySelector("[data-testid=attachment-more] > summary")');command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        no_overflow();check(client+' '+str(width)+': version preview, immutable restore, refresh and focus')
    for changes,expected in [({'status':'loading'},'正在加载'),({'status':'error'},'加载失败'),({'canRestore':False},'')]:
        inject({**policy,**changes});open_file();open_history()
        if expected:assert evaluate('document.querySelector("[data-testid=file-history]").textContent.includes('+json.dumps(expected,ensure_ascii=False)+')')
        if changes.get('status')=='error':
            command('click','.th-file-history-retry');wait(STORE+'.fileHistories[0].status==="ready"')
            wait('document.activeElement===document.querySelector(".th-file-history-back")')
        if changes.get('canRestore') is False:assert evaluate('document.querySelector("[data-history-restore=v1]").disabled')
        command('press','Escape');wait('!document.querySelector("[data-testid=file-history]")');wait('document.activeElement===document.querySelector("[data-testid=attachment-more] > summary")');command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
    inject(policy)
    evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+"),at=Date.now()+60000,next={...structuredClone(task),id:task.id+'-running',parentTaskId:task.id,status:'running',started:at,executionStartedAt:at,step:0,answer:{text:'',deliveryKind:'progress'},contentStream:{schema:1,items:[]},attachments:undefined,events:[{status:'running',at}]};delete next.artifactId;data.tasks.push(next);localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
    command('reload');mobile('task','?id='+task_id);wait('!!document.querySelector('+json.dumps('[data-turn-id="'+task_id+'"] [data-testid=content-resource]')+')')
    open_file();open_history()
    assert evaluate('document.querySelector("[data-history-restore=v1]").disabled && document.querySelector("[data-history-restore=v1]").title.includes("任务运行时")'),'a newer running turn blocks restoration from an older task route'
    command('press','Escape');wait('!document.querySelector("[data-testid=file-history]")');wait('document.activeElement===document.querySelector("[data-testid=attachment-more] > summary")');command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
    empty={**policy,'versions':[]};del empty['currentVersionId'];inject(empty);open_file();open_history()
    assert evaluate('document.querySelector("[data-testid=file-history]").textContent.includes("没有历史记录")')
    check('file history loading, error/retry, empty and read-only states')
