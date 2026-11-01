"""Rich send, measured disclosure and scoped Markdown resources on both Web clients."""
import json
from verify_helpers import STORE, role_clicker, reset_desktop


def verify_media_readers(command,evaluate,wait,desktop,mobile,check,client):
    if client=='desktop':desktop()
    else:mobile()
    field='[data-primary-editor=true]'
    command('fill',field,'音视频材料说明？')
    evaluate("""(()=>{window.__mediaUrls={created:[],revoked:[]};const create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL);URL.createObjectURL=value=>{const url=create(value);window.__mediaUrls.created.push(url);return url};URL.revokeObjectURL=value=>{window.__mediaUrls.revoked.push(value);revoke(value)};
      const bytes=new ArrayBuffer(16044),view=new DataView(bytes),write=(at,text)=>[...text].forEach((c,i)=>view.setUint8(at+i,c.charCodeAt(0)));
      write(0,'RIFF');view.setUint32(4,16036,true);write(8,'WAVE');write(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,8000,true);view.setUint32(28,8000,true);view.setUint16(32,1,true);view.setUint16(34,8,true);write(36,'data');view.setUint32(40,16000,true);new Uint8Array(bytes,44).fill(128);
      const canvas=document.createElement('canvas');canvas.width=16;canvas.height=16;const ctx=canvas.getContext('2d');ctx.fillStyle='#008080';ctx.fillRect(0,0,16,16);const stream=canvas.captureStream(15),parts=[];const recorder=new MediaRecorder(stream,{mimeType:'video/webm'});window.addEventListener('message',event=>{if(event.data==='html-script-ran')window.__unsafeFileExecuted=true});
      recorder.ondataavailable=event=>{if(event.data.size)parts.push(event.data)};recorder.onstop=()=>{const data=new DataTransfer();data.items.add(new File([bytes],'本地音频.wav',{type:'audio/wav'}));data.items.add(new File(parts,'本地视频.webm',{type:'video/webm'}));data.items.add(new File(['invalid'],'损坏音频.wav',{type:'audio/wav'}));data.items.add(new File(["print('hello')\\nprint('world')\\n"],'本地脚本.py',{type:'text/x-python'}));data.items.add(new File(['<h1>本地页面</h1><script>parent.postMessage("html-script-ran","*")</script><!--'+('x'.repeat(4200))+'--><p>本地页面结尾</p>'],'本地页面.html',{type:'text/html'}));document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}));stream.getTracks().forEach(track=>track.stop());window.__mediaFixtureReady=true};recorder.start();setTimeout(()=>{ctx.fillStyle='#003030';ctx.fillRect(0,0,16,16);recorder.stop()},300);return true})()""")
    wait("window.__mediaFixtureReady && !!document.querySelector('[aria-label=\"移除附件 本地音频.wav\"]') && !!document.querySelector('[aria-label=\"移除附件 本地视频.webm\"]') && !!document.querySelector('[aria-label=\"移除附件 本地页面.html\"]')")
    command('click','[data-testid=composer-send]')
    wait(f"{STORE}.tasks[0].status==='succeeded'")
    task=evaluate(f'{STORE}.tasks[0].id')
    root='[data-turn-id="'+task+'"] [data-testid=ai-answer] [data-markdown-resource=attachment]'
    for name,kind in [('本地音频.wav','audio'),('本地视频.webm','video')]:
        link=root+'[aria-label="打开预览 '+name+'"]'
        wait('!!document.querySelector('+json.dumps(link,ensure_ascii=False)+')')
        evaluate('window.__mediaPreviewBaseline=[...window.__mediaUrls.created];true')
        command('focus',link);command('press','Enter')
        wait("document.querySelector('[data-testid=media-player]')?.readyState>=1")
        assert evaluate("document.querySelector('[data-testid=media-preview]').dataset.kind==="+json.dumps(kind)), 'file type must select its own media reader'
        assert evaluate("!!document.querySelector('[data-testid=media-toggle]') && !!document.querySelector('[data-testid=media-volume]')"), 'playback controls must remain available'
        if kind=='video':assert evaluate("document.querySelector('[data-testid=media-player]').videoWidth===16"), 'the recorded local video must actually decode'
        evaluate("window.__mediaPlayed=false;document.querySelector('[data-testid=media-player]').addEventListener('play',()=>window.__mediaPlayed=true,{once:true});true")
        command('click','[data-testid=media-toggle]');wait('window.__mediaPlayed===true')
        if kind=='audio':
            wait("document.querySelector('[data-testid=media-toggle]')?.getAttribute('aria-label')==='暂停'")
            command('click','[data-testid=media-toggle]');wait("document.querySelector('[data-testid=media-player]').paused")
            command('focus','[data-testid=media-seek]');command('press','Home');command('press','ArrowRight')
            wait("document.querySelector('[data-testid=media-player]').currentTime>=0.09")
        command('focus','[data-testid=media-volume]');command('press','Home')
        wait("document.querySelector('[data-testid=media-player]').volume===0")
        if kind=='video':
            command('click','[data-testid=media-preview] [aria-label=全屏]')
            wait("document.fullscreenElement===document.querySelector('[data-testid=media-preview]') && !!document.querySelector('[aria-label=退出全屏]')")
            command('click','[data-testid=media-preview] [aria-label=退出全屏]')
            wait("!document.fullscreenElement && !!document.querySelector('[data-testid=media-preview]')")
        command('focus','[data-testid=media-toggle]')
        command('press','Escape');wait("!document.querySelector('[data-testid=media-preview]')")
        wait("window.__mediaUrls.created.filter(url=>!window.__mediaPreviewBaseline.includes(url)).every(url=>window.__mediaUrls.revoked.includes(url))")
        assert evaluate("window.__mediaUrls.created.filter(url=>!window.__mediaUrls.revoked.includes(url)).every(url=>[...document.querySelectorAll('[data-testid=message-attachments] img,[data-testid=message-attachments] video')].some(media=>(media.currentSrc||media.getAttribute('src'))===url&&!!media.getClientRects().length))"), 'only a visible thumbnail may retain its own URL'
        assert evaluate('document.activeElement===document.querySelector('+json.dumps(link,ensure_ascii=False)+')'), 'closing the reader returns focus to its file'
    broken=root+'[aria-label="打开预览 损坏音频.wav"]'
    evaluate('window.__mediaPreviewBaseline=[...window.__mediaUrls.created];true')
    command('focus',broken);command('press','Enter')
    wait("document.querySelector('[data-testid=media-preview] [role=alert]')?.textContent.includes('无法播放')")
    command('press','Escape');wait("!document.querySelector('[data-testid=media-preview]')")
    wait("window.__mediaUrls.created.filter(url=>!window.__mediaPreviewBaseline.includes(url)).every(url=>window.__mediaUrls.revoked.includes(url))")
    assert evaluate("window.__mediaUrls.created.filter(url=>!window.__mediaUrls.revoked.includes(url)).every(url=>[...document.querySelectorAll('[data-testid=message-attachments] img,[data-testid=message-attachments] video')].some(media=>(media.currentSrc||media.getAttribute('src'))===url&&!!media.getClientRects().length))"), 'a failed reader cannot leave an unrelated URL alive'
    link=root+'[aria-label="打开预览 本地脚本.py"]'
    command('focus',link);command('press','Enter')
    wait("document.querySelector('[data-testid=attachment-code] [data-testid=code-preview]')?.textContent.length>0")
    assert evaluate("document.querySelector('[data-testid=attachment-code] [data-testid=code-preview] code')!==null"), 'code files use the line-numbered reader'
    command('press','Escape');wait("!document.querySelector('[data-testid=attachment-code]')")
    link='[data-turn-id="'+task+'"] [data-testid=ai-answer] [data-testid=inline-html-card] .th-inline-html-open[aria-label="附件详情 本地页面.html"]'
    wait('!!document.querySelector('+json.dumps(link,ensure_ascii=False)+')')
    assert evaluate("document.querySelector('[data-testid=inline-html-card] iframe')?.getAttribute('sandbox')===''"), 'the inline HTML card must also keep the preview sandboxed'
    command('focus',link);command('press','Enter')
    wait("document.querySelector('[data-html-frame]')?.srcdoc.includes('本地页面结尾')")
    assert evaluate("document.querySelector('[data-html-frame]').getAttribute('sandbox')==='' && document.querySelector('[data-html-frame]').srcdoc.includes(\"default-src 'none'\")"), 'HTML preview is sandboxed and cannot request remote resources'
    command('wait','300');assert evaluate("!window.__unsafeFileExecuted"), 'HTML scripts cannot execute in the sandbox'
    command('click','[data-html-source]');wait("document.querySelector('[data-testid=html-preview] [data-testid=code-preview]')?.textContent.includes('本地页面结尾')")
    command('press','Escape');wait("!document.querySelector('[data-testid=html-preview]')")
    if client=='desktop':desktop()
    else:
        command('click','.menu-button');wait("!!document.querySelector('.mask.is-modal')")
        role_clicker(command)('新任务');wait("location.hash.startsWith('#/pages/index/index')")
    wait("window.__mediaUrls.created.every(url=>window.__mediaUrls.revoked.includes(url))")
    if client=='desktop':desktop('task/'+task);command('reload');wait("window.__TEAM_APP__?.ready===true")
    else:mobile('task','?id='+task)
    for name in ('本地音频.wav','本地视频.webm','损坏音频.wav'):
        link=root+'[aria-label="打开预览 '+name+'"]'
        wait('!!document.querySelector('+json.dumps(link,ensure_ascii=False)+')')
        command('focus',link);command('press','Enter')
        wait("document.querySelector('[data-testid=media-preview]')?.textContent.includes('原文件未保留')")
        assert evaluate("!document.querySelector('[data-testid=media-player]')"), 'a reload must not pretend the original media was persisted'
        command('press','Escape');wait("!document.querySelector('[data-testid=media-preview]')")
    code=root+'[aria-label="打开预览 本地脚本.py"]'
    command('focus',code);command('press','Enter')
    wait("document.querySelector('[data-testid=attachment-code]')?.textContent.includes('hello')")
    command('press','Escape');wait("!document.querySelector('[data-testid=attachment-code]')")
    html='[data-turn-id="'+task+'"] [data-testid=ai-answer] [data-testid=inline-html-card] .th-inline-html-open[aria-label="附件详情 本地页面.html"]'
    wait('!!document.querySelector('+json.dumps(html,ensure_ascii=False)+')')
    command('focus',html);command('press','Enter');wait("document.querySelector('[data-testid=html-preview]')?.textContent.includes('仅显示保存的摘录')")
    assert evaluate("!document.querySelector('[data-html-frame]').srcdoc.includes('本地页面结尾')"), 'reload must not claim the original HTML is still available'
    command('press','Escape');wait("!document.querySelector('[data-testid=html-preview]')")
    check(client+' local audio/video playback and failure, code source reading, URL release and reload fallback')


def verify_message_content(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    click=role_clicker(command)
    field='[data-primary-editor=true]'
    for client in clients:
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['390','844']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        # Native editor shortcuts exercise the formatting -> serialization -> send path.
        command('fill',field,'消息格式与资料')
        command('focus',field);command('press','Control+A');command('press','Control+B')
        command('press','Control+K')
        wait("!!document.querySelector('dialog.th-editor-link[open]')")
        command('fill','dialog.th-editor-link input','https://example.com/source')
        click('保存');wait("!document.querySelector('dialog.th-editor-link')")
        command('press','Control+Shift+8')
        wait("!!document.querySelector('[data-primary-editor=true] li strong a,[data-primary-editor=true] li a strong')")
        evaluate("""(()=>{window.__contentUrls={created:[],revoked:[]};const create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL);URL.createObjectURL=value=>{const url=create(value);window.__contentUrls.created.push(url);return url};URL.revokeObjectURL=value=>{window.__contentUrls.revoked.push(value);revoke(value)};
        const files=new DataTransfer();files.items.add(new File(['正文资源验证：保留的本地附件。'],'资料[样例].txt',{type:'text/plain'}));files.items.add(new File(['第二份材料的独立内容。'],'补充资料.txt',{type:'text/plain'}));const bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jM1sAAAAASUVORK5CYII='),c=>c.charCodeAt(0));files.items.add(new File([bytes],'本地图片.png',{type:'image/png'}));document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:files}));return true})()""")
        wait("!!document.querySelector('[aria-label=\"移除附件 本地图片.png\"]')")
        command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        assert evaluate(f'{STORE}.tasks[0].title')=='消息格式与资料','navigation title uses readable text from the complete rich prompt'
        task=evaluate(f'{STORE}.tasks[0].id')
        turn='[data-turn-id="'+task+'"]'
        root=turn+' .th-message-text'
        wait('document.querySelector('+json.dumps(turn+' [data-testid=ai-answer]')+')?.getAttribute("data-display-settled")==="true"')
        assert evaluate('!!document.querySelector('+json.dumps(root+' li strong')+') && !!document.querySelector('+json.dumps(root+' a[href="https://example.com/source"]')+')'),'sent message keeps its rich formatting'
        assert evaluate('!document.querySelector('+json.dumps(root)+').hasAttribute("data-message-long")'),'a short rich message stays compact'
        resources=turn+' [data-testid=ai-answer] [data-markdown-resource=attachment]'
        wait('document.querySelectorAll('+json.dumps(resources)+').length===3')
        assert evaluate('(()=>{const buttons=[...document.querySelectorAll('+json.dumps(resources)+')].filter(n=>!n.classList.contains("th-message-image"));return buttons.length===2&&buttons[0].parentElement.parentElement===buttons[1].parentElement.parentElement})()'),'adjacent files share a delivery row without merging their identities'
        image=resources+'.th-message-image'
        wait('document.querySelector('+json.dumps(image+' img')+')?.naturalWidth===1')
        text_link=resources+'[aria-label="打开预览 资料[样例].txt"]'
        reader='[data-testid=workspace-attachment]'
        command('focus',text_link);command('press','Enter')
        wait('document.querySelector('+json.dumps(reader)+')?.textContent.includes("正文资源验证")')
        selected=evaluate("document.querySelector('[data-testid=resource-tabs] [role=tab][aria-selected=true]')?.getAttribute('data-resource-tab')")
        assert selected and selected.startswith('attachment:') and json.loads(selected[len('attachment:'):])[-1]=='reply','a reply file keeps its reply identity even when the same file was uploaded in the turn'
        command('press','Escape');wait('!document.querySelector('+json.dumps(reader)+')')
        assert evaluate('document.activeElement===document.querySelector('+json.dumps(text_link)+')'),'reader close restores the precise inline trigger'
        command('focus',image);command('press','Enter')
        wait("!!document.querySelector('[data-testid=image-preview] img')")
        command('press','Escape');wait('!document.querySelector('+json.dumps(reader)+')')
        no_overflow();screenshot('message-content-20261024/'+client+'-rich-resources.png')
        # Returning home unmounts the transcript. Every task-created URL must be released.
        if client=='desktop':desktop()
        else:
            command('click','.menu-button')
            wait("!!document.querySelector('.mask.is-modal') && document.getAnimations().every(a=>a.effect?.getTiming().iterations===Infinity||a.playState==='finished')")
            click('新任务')
            wait("location.hash.startsWith('#/pages/index/index')")
        wait("window.__contentUrls.created.every(url=>window.__contentUrls.revoked.includes(url))")
        if client=='desktop':
            desktop('task/'+task);command('reload');wait("window.__TEAM_APP__?.ready===true")
        else:mobile('task','?id='+task)
        wait('!!document.querySelector('+json.dumps(image)+')')
        assert evaluate('!document.querySelector('+json.dumps(image+' img')+')'),'refresh keeps image metadata without persisting raw bytes'
        command('focus',image);command('press','Enter')
        wait("document.querySelector('[data-testid=image-preview]')?.textContent.includes('原文件未保留')")
        command('press','Escape')
        check(client+' actual formatted send, scoped text/image links, preview, focus return, URL disposal and refresh fallback')
        verify_media_readers(command,evaluate,wait,desktop,mobile,check,client)

        # A deterministic history fixture isolates width-driven collapse and complex response layout.
        prompt='精细排版与真实换行。'*45+'\n\n[末尾链接](https://example.com/tail)'
        answer='## 内容排版\n\n行内公式 $a^2+b^2=c^2$，保留完整的阅读节奏。\n\n$$\n\\sum_{n=1}^{N} n=\\frac{N(N+1)}{2}\n$$\n\n```typescript\nconst title = "<img src=x onerror=alert(1)>";\nconst values: number[] = [1, 2, 3];\n```\n\n```unknown-language\n原始代码 <script>alert(1)</script>\n```\n\n![外部图](https://example.com/tracker.png)\n\n[缺失资源](attachment:missing)\n\n[固定来源](artifact:message-fixed?version=1)'
        evaluate("""(()=>{const data=JSON.parse(localStorage.getItem('team-harness.demo.v1')),base=data.tasks[0],started=Date.now()-10000;
        const source={...data.artifacts.find(a=>a.kind==='document'),id:'message-fixed',taskId:'message-source',title:'固定版本来源',kind:'document',content:'# 固定版本一\\n\\n这是被引用的第一版。',version:1,references:[],development:undefined,presentation:undefined,previousArtifactId:undefined};
        const sourceTask={...base,id:'message-source',title:'固定来源',prompt:'固定来源',status:'succeeded',started,artifactId:source.id,parentTaskId:undefined,attachments:[],references:[],answer:'来源已完成',answerContents:undefined,output:undefined,chatOnly:false};
        const reference={schema:1,id:'message-fixed:document',conversationId:'message-source',taskId:sourceTask.id,contentId:'message-source:artifact:message-fixed',artifactId:source.id,version:1,title:source.title,summary:source.content};
        const task={...sourceTask,id:'message-layout',title:'消息排版验证',parentTaskId:sourceTask.id,artifactId:undefined,chatOnly:true,prompt:"""+json.dumps(prompt,ensure_ascii=False)+",answer:"+json.dumps(answer,ensure_ascii=False)+""",references:[reference]};
        data.tasks.push(sourceTask,task);data.artifacts.push(source,{...source,id:'message-fixed-new',title:'第二版来源',content:'# 第二版，不应自动打开',version:2,previousArtifactId:source.id});localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""")
        layout='[data-turn-id=message-layout]'
        root=layout+' .th-message-text'
        code=layout+' [data-testid=ai-answer] pre'
        widths=[(1440,900),(800,900)] if client=='desktop' else [(320,740),(390,844),(834,1194),(1180,820)]
        for theme in ('light','dark'):
            if client=='desktop':desktop('settings')
            else:mobile('settings')
            click('外观');click('浅色' if theme=='light' else '深色')
            if client=='desktop':
                command('click','[role=dialog][aria-label=设置] [aria-label=关闭]')
                wait("!document.querySelector('[role=dialog][aria-label=设置]')")
            if client=='desktop':desktop('task/message-layout')
            else:mobile('task','?id=message-layout')
            wait('!!document.querySelector('+json.dumps(layout+' .katex')+') && !document.querySelector("[data-markdown-loading]")')
            for width,height in widths:
                command('set','viewport',str(width),str(height))
                wait('document.fonts.status==="loaded"')
                measure=evaluate('(()=>{const root=document.querySelector('+json.dumps(root)+'),body=root.querySelector("[data-message-content]"),line=parseFloat(getComputedStyle(body).lineHeight);return {long:root.hasAttribute("data-message-long"),height:body.scrollHeight,limit:line*12}})()')
                wait('(()=>{const root=document.querySelector('+json.dumps(root)+'),body=root.querySelector("[data-message-content]");return root.hasAttribute("data-message-long")===(body.scrollHeight>parseFloat(getComputedStyle(body).lineHeight)*12+1)})()')
                assert evaluate('(()=>{const pre=document.querySelector('+json.dumps(code)+');return pre.querySelectorAll("[style*=color]").length>2 && !pre.querySelector("img,script")})()'),'highlighted code escapes HTML and retains tokens'
                if client=='mobile':
                    assert evaluate('getComputedStyle(document.querySelector('+json.dumps(code)+')).backgroundColor==="rgba(0, 0, 0, 0)"'),'generated code respects the surrounding theme surface'
                    token_color='token.style.getPropertyValue("--shiki-dark")' if theme=='dark' else 'token.style.color'
                    assert evaluate('(()=>{const token=document.querySelector('+json.dumps(code+' span[style*=color]')+'),probe=document.createElement("span");probe.style.color='+token_color+';return !!probe.style.color&&getComputedStyle(token).color===probe.style.color})()'),'rendered code token colors follow the active theme'
                assert evaluate('document.querySelectorAll('+json.dumps(layout+' .katex')+').length===2'),'both inline and block formulas render'
                answer_node=layout+' [data-testid=ai-answer]'
                if client=='desktop':
                    assert evaluate('(()=>{const style=getComputedStyle(document.querySelector('+json.dumps(answer_node)+'));return style.getPropertyValue("--dsw-alias-markdown-code-block").trim()===style.getPropertyValue("--th-chat-code-bg").trim()&&style.getPropertyValue("--dsw-alias-markdown-code-block-banner").trim()===style.getPropertyValue("--th-chat-code-banner").trim()})()'),'conversation code colors use the Manus tokens independently of composed class order'
                assert evaluate('(()=>{const root=document.querySelector('+json.dumps(answer_node)+'),images=[...root.querySelectorAll("img")],fallback=[...root.querySelectorAll("p,span")].find(node=>node.textContent.trim()==="外部图"&&!node.querySelector("img,a,button"));return !!fallback&&!fallback.closest("a,button")&&images.every(img=>{const url=new URL(img.currentSrc||img.getAttribute("src"),location.href);return url.origin===location.origin&&/\\/static\\/icons\\/(light|dark)\\/tertiary\\/(copy|check)\\.svg$/.test(url.pathname)&&!!img.closest("button")})})()'),'external images remain inert text; only the local code-copy icon may render as an image'
                assert evaluate('document.querySelector('+json.dumps(layout+' [data-testid=ai-answer]')+').textContent.includes("原始代码 <script>alert(1)</script>")'),'unknown language retains complete readable code'
                assert evaluate('(()=>{const root=document.querySelector('+json.dumps(answer_node)+'),card=[...root.querySelectorAll(".md-code-block,.md-code")].find(node=>node.textContent.includes("原始代码"));return card?.querySelector("[data-code-block-banner],header")?.textContent.includes("unknown-language")})()'),'unrecognized language names remain visible in the code header'
                no_overflow()
                if measure['height']>measure['limit']+1:
                    toggle=root+' [data-message-toggle]'
                    if client=='mobile' and width==390 and theme=='light':
                        command('scrollintoview',root);screenshot('message-content-20261024/mobile-collapsed.png')
                    assert evaluate('document.querySelector('+json.dumps(root+' a[href="https://example.com/tail"]')+').tabIndex===-1'),'clipped links leave the keyboard order'
                    command('focus',toggle);command('press','Enter')
                    wait('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="true"')
                    wait('document.querySelector('+json.dumps(root+' .th-message-viewport')+').getBoundingClientRect().height>='+str(measure['height']-1))
                    assert evaluate('document.querySelector('+json.dumps(root+' a[href="https://example.com/tail"]')+').tabIndex===0'),'expanded links return to keyboard order'
                    if client=='mobile' and width==390 and theme=='light':
                        command('scrollintoview',toggle);screenshot('message-content-20261024/mobile-expanded.png')
                    command('press','Enter')
                    wait('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"')
                command('scrollintoview',layout+' [data-testid=ai-answer]')
                screenshot(f'message-content-20261024/{client}-{width}-{theme}.png')
            command('find','first',layout+' [aria-label=复制代码]','click')
            wait('!!document.querySelector('+json.dumps(layout+' [aria-label=已复制]')+')')
            command('focus',layout+' [data-markdown-resource=reference]')
            evaluate('void(window.__messageReferenceTrigger=document.querySelector('+json.dumps(layout+' [data-markdown-resource=reference]')+'))')
            command('press','Enter')
            wait("document.querySelector('[data-testid=document-preview]')?.textContent.includes('这是被引用的第一版')")
            assert evaluate("window.__messageReferenceTrigger.isConnected"),'opening a preview retains the original inline resource node'
            assert evaluate("!document.querySelector('[data-testid=document-preview]').textContent.includes('不应自动打开')"),'inline result link opens the requested revision'
            command('press','Escape') if client=='mobile' else command('click','aside[data-open=true] header [aria-label=关闭]')
            wait("!document.querySelector('.mobile-preview')" if client=='mobile' else "!document.querySelector('aside[data-open=true]')")
            assert evaluate('document.activeElement===document.querySelector('+json.dumps(layout+' [data-markdown-resource=reference]')+')'),'fixed source preview returns focus to its inline trigger'
        check(client+' real-height disclosure, clipped-link keyboard order, light/dark code and formulas, unknown fallback and fixed-revision preview across responsive widths')
        command('set','media','dark','reduced-motion')
        assert evaluate('getComputedStyle(document.querySelector('+json.dumps(root+' .th-message-viewport')+')).transitionDuration==="0s"'),'reduced motion removes the disclosure transition'
        command('set','media','light')
