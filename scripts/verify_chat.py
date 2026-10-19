"""Conversation contracts through both compiled clients; fixture writes use isolated storage."""
from verify_helpers import STORE, reset_desktop, role_clicker
import json
from pathlib import Path

def verify_chat(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check):
    click = role_clicker(command)
    store=STORE
    def composer_input():
        field='textarea'
        command('fill',field,'中文输入确认')
        count=evaluate(f"{store}.tasks.length")
        # Some WebKit IMEs dispatch Enter with isComposing=false while the
        # composition is active; others only retain legacy keyCode 229.
        evaluate("(()=>{const input=document.querySelector('textarea');input.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));input.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'中文输入确认'}));input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',keyCode:229,bubbles:true,cancelable:true}));input.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'中文输入确认'}))})()")
        assert evaluate(f"{store}.tasks.length")==count
        assert evaluate("document.querySelector('textarea').value==='中文输入确认'")
        command('focus',field);command('press','Control+A');command('press','Backspace');command('press','/')
        wait("!!document.querySelector('[role=menu],.ms-sheet[role=dialog]')")
        command('press','Escape')
        wait("!document.querySelector('[role=menu],.ms-sheet[role=dialog]')")
        command('focus',field);command('press','/')
        wait("!!document.querySelector('[role=menu],.ms-sheet[role=dialog]')")
        assert evaluate("Array.from(document.querySelectorAll('[role=menuitem],.ms-option')).map(e=>e.textContent.trim()).join('|')==='添加本地文件|本轮设置'")
        command('press','Escape')
        click('设计')
        wait("document.querySelector('textarea').value.includes('界面与交互方案')")
        wait("document.activeElement===document.querySelector('textarea')")
        command('fill',field,'')
        evaluate("(()=>{const files=new DataTransfer();for(let i=0;i<5;i++)files.items.add(new File(['上下文'],'reference-'+i+'-conversation-context.txt',{type:'text/plain'}));document.querySelector('textarea').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:files}))})()")
        wait("document.querySelectorAll('[aria-label^=\"移除附件 reference-\"]').length===5")
        assert evaluate("(()=>{const rail=document.querySelector('[data-testid=task-composer] [data-chat-attachments],.task-composer .attachments');return rail.scrollWidth>rail.clientWidth&&rail.getBoundingClientRect().height<72})()")
        no_overflow()
        for index in range(5):
            click('移除附件 reference-'+str(index)+'-conversation-context.txt')
    fixture=str(Path(__file__).resolve().parents[1]/'tests/fixtures/chat-brief.txt')
    for client in ['desktop','mobile']:
        command('set','viewport','1440' if client=='desktop' else '390','900' if client=='desktop' else '844')
        reset_desktop(desktop, click, wait)
        if client=='mobile': mobile()
        composer_input()
        check(client+' composer: IME, attachment/settings add menu, start suggestions and contained attachment rail')
        command('upload','input[type=file]',fixture)
        command('fill','textarea','生成需求文档，需要审核')
        click('发送 ↑')
        wait(f"{store}.tasks[0].status==='running'")
        first=evaluate(f"{store}.tasks[0].id")
        assert evaluate("document.querySelectorAll('textarea').length===1")
        assert evaluate("!document.querySelector('aside[data-open=true],.mobile-preview')")
        command('fill','textarea','保留的草稿')
        click('停止');wait(f"{store}.tasks[0].status==='cancelled'")
        assert evaluate("document.querySelector('textarea').value==='保留的草稿'")
        command('reload');wait("!!document.querySelector('[data-testid=chat-transcript]')")
        click('重试');wait(f"{store}.tasks[0].status==='succeeded'")
        wait("!!document.querySelector('[data-testid=task-result]')")
        assert evaluate("!document.querySelector('aside[data-open=true],.mobile-preview')")
        assert evaluate("document.querySelectorAll('textarea').length===1")
        turn='[data-turn-id="'+first+'"]'
        composer=':is([data-testid=task-composer-editor],.task-composer) textarea'
        wait("!!document.querySelector('"+turn+" [data-testid=turn-activity]') && !!document.querySelector('"+turn+" [data-testid=turn-completion]')")
        assert evaluate("document.querySelector('"+turn+" [data-testid=turn-completion]').textContent.includes('已完成')")
        assert evaluate("document.querySelector('"+turn+" [data-testid=turn-completion]').getAttribute('role')==='status'")
        assert evaluate("(()=>{const node=document.querySelector('"+turn+" [data-testid=turn-completion]');if(!node||!node.getClientRects().length)return false;for(let current=node;current;current=current.parentElement)if(getComputedStyle(current).opacity==='0')return false;return true})()"),'completion must be visible without hover'
        assert evaluate("document.querySelectorAll('"+turn+" [data-testid=turn-followups] :is(button,[role=button])').length===3")
        assert evaluate("document.querySelector('"+turn+" [data-testid=turn-followups]').getAttribute('role')==='group'")
        suggestion=evaluate("document.querySelector('"+turn+" [data-testid=turn-followups] :is(button,[role=button])').getAttribute('data-followup-prompt')")
        command('fill',composer,'保留的草稿')
        command('click',turn+' [data-testid=turn-followups] :is(button,[role=button])')
        wait("document.activeElement===document.querySelector('"+composer+"')")
        assert evaluate("(()=>{const value=document.querySelector('"+composer+"').value;return value.startsWith('保留的草稿\\n\\n')&&value.includes("+repr(suggestion)+")})()"),'follow-up must append to the current draft'
        command('fill',composer,'')
        command('click','[data-testid=task-result]') if client=='mobile' else click('打开预览')
        wait("!!document.querySelector('aside[data-open=true],.mobile-preview')")
        assert evaluate("document.querySelectorAll('aside[data-open=true] [role=tablist],.mobile-preview [role=tablist]').length===0")
        assert evaluate("document.querySelector('aside[data-open=true],.mobile-preview').textContent.includes('生成需求文档')")
        command('click','aside header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        command('fill','textarea','解释一下刚才的文档？');command('press','Enter')
        wait(f"{store}.tasks[0].status==='succeeded'")
        second=evaluate(f"{store}.tasks[0].id")
        assert evaluate(f"!{store}.tasks[0].artifactId && {store}.tasks[0].parentTaskId==='{first}'")
        assert evaluate("document.querySelectorAll('[data-turn-id]').length===2 && document.querySelectorAll('[data-testid=task-result]').length===1")
        assert evaluate("!document.querySelector('aside[data-open=true],.mobile-preview')")
        command('fill','textarea','会话草稿')
        if client=='desktop':
            command('click','[data-turn-id="'+second+'"] [aria-label=用于继续对话]')
            continued=evaluate("document.querySelector('textarea').value")
            assert continued.startswith('会话草稿\n\n') and continued.endswith('解释一下刚才的文档？')
            desktop();command('fill','textarea','首页草稿');desktop('task/'+second)
            assert evaluate("document.querySelector('textarea').value")==continued
            command('click','main [aria-label=关联内容]')
            command('find','role','menuitem','click','--name','运行详情','--exact')
            wait("document.querySelector('aside[data-open=true]')?.textContent.includes('未调用真实模型') && !document.querySelector('[role=dialog]')")
            command('press','Escape')
        else:
            command('click','[aria-label=关联内容]')
            command('find','role','button','click','--name','运行详情','--exact')
            wait("document.querySelector('.mobile-preview')?.textContent.includes('未调用真实模型')")
            assert evaluate("(()=>{const head=document.querySelector('.mobile-preview .preview-head');return getComputedStyle(head).display==='flex'&&Math.abs(head.getBoundingClientRect().height-56)<=1})()"), 'mobile context header lost component styles'
            command('click','.mobile-preview [aria-label=关闭]')
            assert evaluate("document.querySelector('textarea').value==='会话草稿'")
        no_overflow();screenshot('chat-ui/'+client+'-conversation-light.png')
        check(client+' chat: work summary, completion/followups, single composer, stop/retry/reload, click-only preview, document rendering, discussion ancestry, draft and context')
    command('set','viewport','1440','900');desktop()
    for prompt in ['测试','111','现在几点？']:
        command('fill','textarea',prompt);command('press','Enter');wait(f"{store}.tasks[0].status==='succeeded'")
        assert evaluate(f"!{store}.tasks[0].artifactId && !{store}.conversationWork.some(w=>w.rootTaskId==={store}.tasks[0].id)")
        desktop()
    check('Trivial input and simple questions create no goal, artifact or pending review')
    reset_desktop(desktop, click, wait)
    # Seed only this isolated browser's saved answer; exercise the actual renderers.
    rich=(Path(fixture).parent/'chat-markdown.txt').read_text()
    def replace_answer(source):
        evaluate("(()=>{const state="+store+";state.tasks.find(task=>task.id==='task-demo').answer="+json.dumps(source)+";state.revision++;localStorage.setItem('team-harness.demo.v1',JSON.stringify(state));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1'}))})()")
    for client in ['desktop','mobile']:
        if client=='desktop':
            command('set','viewport','1440','900');desktop('task/task-demo')
        else:
            command('set','viewport','390','844');mobile('task','?id=task-demo')
        replace_answer(rich)
        wait("document.querySelector('[data-testid=ai-answer] h2')?.textContent==='排版验证'")
        assert evaluate("!!document.querySelector('[data-testid=ai-answer] strong') && !!document.querySelector('[data-testid=ai-answer] ol li ul li') && !!document.querySelector('[data-testid=ai-answer] blockquote') && document.querySelectorAll('[data-testid=ai-answer] table tr').length===2")
        assert evaluate("!window.__markdownExecuted && !document.querySelector('[data-testid=ai-answer] script') && !document.querySelector('[data-testid=ai-answer] a[href^=javascript]')")
        assert evaluate("Array.from(document.querySelectorAll('[data-testid=ai-answer] a')).some(link=>link.href==='https://example.com/')")
        evaluate("(()=>{window.__markdownHeading=document.querySelector('[data-testid=ai-answer] h2');return true})()")
        replace_answer(rich+'\n\n追加的完整段落。')
        wait("document.querySelector('[data-testid=ai-answer]').textContent.includes('追加的完整段落')")
        assert evaluate("window.__markdownHeading===document.querySelector('[data-testid=ai-answer] h2')")
        copy="[data-testid=ai-answer] button[aria-label=复制代码]"
        command('scrollintoview',copy)
        command('click',copy)
        wait("!!document.querySelector('[data-testid=ai-answer] button[aria-label=已复制]')")
        if client=='desktop':
            command('click','[data-testid=ai-answer] [aria-label=自动换行]')
            wait("document.querySelector('[data-testid=ai-answer] [aria-label=自动换行]').getAttribute('aria-pressed')==='false'")
        assert evaluate("Array.from(document.querySelectorAll('[data-testid=ai-answer] pre')).some(node=>node.scrollWidth>node.clientWidth)")
        no_overflow();screenshot('chat-ui/'+client+'-markdown.png')
    check('Desktop and mobile Markdown: semantic GFM, safe links and inert HTML, stable blocks, code copy and contained overflow')
