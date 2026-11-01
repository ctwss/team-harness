"""The reader's local file menu copies only recorded text and locates its own turn."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_file_actions(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,740)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','文件操作测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        content='完整示例正文'
        files=[{'id':'full','name':'完整.txt','size':len(content.encode()),'type':'text/plain','excerpt':content,'reconstructedText':True},{'id':'partial','name':'摘要.txt','size':99,'type':'text/plain','excerpt':'仅保存的摘要'},{'id':'table','name':'表格.csv','size':3,'type':'text/csv','excerpt':'a,b'}]
        events=[{'id':'file-'+file['id'],'type':'resource','file':file} for file in files]+[{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.answer.text='本地演示完成。';task.answer.deliveryKind='result';delete task.answer.contents;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};data.fileFavorites=[{taskId:task.id,attempt:1,fileId:'full',origin:'reply',file:"+json.dumps(files[0],ensure_ascii=False)+",favorite:false,canChange:true,simulated:true}];const next={...structuredClone(task),id:task.id+'-next',parentTaskId:task.id,title:'后续记录',prompt:'继续说明',answer:{text:'后续阅读内容。\\n\\n'.repeat(220)},started:task.started+10000,contentStream:{schema:1,items:[{id:'next-answer',type:'answer'}]}};delete next.artifactId;data.tasks.unshift(next);localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        if client=='desktop':desktop('task/'+task_id+'-next')
        else:mobile('task','?id='+task_id+'-next')
        turn='[data-turn-id="'+task_id+'"]';wait('!!document.querySelector('+json.dumps(turn+' [data-testid=content-resource]')+')')
        def open_file(name):
            command('find','role','button','click','--name',name,'--exact');wait("!!document.querySelector('[data-testid=workspace-attachment]')")
        summary='[data-testid=attachment-more] > summary';menu='[data-testid=attachment-more] [data-file-link-menu]'
        def open_menu():
            command('focus',summary);command('press','Enter')
            wait('document.querySelector("[data-testid=attachment-more]")?.open && getComputedStyle(document.querySelector('+json.dumps(menu)+')).visibility==="visible"')
            assert evaluate('(()=>{const r=document.querySelector('+json.dumps(menu)+').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})()'),'menu remains inside the viewport'
        open_file('完整.txt');open_menu()
        assert evaluate('document.querySelector("[data-file-favorite]").textContent.includes("模拟收藏")')
        command('click','[data-file-favorite]');wait(STORE+'.fileFavorites[0].favorite===true')
        open_menu();assert evaluate('document.querySelector("[data-file-favorite]").textContent.includes("取消模拟收藏")')
        assert evaluate('document.querySelector("[data-file-copy]").textContent.includes("复制内容")')
        evaluate("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.__fileCopied=value}}})")
        command('click','[data-file-copy]');wait('window.__fileCopied==='+json.dumps(content,ensure_ascii=False))
        assert evaluate('!document.querySelector("[data-testid=attachment-more]").open && document.activeElement===document.querySelector('+json.dumps(summary)+')')
        open_menu();command('press','Escape');wait('!document.querySelector("[data-testid=attachment-more]").open')
        assert evaluate('document.activeElement===document.querySelector('+json.dumps(summary)+')'),'escape restores the menu trigger'
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        open_file('摘要.txt');open_menu();assert evaluate('document.querySelector("[data-file-copy]").textContent.includes("复制已记录摘要")')
        assert evaluate('!document.querySelector("[data-file-favorite]")'),'another file does not inherit the favorite control'
        assert evaluate("(()=>{let n=document.querySelector('[data-testid=chat-transcript]');while(n){const s=getComputedStyle(n);if(n.scrollHeight>n.clientHeight&&['auto','scroll'].includes(s.overflowY)){n.scrollTop=n.scrollHeight;return n.scrollTop>0}n=n.parentElement}return false})()"),'the later reply creates an independently scrollable history'
        wait('(()=>{const r=document.querySelector('+json.dumps(turn)+').getBoundingClientRect();return r.bottom<0})()')
        command('click','[data-file-locate]');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        wait('(()=>{const node=document.querySelector('+json.dumps(turn)+');if(!node)return false;const r=node.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0})()')
        open_file('表格.csv');open_menu();assert evaluate('!document.querySelector("[data-file-copy]")'),'spreadsheet content has no unsupported copy action'
        command('press','Escape');command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        no_overflow();check(client+' '+str(width)+': conditional copy, exact turn location, menu keyboard and focus')
