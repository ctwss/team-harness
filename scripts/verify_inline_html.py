"""A single recorded HTML attachment has an isolated inline card and reader."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from verify_helpers import STORE,reset_desktop,role_clicker,open_composer_context


def verify_inline_html(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        content='<!doctype html><html><body><h1>本地网页示例</h1></body></html>'
        command('fill','[data-primary-editor=true]','阅读本地网页')
        evaluate("(()=>{const files=new DataTransfer();files.items.add(new File(["+json.dumps(content,ensure_ascii=False)+"],'页面.html',{type:'text/html'}));document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:files}));return true})()")
        wait("!!document.querySelector('[aria-label=\"移除附件 页面.html\"]')");command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task=evaluate(f'{STORE}.tasks[0].id')
        card='[data-turn-id='+json.dumps(task)+'] [data-testid=message-attachments] [data-testid=inline-html-card]'
        wait('!!document.querySelector('+json.dumps(card+' iframe')+')')
        assert evaluate('(()=>{const f=document.querySelector('+json.dumps(card+' iframe')+');return f.hasAttribute("sandbox")&&f.getAttribute("sandbox")===""&&f.srcdoc.includes("Content-Security-Policy")&&f.srcdoc.includes("本地网页示例")})()'),'the card isolates actual local HTML with CSP'
        assert evaluate('document.querySelectorAll('+json.dumps(card)+').length===1 && !document.querySelector('+json.dumps('[data-turn-id='+json.dumps(task)+'] [data-message-file-preview][title="页面.html"]')+')'),'one HTML file appears once as a preview card'
        opening=card+' .th-inline-html-open';command('scrollintoview',opening);command('focus',opening);command('press','Enter')
        wait("!!document.querySelector('[data-testid=workspace-attachment] [data-testid=html-preview]')")
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        wait('document.activeElement===document.querySelector('+json.dumps(opening)+')')
        click('网页文件操作')
        option='[role=menuitem]:last-child' if client=='desktop' else '.ms-sheet [role=button].ms-option:last-child'
        with TemporaryDirectory(prefix='team-harness-html-card-') as directory:
            destination=Path(directory)/'local.html';command('download',option,str(destination));assert destination.read_text()==content,'menu downloads the actual local file'
        command('reload');wait('!!document.querySelector('+json.dumps(card)+')')
        assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("仅显示保存的摘录")'),'a refresh marks the stored excerpt as incomplete'
        command('scrollintoview',card);click('网页文件操作')
        menu='[role=menu]' if client=='desktop' else '.ms-sheet'
        wait('!!document.querySelector('+json.dumps(menu)+')')
        assert evaluate('!document.querySelector('+json.dumps(menu)+').textContent.includes("下载")'),'the missing original is not downloadable after reload'
        command('press','Escape');wait('!document.querySelector('+json.dumps(menu)+')')
        reply='<!doctype html><p>本地完整页面</p>'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.answer.contents={schema:1,blocks:[{id:'html-answer',type:'attachment',attachment:{id:'html-reply',name:'页面回复.html',type:'text/html',size:new TextEncoder().encode("+json.dumps(reply,ensure_ascii=False)+").length,excerpt:"+json.dumps(reply,ensure_ascii=False)+",reconstructedText:true}}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
        command('reload')
        result='[data-answer-block-id=html-answer] [data-testid=inline-html-card]'
        wait('!!document.querySelector('+json.dumps(result+' iframe')+')')
        assert evaluate('document.querySelector('+json.dumps(result+' iframe')+').srcdoc.includes("本地完整页面")'),'the answer renders its own complete saved content'
        command('scrollintoview',result+' .th-inline-html-open');command('click',result+' .th-inline-html-open')
        wait("document.querySelector('[data-testid=workspace-attachment] [data-testid=html-preview] iframe')?.srcdoc.includes('本地完整页面')")
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        command('click',result+' [aria-label="网页文件操作"]')
        with TemporaryDirectory(prefix='team-harness-html-card-') as directory:
            destination=Path(directory)/'reconstructed.html';command('download',option,str(destination));assert destination.read_text()==reply,'menu exports only the complete recorded text'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");delete task.answer.contents.blocks.find(block=>block.id==='html-answer').attachment.reconstructedText;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('!!document.querySelector('+json.dumps(result+' [aria-label="网页文件操作"]')+')')
        command('scrollintoview',result+' [aria-label="网页文件操作"]');command('click',result+' [aria-label="网页文件操作"]')
        menu_panel='[role=menu]' if client=='desktop' else '.ms-sheet'
        wait('!!document.querySelector('+json.dumps(menu_panel)+')')
        assert evaluate('!document.querySelector('+json.dumps(menu_panel)+').textContent.includes("发布为网站")'),'an incomplete excerpt is not offered as a publishable HTML file'
        command('press','Escape');wait('!document.querySelector('+json.dumps(menu_panel)+')')
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+"),file=task.answer.contents.blocks.find(block=>block.id==='html-answer').attachment;file.reconstructedText=true;let c=data.conversations.find(item=>item.id===task.id);if(!c){c={id:task.id,title:task.title,coordinatorId:task.botId};data.conversations.push(c)}c.projectId='html-mock-project';data.fileShares=[{taskId:task.id,attempt:task.attempt,fileId:file.id,origin:'reply',file:{...file},owner:true,teamAccount:true,maxScope:'public',scope:'task',status:'ready',simulated:true}];localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('!!document.querySelector('+json.dumps(result+' [aria-label="网页文件操作"]')+')')
        menu=result+' [aria-label="网页文件操作"]'
        def action(label):
            command('scrollintoview',menu);command('click',menu)
            command('find','role','menuitem' if client=='desktop' else 'button','click','--name',label,'--exact')
        command('fill','[data-primary-editor=true]','保留 HTML 草稿')
        count=evaluate(STORE+'.tasks.length')
        action('引用到对话');open_composer_context(command,evaluate)
        wait("document.querySelector(':is([data-testid=task-composer],.task-composer) [data-testid=context-references]')?.textContent.includes('完整文件')")
        reference_id=evaluate("document.querySelector(':is([data-testid=task-composer],.task-composer) [data-testid=context-references] [data-reference-id]').getAttribute('data-reference-id')")
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留 HTML 草稿'"),'quoting an HTML result preserves the draft'
        action('发布为网站')
        wait("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留 HTML 草稿\\n\\n将此资源发布为网站。'")
        assert evaluate(STORE+'.tasks.length')==count,'the publish action only prepares a follow-up and does not publish or submit'
        open_composer_context(command,evaluate)
        assert evaluate("document.querySelectorAll(':is([data-testid=task-composer],.task-composer) [data-testid=context-references] [data-reference-id]').length===1"),'publishing reuses the same fixed file reference'
        assert evaluate("document.querySelector(':is([data-testid=task-composer],.task-composer) [data-testid=context-references] [data-reference-id]').getAttribute('data-reference-id')==="+json.dumps(reference_id)),'publishing retains the original reference identity'
        action('保存到当前项目（本地模拟）');wait(STORE+'.projectFileCopies?.length===1')
        assert evaluate(STORE+'.projectFileCopies[0].file.excerpt==='+json.dumps(reply,ensure_ascii=False))
        action('分享文件');wait("document.querySelector('[data-testid=file-share]')?.open")
        assert evaluate("document.querySelector('[data-file-share-panel]').textContent.includes('本地模拟，未生成分享链接')")
        command('click','[data-file-share-scope=team]');wait(STORE+'.fileShares[0].scope==="team"')
        command('press','Escape');wait("!document.querySelector('[data-testid=file-share]').open")
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        wait('document.activeElement===document.querySelector('+json.dumps(menu)+')')
        no_overflow();check(client+' HTML sandbox, scoped reader, download, quote, publish draft, project copy, local sharing and focus')
