"""Rich send, measured disclosure and scoped Markdown resources on both Web clients."""
import json
from verify_helpers import STORE, role_clicker, reset_desktop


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
        const files=new DataTransfer();files.items.add(new File(['正文资源验证：保留的本地附件。'],'资料[样例].txt',{type:'text/plain'}));const bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jM1sAAAAASUVORK5CYII='),c=>c.charCodeAt(0));files.items.add(new File([bytes],'本地图片.png',{type:'image/png'}));document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:files}));return true})()""")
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
        wait('document.querySelectorAll('+json.dumps(resources)+').length===2')
        image=resources+'.th-message-image'
        wait('document.querySelector('+json.dumps(image+' img')+')?.naturalWidth===1')
        text_link=resources+':not(.th-message-image)'
        reader='.reader-mask' if client=='mobile' else '[role=dialog]'
        command('focus',text_link);command('press','Enter')
        wait('document.querySelector('+json.dumps(reader)+')?.textContent.includes("正文资源验证")')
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
            click('新对话')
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
                assert evaluate('!document.querySelector('+json.dumps(layout+' [data-testid=ai-answer] img')+')'),'external images never load'
                assert evaluate('document.querySelector('+json.dumps(layout+' [data-testid=ai-answer]')+').textContent.includes("原始代码 <script>alert(1)</script>")'),'unknown language retains complete readable code'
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
