"""A long Markdown delivery remains a bounded, clickable conversation card."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker,open_composer_context


def verify_document_cover(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1416,827),('mobile',390,844),('mobile',320,740)]:
        command('set','viewport',str(width),str(height))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        example='[data-testid=assistant-example-demo-research]'
        if client=='desktop':command('click','details:has('+example+') > summary')
        else:command('click','.mobile-examples-toggle')
        command('scrollintoview',example);command('click',example)
        wait("!!document.querySelector('[data-primary-editor=true]')?.dataset.editorSource")
        command('focus','[data-primary-editor=true]');command('press','Enter')
        wait(f"{STORE}.tasks[0].manusScenario==='research' && {STORE}.tasks[0].status==='succeeded'")
        task=evaluate(f'{STORE}.tasks[0].id');card='[data-turn-id='+json.dumps(task)+'] [data-answer-block-id$=":block:0"]'
        wait('!!document.querySelector('+json.dumps(card+' [data-document-cover-open]')+')')
        assert evaluate('(()=>{const c=document.querySelector('+json.dumps(card)+'),b=c.querySelector(":scope > [aria-hidden=true]"),r=b.getBoundingClientRect();return b.inert&&Math.abs(r.width/r.height-16/9)<.02&&b.scrollHeight>b.clientHeight})()'),'long content is visually clipped to a bounded preview while its duplicate is inert'
        cover=card+' [data-document-cover-open]';command('scrollintoview',cover);command('click',cover)
        wait("document.querySelector('[data-testid=attachment-reader-body]')?.textContent.includes('先给结论')")
        command('press','Escape');wait("!document.querySelector('[data-testid=attachment-reader-body]')")
        wait('document.activeElement===document.querySelector('+json.dumps(cover)+')')
        command('reload');wait('!!document.querySelector('+json.dumps(cover)+')')
        menu=card+' [data-document-cover-menu]'+('' if client=='desktop' else ' [role=button]')
        def set_read_only(value):
            evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+"),event=task.contentStream?.items.find(item=>item.type==='answer');if(!event)throw Error('missing answer event');event.readOnly="+str(value).lower()+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
            command('reload');wait('!!document.querySelector('+json.dumps(cover)+')')
        set_read_only(True)
        if evaluate('!!document.querySelector('+json.dumps(menu)+')'):
            command('scrollintoview',menu);command('click',menu)
            wait("!!document.querySelector('[role=menu],.ms-sheet[role=dialog]')")
            assert evaluate("![...document.querySelectorAll('[role=menuitem],.ms-option')].some(item=>item.textContent.includes('引用到对话'))"),'read-only answers do not offer quotation'
            command('press','Escape')
        set_read_only(False)
        command('fill','[data-primary-editor=true]','保留文档引用草稿')
        def quote():
            command('scrollintoview',menu);command('click',menu)
            command('find','role','menuitem' if client=='desktop' else 'button','click','--name','引用到对话','--exact')
        quote();open_composer_context(command,evaluate)
        references=':is([data-testid=task-composer],.task-composer) [data-testid=context-references]'
        wait('document.querySelector('+json.dumps(references)+')?.textContent.includes("完整文件")')
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留文档引用草稿'"),'quoting keeps the existing draft'
        reference_id=evaluate('document.querySelector('+json.dumps(references+' [data-reference-id]')+').getAttribute("data-reference-id")')
        quote();open_composer_context(command,evaluate)
        assert evaluate('document.querySelectorAll('+json.dumps(references+' [data-reference-id]')+').length===1'),'quoting the same recorded file does not duplicate it'
        assert evaluate('document.querySelector('+json.dumps(references+' [data-reference-id]')+').getAttribute("data-reference-id")==='+json.dumps(reference_id)),'requote keeps the existing reference identity'
        command('reload');wait('document.querySelector('+json.dumps(references)+')?.textContent.includes("完整文件")')
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留文档引用草稿'"),'the file reference and draft survive refresh'
        command('click','[data-testid=composer-send]')
        wait(f'{STORE}.tasks[0].id!=='+json.dumps(task)+f" && {STORE}.tasks[0].status==='succeeded'")
        reference=evaluate(f'{STORE}.tasks[0].references[0]')
        assert reference['kind']=='file' and reference['wholeFile'] is True and reference['taskId']==task and reference['origin']=='reply' and 'range' not in reference,reference
        assert reference['summary']==reference['file']['name'][:120],'the reference does not pretend the excerpt is the full file'
        # The project and sharing records below are explicit local fixtures, not remote permissions.
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");let c=data.conversations.find(item=>item.id===task.id);if(!c){c={id:task.id,title:task.title,coordinatorId:task.botId};data.conversations.push(c)}c.projectId='document-cover-mock-project';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('!!document.querySelector('+json.dumps(menu)+')')
        command('scrollintoview',menu);command('click',menu);wait("!!document.querySelector('[role=menu],.ms-sheet[role=dialog]')")
        assert evaluate("(()=>{const b=[...document.querySelectorAll('[role=menuitem],.ms-option')].find(item=>item.textContent.includes('只有完整的本地演示文本'));return !!b&&(b.disabled||b.hasAttribute('disabled')||b.getAttribute('aria-disabled')==='true')})()"),'an excerpt cannot be saved as a complete project file'
        command('press','Escape')
        full='# 本地项目文档\n\n这是可保存和回看的完整模拟文本。'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+"),file=task.answerContents.blocks.find(block=>block.type==='attachment').attachment;file.excerpt="+json.dumps(full,ensure_ascii=False)+";file.size=new TextEncoder().encode(file.excerpt).length;file.reconstructedText=true;data.fileShares=[{taskId:task.id,attempt:task.attempt,fileId:file.id,origin:'reply',file:{...file},owner:true,teamAccount:true,maxScope:'public',scope:'task',status:'ready',simulated:true}];localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('!!document.querySelector('+json.dumps(menu)+')')
        def action(name):
            command('scrollintoview',menu);command('click',menu)
            command('find','role','menuitem' if client=='desktop' else 'button','click','--name',name,'--exact')
        action('保存到当前项目（本地模拟）')
        wait(STORE+'.projectFileCopies?.length===1')
        assert evaluate(STORE+'.projectFileCopies[0].file.excerpt==='+json.dumps(full,ensure_ascii=False)),'saving keeps the complete independent text copy'
        action('分享文件')
        wait("document.querySelector('[data-testid=file-share]')?.open && !!document.querySelector('[data-file-share-panel]')")
        assert evaluate("document.querySelector('[data-file-share-panel]').textContent.includes('本地模拟，未生成分享链接')"),'sharing uses the existing scoped local policy'
        command('click','[data-file-share-scope=team]');wait(STORE+'.fileShares[0].scope==="team"')
        command('press','Escape');wait("!document.querySelector('[data-testid=file-share]').open")
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        wait('document.activeElement===document.querySelector('+json.dumps(menu)+')')
        all_files='[data-turn-id='+json.dumps(task)+'] [data-testid=answer-all-files]'
        command('scrollintoview',all_files);command('click',all_files)
        wait("!!document.querySelector('[data-testid=project-file-list] button')")
        project_file='[data-testid=project-file-list] button';command('scrollintoview',project_file);command('click',project_file)
        wait("document.querySelector('[data-testid=attachment-reader-body]')?.textContent.includes('可保存和回看的完整模拟文本')")
        command('press','Escape');wait("!document.querySelector('[data-testid=attachment-reader-body]')")
        wait('document.activeElement===document.querySelector('+json.dumps(project_file)+')')
        command('press','Escape');wait("!document.querySelector('[data-testid=task-files-dialog]')")
        command('reload');wait('!!document.querySelector('+json.dumps(all_files)+')')
        command('scrollintoview',all_files);command('click',all_files);wait("!!document.querySelector('[data-testid=project-file-list]')")
        assert evaluate("document.querySelector('[data-testid=project-file-list]').textContent.includes('不会写入真实项目')"),'the copied file is visibly marked as a local simulation'
        command('press','Escape');wait("!document.querySelector('[data-testid=task-files-dialog]')")
        other='project-copy-view-'+task
        evaluate("(()=>{const data="+STORE+",source=data.tasks.find(item=>item.id==="+json.dumps(task)+"),id="+json.dumps(other)+";data.tasks.unshift({id,title:'同项目无附件会话',prompt:'本地普通问题',botId:source.botId,machineId:source.machineId,status:'succeeded',started:Date.now(),step:1,attempt:1,failFirst:false,chatOnly:true,answer:'普通本地回答',answerDeliveryKind:'result'});data.conversations.push({id,title:'同项目无附件会话',coordinatorId:source.botId,projectId:'document-cover-mock-project'});localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        if client=='desktop':desktop('task/'+other)
        else:mobile('task','?id='+other)
        wait('!!document.querySelector('+json.dumps('[data-turn-id="'+other+'"]')+')')
        assert evaluate("!document.querySelector('[data-testid=answer-all-files]')"),'the second conversation has no task-file shortcut'
        click('任务操作');command('find','role','menuitem' if client=='desktop' else 'button','click','--name','项目文件（本地模拟）','--exact')
        wait("!!document.querySelector('[data-testid=project-file-list] button')")
        assert evaluate("document.querySelector('[data-testid=project-file-list]').textContent.includes('浏览器本地存储')"),'another conversation can access the same project copy'
        command('press','Escape');wait("!document.querySelector('[data-testid=task-files-dialog]')")
        wait("document.activeElement?.getAttribute('aria-label')==='任务操作'")
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        wait('!!document.querySelector('+json.dumps(all_files)+')')
        evaluate("(()=>{const data="+STORE+";data.conversations.find(item=>item.id==="+json.dumps(task)+").projectId='other-mock-project';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('!!document.querySelector('+json.dumps(all_files)+')');command('scrollintoview',all_files);command('click',all_files)
        wait("!!document.querySelector('[data-testid=task-files-dialog]')")
        assert evaluate("!document.querySelector('[data-testid=project-file-list]')"),'another project cannot see the saved local copy'
        command('press','Escape');wait("!document.querySelector('[data-testid=task-files-dialog]')")
        no_overflow();check(client+' '+str(width)+' bounded cover, quote, project-copy guard and isolation, scoped sharing, focus and refresh')
