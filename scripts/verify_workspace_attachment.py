"""Open attempt-scoped file events in the workspace and preserve exact reader identity."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_workspace_attachment(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地工作区文件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        long_text=('乙文件正文\n\n'+'阅读边界与验证记录。\n\n'*200)[:3900]
        files=[{'id':'alpha','name':'甲.txt','size':3,'type':'text/plain','excerpt':'甲文件正文'},{'id':'beta','name':'乙.txt','size':len(long_text.encode()),'type':'text/plain','excerpt':long_text}]
        events=[{'id':'file-a','type':'resource','file':files[0]},{'id':'file-b','type':'resource','file':files[1]},{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';files_container=turn+' [data-testid=content-resource]';wait('document.querySelectorAll('+json.dumps(files_container)+').length===2')
        command('find','role','button','click','--name','甲.txt','--exact')
        reader='[data-testid=workspace-attachment]';wait('document.querySelector('+json.dumps(reader)+')?.textContent.includes("甲文件正文")')
        assert evaluate('!!document.querySelector("[data-testid=resource-tabs] [role=tab][aria-selected=true]") && !document.querySelector(".reader-mask")'),'file opens as a workspace resource'
        if client=='desktop':
            wait("document.querySelector('aside[data-open=true]').getAnimations().every(a=>a.playState!=='running')")
            width=evaluate("document.querySelector('aside[data-open=true]').getBoundingClientRect().width")
            top=evaluate("document.querySelector('[data-reader-expand]').getBoundingClientRect().top")
            command('click','[data-reader-expand]')
            wait("document.querySelector('[data-reader-expanded=true][data-preview-only=true]') && document.querySelector('main').inert && document.querySelector('[data-reader-expand]')?.getAttribute('aria-label')==='恢复分栏'")
            assert abs(evaluate("document.querySelector('[data-reader-expand]').getBoundingClientRect().top")-top)<1,'the control does not jump while the reader expands'
            assert evaluate('document.querySelector('+json.dumps(reader)+').textContent.includes("甲文件正文")'),'expanding retains the selected file'
            command('click','[data-reader-expand]');wait("!document.querySelector('[data-reader-expanded=true]') && !document.querySelector('main').inert")
            command('click','[data-reader-expand]');wait("!!document.querySelector('[data-reader-expanded=true]')")
            command('press','Escape')
            wait("!document.querySelector('[data-reader-expanded=true]') && !document.querySelector('main').inert && !!document.querySelector('[data-testid=workspace-attachment]')")
            wait("Math.abs(document.querySelector('aside[data-open=true]').getBoundingClientRect().width-"+str(width)+")<1")
            command('focus','[data-reader-expand]');command('press','Enter');wait("!!document.querySelector('[data-reader-expanded=true]')")
            assert evaluate("document.activeElement===document.querySelector('[data-reader-expand]')"),'keyboard expansion retains focus'
            command('press','Space');wait("!document.querySelector('[data-reader-expanded=true]') && !document.querySelector('main').inert")
            assert evaluate("document.activeElement===document.querySelector('[data-reader-expand]')"),'keyboard restoration retains focus'
        command('press','Escape');wait('!document.querySelector('+json.dumps(reader)+')')
        assert evaluate('document.activeElement?.textContent.trim()==="甲.txt"'),'closing the workspace returns focus to the source'
        # Select by actual text because content wrappers can contain other turn nodes.
        command('find','role','button','click','--name','乙.txt','--exact')
        wait('document.querySelector('+json.dumps(reader)+')?.textContent.includes("乙文件正文")')
        assert evaluate('!document.querySelector('+json.dumps(reader)+').textContent.includes("甲文件正文")'),'the second resource does not reuse the first file'
        command('press','Escape');wait('!document.querySelector('+json.dumps(reader)+')')
        click('关联内容')
        if client=='desktop':command('click','[data-related-option="context:files"]')
        else:click('文件')
        library='[data-testid=conversation-file-library]';reply=library+' [data-reply-file=alpha]';wait('!!document.querySelector('+json.dumps(reply)+')')
        command('scrollintoview',reply);command('click',reply);wait('document.querySelector('+json.dumps(reader)+')?.textContent.includes("甲文件正文")')
        command('click','[data-resource-tab="panel:files"]');wait('!!document.querySelector('+json.dumps(library)+')')
        second=library+' [data-reply-file=beta]';command('click',second);wait('document.querySelector('+json.dumps(reader)+')?.textContent.includes("乙文件正文")')
        assert evaluate("(()=>{let node=document.querySelector('[data-testid=attachment-reader-body]');while(node){const style=getComputedStyle(node);if(node.scrollHeight>node.clientHeight&&['auto','scroll'].includes(style.overflowY)){node.scrollTop=node.scrollHeight;return node.scrollTop>0}node=node.parentElement}return false})()"),'long files scroll inside their workspace'
        assert evaluate("(()=>{const node=document.querySelector('aside[data-open=true] header [aria-label=关闭],.mobile-preview .preview-head [aria-label=关闭]'),box=node.getBoundingClientRect();return box.top>=0&&box.bottom<=innerHeight})()"),'the workspace close control remains visible while reading'
        command('click','[data-resource-tab="panel:files"]');wait('!!document.querySelector('+json.dumps(library)+')')
        command('click',reply);wait('document.querySelector('+json.dumps(reader)+')?.textContent.includes("甲文件正文")')
        command('click','[data-testid=resource-tabs] [data-active] .th-resource-tab-close');wait('!!document.querySelector('+json.dumps(library)+')')
        assert evaluate('!!document.querySelector('+json.dumps(reply)+') && !document.querySelector('+json.dumps(reader)+')'),'closing the file tab returns to the file list'
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')");no_overflow()
        check(client+' attempt-scoped workspace file opening, file-list return and focus recovery')
