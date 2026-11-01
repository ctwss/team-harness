"""Message session tags navigate only to a still-existing local conversation."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker, install_long_fixture


def verify_inline_session(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    command('set','viewport','1440','900');reset_desktop(desktop,click,wait);install_long_fixture(command,evaluate,wait)
    task='example-project-32'
    parts=[{'kind':'text','text':'参考 '},{'kind':'session','sessionId':'example-login-project-17','title':'登录排障','summary':'本地任务摘要','available':True,'simulated':True},{'kind':'text','text':'、'},{'kind':'session','sessionId':'unavailable','title':'已移除','available':False,'simulated':True},{'kind':'text','text':'、'},{'kind':'session','sessionId':'stale-session','title':'过期会话','available':True,'simulated':True},{'kind':'text','text':'。'}]
    refs=[{'sessionId':'example-login-project-17','title':'独立任务引用','available':True,'simulated':True},{'sessionId':'unavailable','title':'已移除引用','available':False,'simulated':True},{'sessionId':'stale-session','title':'过期引用','available':True,'simulated':True}]
    plain='参考 登录排障、已移除、过期会话。'
    evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.prompt="+json.dumps(plain,ensure_ascii=False)+";task.inlineContents="+json.dumps({'schema':1,'parts':parts},ensure_ascii=False)+";task.taskReferences="+json.dumps(refs,ensure_ascii=False)+";for(const [id,authorRef] of [['separate-reference-message',{kind:'human',id:'member',name:'成员'}],['teammate-reference-message',{kind:'human',id:'teammate',name:'协作者'}],['bot-reference-message',{kind:'bot',id:'developer',name:'助手'}]])data.messages.push({id,author:authorRef.name,authorRef,content:'独立消息',created:task.started+1,taskId:task.id,taskReferences:[task.taskReferences[0]]});localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
    command('reload');wait('window.__TEAM_APP__?.ready === true')
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,700)]:
        command('set','viewport',str(width),str(height))
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        root='[data-turn-id="'+task+'"] [data-message-content]'
        wait('document.querySelector('+json.dumps(root)+')?.querySelectorAll("[data-inline-kind=session]").length===3')
        tags=root+' [data-inline-kind=session]'
        assert evaluate('!document.querySelectorAll('+json.dumps(tags)+')[1].querySelector("button")'),'a recorded unavailable session has no action'
        separate='[data-turn-id="'+task+'"] [data-user-message] [data-testid=user-task-references]'
        standalone='[data-message-id=separate-reference-message] [data-testid=user-task-references]'
        wait('document.querySelectorAll('+json.dumps(separate+' [data-task-reference]')+').length===3 && !!document.querySelector('+json.dumps(standalone)+')')
        assert evaluate('!!document.querySelector("[data-message-id=teammate-reference-message] [data-testid=user-task-references]") && !document.querySelector("[data-message-id=bot-reference-message] [data-testid=user-task-references]")'),'all human messages may reference tasks; bot messages do not render user-only references'
        assert evaluate('document.querySelector('+json.dumps(separate+' [data-task-reference=unavailable]')+').tagName==="SPAN" && document.querySelector('+json.dumps(separate)+').textContent.includes("本地模拟任务引用")'),'separate references retain availability and mock disclosure'
        assert evaluate('!!(document.querySelector('+json.dumps(separate)+').compareDocumentPosition(document.querySelector('+json.dumps(root)+')) & Node.DOCUMENT_POSITION_FOLLOWING)'),'task references appear before the user message body'
        separate_stale=separate+' [data-task-reference=stale-session]';command('scrollintoview',separate_stale);command('focus',separate_stale);command('press','Enter')
        wait("document.querySelector('[data-testid=toast]')?.textContent.includes('来源任务不可用')")
        assert evaluate('location.hash.includes('+json.dumps(task)+')'),'a stale separate reference is rechecked before navigation'
        standalone_known=standalone+' [data-task-reference=example-login-project-17]';command('scrollintoview',standalone_known);command('focus',standalone_known);command('press','Enter')
        wait("location.hash.includes('example-login-project-17')")
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        wait('!!document.querySelector('+json.dumps(tags)+') && !!document.querySelector('+json.dumps(separate)+')')
        known=tags+'[data-inline-session="example-login-project-17"] button'
        stale=tags+'[data-inline-session="stale-session"] button'
        command('scrollintoview',known)
        if client=='desktop':
            unavailable=tags+'[data-inline-session="unavailable"] .th-inline-tag'
            command('hover',unavailable);wait("document.querySelector('[data-testid=reference-hover]')?.textContent.includes('已移除')")
            assert evaluate("!document.querySelector('[data-testid=reference-hover] [data-reference-hover-open]')"),'unavailable source hover does not pretend to be clickable'
            command('hover',known);wait("document.querySelector('[data-testid=reference-hover]')?.textContent.includes('本地任务摘要')")
        command('scrollintoview',stale);command('focus',stale);command('press','Enter')
        wait("document.querySelector('[data-testid=toast]')?.textContent.includes('来源任务不可用')")
        assert evaluate('location.hash.includes('+json.dumps(task)+')'),'an expired target cannot change the current conversation'
        command('scrollintoview',known);command('focus',known);command('press','Enter')
        wait("location.hash.includes('example-login-project-17')")
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        wait('!!document.querySelector('+json.dumps(tags)+')')
        no_overflow();check(client+' '+str(width)+': session tag summary, absent source, stale-source check, navigation and return')
