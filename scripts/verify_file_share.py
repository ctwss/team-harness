"""Local file-sharing controls keep the recorded file and mock scope isolated."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_file_share(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    summary='[data-testid=file-share] > summary'
    panel='[data-file-share-panel]'
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,740)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地文件分享测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        files=[{'id':'alpha','name':'甲.txt','size':3,'type':'text/plain','excerpt':'甲文件正文'},{'id':'beta','name':'乙.txt','size':3,'type':'text/plain','excerpt':'乙文件正文'}]
        events=[{'id':'file-a','type':'resource','file':files[0]},{'id':'file-b','type':'resource','file':files[1]},{'id':'answer','type':'answer'}]
        policy={'taskId':task_id,'attempt':1,'fileId':'alpha','origin':'reply','file':files[0],'owner':True,'teamAccount':True,'maxScope':'public','scope':'task','status':'ready','simulated':True}
        def inject(value):
            evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};data.fileShares=["+json.dumps(value,ensure_ascii=False)+"];localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
            command('reload')
            if client=='desktop':desktop('task/'+task_id)
            else:mobile('task','?id='+task_id)
            wait('!!document.querySelector('+json.dumps('[data-turn-id="'+task_id+'"] [data-testid=content-resource]')+')')
        def open_file(name='甲.txt'):
            command('find','role','button','click','--name',name,'--exact')
            wait("!!document.querySelector('[data-testid=workspace-attachment]')")
        def open_share():
            wait('!!document.querySelector('+json.dumps(summary)+')')
            command('focus',summary);command('press','Enter')
            wait('document.querySelector('+json.dumps('[data-testid=file-share]')+')?.open && getComputedStyle(document.querySelector('+json.dumps(panel)+')).visibility===\'visible\'')
        inject(policy);open_file();open_share()
        assert evaluate('document.querySelector('+json.dumps(panel)+').textContent.includes("本地模拟，未生成分享链接")')
        assert evaluate('(()=>{const r=document.querySelector('+json.dumps(panel)+').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})()'),'share panel remains in the viewport'
        command('focus','[data-file-share-scope=task]');command('press','ArrowDown')
        wait(STORE+'.fileShares[0].scope==="team"')
        assert evaluate('document.querySelector("[data-file-share-scope=team]").getAttribute("aria-checked")==="true"')
        assert evaluate('document.activeElement===document.querySelector("[data-file-share-scope=team]")'),'arrow navigation selects and focuses the next access scope'
        command('press','Escape');wait('!document.querySelector("[data-testid=file-share]").open')
        assert evaluate('document.activeElement===document.querySelector('+json.dumps(summary)+')'),'escape restores the trigger'
        command('reload')
        if client=='desktop':desktop('task/'+task_id)
        else:mobile('task','?id='+task_id)
        wait('!!document.querySelector('+json.dumps('[data-turn-id="'+task_id+'"] [data-testid=content-resource]')+')');open_file();open_share()
        assert evaluate('document.querySelector("[data-file-share-scope=team]").getAttribute("aria-checked")==="true"'),'scope persists across refresh'
        command('press','Escape');command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        open_file('乙.txt');assert evaluate('!document.querySelector('+json.dumps(summary)+')'),'another file has no invented share policy'
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        no_overflow();check(client+' '+str(width)+': share scope, keyboard, viewport, refresh and file isolation')
    for changes,expected in [({'owner':False},'仅所有者可更改'),({'status':'loading'},'正在加载'),({'status':'blocked'},'受到限制'),({'status':'error'},'加载失败')]:
        inject({**policy,**changes});open_file();open_share()
        assert evaluate('document.querySelector('+json.dumps(panel)+').textContent.includes('+json.dumps(expected,ensure_ascii=False)+')')
        if changes.get('owner') is False:
            assert evaluate('document.querySelector("[data-file-share-scope=public]").disabled'),'non-owner cannot change scope'
        if changes.get('status')=='error':
            command('click','.th-file-share-retry');wait(STORE+'.fileShares[0].status==="ready"')
        command('press','Escape');command('press','Escape')
    inject({**policy,'maxScope':'team'});open_file();open_share()
    assert evaluate('!!document.querySelector("[data-file-share-scope=team]")&&!document.querySelector("[data-file-share-scope=public]")')
    command('press','Escape');command('press','Escape')
    inject({**policy,'teamAccount':False});open_file();open_share()
    assert evaluate('!!document.querySelector("[data-file-share-scope=public]")&&!document.querySelector("[data-file-share-scope=team]")')
    check('file-share loading, error/retry, blocked, owner and scope restrictions')
