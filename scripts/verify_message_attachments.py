"""Message media thumbnails share the attachment reader and release local URLs."""
import json
from base64 import b64decode
from pathlib import Path
from tempfile import TemporaryDirectory
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_message_attachments(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    def track():
        evaluate("""(()=>{const tracker=window.__attachmentUrls={created:[],revoked:[]},create=URL.createObjectURL,revoke=URL.revokeObjectURL;const wrapCreate=value=>{const url=create.call(URL,value);tracker.created.push(url);return url},wrapRevoke=value=>{tracker.revoked.push(value);revoke.call(URL,value)};URL.createObjectURL=wrapCreate;URL.revokeObjectURL=wrapRevoke;tracker.restore=()=>{if(URL.createObjectURL===wrapCreate)URL.createObjectURL=create;if(URL.revokeObjectURL===wrapRevoke)URL.revokeObjectURL=revoke};return true})()""")
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        track()
        command('fill','[data-primary-editor=true]','查看这些附件')
        evaluate("""(()=>{const files=new DataTransfer(),bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jM1sAAAAASUVORK5CYII='),c=>c.charCodeAt(0));files.items.add(new File([bytes],'正常图片.png',{type:'image/png'}));files.items.add(new File(['invalid'],'损坏图片.png',{type:'image/png'}));files.items.add(new File(['示例文件内容'],'附件资料.txt',{type:'text/plain'}));files.items.add(new File(['%PDF-local'],'附件资料.pdf',{type:'application/pdf'}));document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:files}));return true})()""")
        wait("!!document.querySelector('[aria-label=\"移除附件 附件资料.txt\"]')");command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task=evaluate(f'{STORE}.tasks[0].id')
        gallery='[data-turn-id="'+task+'"] [data-testid=message-attachments]'
        valid=gallery+' [title="正常图片.png"]';bad=gallery+' [title="损坏图片.png"]'
        wait('document.querySelector('+json.dumps(valid+' img')+')?.naturalWidth===1')
        wait('document.querySelector('+json.dumps(bad)+')?.textContent.includes("媒体预览加载失败")')
        command('scrollintoview',valid);command('focus',valid);command('press','Enter')
        wait("!!document.querySelector('[data-testid=image-preview] img')")
        with TemporaryDirectory(prefix='team-harness-reader-download-') as directory:
            destination=Path(directory)/'image.png';command('download','[data-testid=attachment-download]',str(destination))
            assert destination.read_bytes()==b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jM1sAAAAASUVORK5CYII='),'the reader downloads the exact local original'
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        assert evaluate('document.activeElement===document.querySelector('+json.dumps(valid)+')'),'closing returns to the exact thumbnail'
        command('click',valid);wait("!!document.querySelector('[data-testid=image-preview] img')")
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        file=gallery+' [title="附件资料.txt"]';command('scrollintoview',file);command('click',file)
        wait("document.querySelector('[data-testid=workspace-attachment]')?.textContent.includes('示例文件内容')")
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        pdf=gallery+' [data-message-file]:has([title="附件资料.pdf"])'
        wait('!!document.querySelector('+json.dumps(pdf+' [data-message-file-download]')+')')
        assert evaluate('document.querySelector('+json.dumps(pdf)+').textContent.includes("PDF")'),'file card displays the actual recorded kind'
        assert evaluate('!!document.querySelector('+json.dumps(pdf+' [data-file-icon-kind=pdf]')+') && !!document.querySelector('+json.dumps(gallery+' [data-message-file]:has([title="附件资料.txt"]) [data-file-icon-kind=text]')+')'),'user file cards render the type-specific shared icon'
        assert evaluate('!document.querySelector('+json.dumps(gallery+' [data-message-file]:has([title="附件资料.txt"]) [data-message-file-download]')+')'),'a text excerpt is not represented as the original file'
        with TemporaryDirectory(prefix='team-harness-message-file-') as directory:
            download=pdf+' [data-message-file-download]';command('scrollintoview',download);command('focus',download)
            destination=Path(directory)/'local.pdf';command('download',download,str(destination))
            assert destination.read_bytes()==b'%PDF-local','file card downloads the actual tab-local bytes'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.answer.contents={schema:1,blocks:['附件资料.pdf','附件资料.txt'].map((name,index)=>({id:'icon-result-'+index,type:'attachment',attachment:task.attachments.find(file=>file.name===name)}))};task.answer.text='本地测试文件';if(!task.contentStream.items.some(item=>item.type==='answer'))task.contentStream.items.push({id:'icon-answer',type:'answer'});const value=JSON.stringify(data);localStorage.setItem('team-harness.demo.v1',value);window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',newValue:value}));return true})()")
        answer='[data-turn-id="'+task+'"] [data-testid=ai-answer]'
        wait('!!document.querySelector('+json.dumps(answer+' [data-answer-block-id=icon-result-0] [data-file-icon-kind=pdf]')+')')
        assert evaluate('!!document.querySelector('+json.dumps(answer+' [data-answer-block-id=icon-result-1] [data-file-icon-kind=text]')+')'),'assistant result files use the same type-specific icons as uploaded files'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+"),file=task.attachments.find(item=>item.name==='附件资料.txt');task.prompt='查看 [附件资料](attachment:'+encodeURIComponent(file.id)+')';delete task.inlineContents;const value=JSON.stringify(data);localStorage.setItem('team-harness.demo.v1',value);window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',newValue:value}));return true})()")
        upload_link='[data-turn-id="'+task+'"] [data-user-message] [data-markdown-resource=attachment][aria-label="打开预览 附件资料.txt"]'
        wait('!!document.querySelector('+json.dumps(upload_link,ensure_ascii=False)+')');command('scrollintoview',upload_link);command('focus',upload_link);command('press','Enter')
        wait("document.querySelector('[data-testid=workspace-attachment]')?.textContent.includes('示例文件内容')")
        selected=evaluate("document.querySelector('[data-testid=resource-tabs] [role=tab][aria-selected=true]')?.getAttribute('data-resource-tab')")
        assert selected and selected.startswith('attachment:') and json.loads(selected[len('attachment:'):])[-1]=='upload','a user-message link keeps the upload identity even when a reply contains the same file'
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        assert evaluate('document.activeElement===document.querySelector('+json.dumps(upload_link,ensure_ascii=False)+')'),'closing the upload reader returns focus to the original user-message link'
        no_overflow()
        if client=='desktop':desktop()
        else:
            command('click','.menu-button');wait("!!document.querySelector('.mask.is-modal')")
            click('新任务');wait("location.hash.startsWith('#/pages/index/index')")
        wait("window.__attachmentUrls.created.length>=2 && window.__attachmentUrls.created.every(url=>window.__attachmentUrls.revoked.includes(url))")
        evaluate('window.__attachmentUrls.restore();true')
        if client=='desktop':desktop('task/'+task);command('reload');wait("window.__TEAM_APP__?.ready===true")
        else:mobile('task','?id='+task)
        wait('document.querySelector('+json.dumps(valid)+')?.textContent.includes("原文件不可用")')
        assert evaluate('!document.querySelector('+json.dumps(pdf+' [data-message-file-download]')+')'),'refresh does not invent a missing original'
        command('scrollintoview',valid);command('click',valid);wait("document.querySelector('[data-testid=image-preview]')?.textContent.includes('原文件未保留')")
        assert evaluate("!document.querySelector('[data-testid=attachment-download]')"),'the reader never offers an unavailable original'
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        check(client+' message media thumbnail, broken and unavailable states, reader focus and URL cleanup')
        copy_btn='[data-turn-id="'+task+'"] [aria-label="复制用户消息"]'
        wait('!!document.querySelector('+json.dumps(copy_btn)+')');command('scrollintoview',copy_btn);command('click',copy_btn)
        copied_btn='[data-turn-id="'+task+'"] [aria-label="已复制"]'
        wait('!!document.querySelector('+json.dumps(copied_btn)+')')
        check(client+' message copy toggles to copied feedback (TH5)')
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        track()
        command('fill','[data-primary-editor=true]','查看多份附件')
        evaluate("""(()=>{const files=new DataTransfer(),bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jM1sAAAAASUVORK5CYII='),c=>c.charCodeAt(0));files.items.add(new File([bytes],'图片.png',{type:'image/png'}));for(let i=1;i<=4;i++)files.items.add(new File(['file '+i],'材料'+i+'.txt',{type:'text/plain'}));document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:files}));return true})()""")
        wait("!!document.querySelector('[aria-label=\"移除附件 材料4.txt\"]')");command('click','[data-testid=composer-send]');wait(f"{STORE}.tasks[0].status==='succeeded'")
        task=evaluate(f'{STORE}.tasks[0].id');gallery='[data-turn-id="'+task+'"] [data-testid=message-attachments]'
        wait('!!document.querySelector('+json.dumps(gallery)+')')
        if client=='mobile':
            assert evaluate('!document.querySelector('+json.dumps(gallery+' [title="材料4.txt"]')+')')
            command('scrollintoview',gallery+' .th-message-attachments-toggle');command('click',gallery+' .th-message-attachments-toggle')
            wait('!!document.querySelector('+json.dumps(gallery+' [title="材料4.txt"]')+')')
            command('click',gallery+' .th-message-attachments-toggle');wait('!document.querySelector('+json.dumps(gallery+' [title="材料4.txt"]')+')')
        else:assert evaluate('!!document.querySelector('+json.dumps(gallery+' [title="材料4.txt"]')+')')
        no_overflow();check(client+' responsive message media and file expansion')
        if client=='desktop':desktop()
        else:
            command('click','.menu-button');wait("!!document.querySelector('.mask.is-modal')")
            click('新任务');wait("location.hash.startsWith('#/pages/index/index')")
        wait("window.__attachmentUrls.created.every(url=>window.__attachmentUrls.revoked.includes(url))")
        evaluate('window.__attachmentUrls.restore();true')
        # Simulate recorded upload states without an upload service or invented local bytes.
        files=[{'id':'pending-image','name':'待上传图片.png','size':10,'type':'image/png','upload':{'status':'uploading','progress':42}},
               {'id':'failed-audio','name':'失败语音.wav','size':20*1024*1024+1,'type':'audio/wav','voice':True,'upload':{'status':'error','error':'文件过大'}},
               {'id':'pending-document','name':'处理中.txt','size':5,'type':'text/plain','upload':{'status':'uploading'}}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.attachments="+json.dumps(files,ensure_ascii=False)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        command('reload')
        cards=gallery+' [data-message-file]'
        wait('document.querySelectorAll('+json.dumps(cards+'[data-upload-status]')+').length===3')
        image=gallery+' [data-message-file="pending-image"]';audio=gallery+' [data-message-file="failed-audio"]';document=gallery+' [data-message-file="pending-document"]'
        assert evaluate('document.querySelector('+json.dumps(image)+').textContent.includes("上传中 · 42%") && document.querySelector('+json.dumps(image)+').getAttribute("aria-busy")==="true"'),'the recorded image progress is shown'
        assert evaluate('!!document.querySelector('+json.dumps(image+' .th-upload-file-icon .th-upload-progress')+') && Math.abs(Number(document.querySelector('+json.dumps(image+' .th-upload-progress circle+circle')+').getAttribute("stroke-dashoffset"))-37.7*.58)<.01'),'the file-shaped progress indicator represents the recorded percentage'
        assert evaluate('document.querySelector('+json.dumps(audio)+').textContent.includes("文件过大")'),'the recorded upload failure is shown'
        assert evaluate('document.querySelector('+json.dumps(document+' .th-upload-progress')+').hasAttribute("data-indeterminate")'),'unknown progress has an indeterminate indicator'
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(cards+' [data-message-file-preview]')+')).every(button=>button.disabled) && !document.querySelector('+json.dumps(cards+' [data-message-file-download]')+')'),'unfinished uploads cannot be opened or downloaded'
        media_state=evaluate('(()=>{const root=document.querySelector('+json.dumps(gallery)+');return {images:[...root.querySelectorAll("img")].map(image=>({icon:!!image.closest(".team-svg-icon")})),audio:root.querySelectorAll("audio").length,video:root.querySelectorAll("video").length,grids:root.querySelectorAll(".th-message-media-grid,.th-message-voices").length}})()')
        assert all(image['icon'] for image in media_state['images']) and not media_state['audio'] and not media_state['video'] and not media_state['grids'],f'unfinished image and voice cannot appear as media previews or playable controls: {media_state}'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+"),file=task.attachments.find(item=>item.id==='pending-document');delete file.upload;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait('document.querySelector('+json.dumps(document+' [data-message-file-preview]')+')?.disabled===false')
        assert evaluate('!document.querySelector('+json.dumps(document+' [data-message-file-download]')+')'),'completion does not invent an original file after refresh'
        no_overflow();check(client+' recorded upload progress, failure, disabled actions and completion state')
        recordings=[{'id':'recording-pending','name':'进行中.zip','size':0,'type':'application/zip','recording':{'recordingId':'a','state':'processing'}},
                    {'id':'recording-complete','name':'已完成.zip','size':0,'type':'application/zip','recording':{'recordingId':'b','state':'completed','workflowName':'示例流程','durationMs':3661000,'actionCount':3,'screenshotCount':2}},
                    {'id':'recording-legacy','name':'workflow-recording-12345678-1234-1234-1234-123456789abc.zip','size':0,'type':'application/zip'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.attachments="+json.dumps(recordings,ensure_ascii=False)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');pending=gallery+' [data-message-file="recording-pending"]';completed=gallery+' [data-message-file="recording-complete"]';legacy=gallery+' [data-message-file="recording-legacy"]'
        wait('!!document.querySelector('+json.dumps(pending+'[data-recording-state="processing"]')+')')
        assert evaluate('document.querySelector('+json.dumps(pending)+').textContent.includes("技能录制 · 正在处理") && document.querySelector('+json.dumps(pending+' [data-message-file-preview]')+').disabled && document.querySelector('+json.dumps(pending)+').getAttribute("aria-busy")==="true"'),'processing recording has a disabled, busy card'
        assert evaluate('document.querySelector('+json.dumps(completed)+').textContent.includes("技能录制 · 示例流程") && document.querySelector('+json.dumps(completed)+').textContent.includes("1:01:01 · 3 个操作 · 2 张截图")'),'completed recording uses its recorded metadata'
        assert evaluate('document.querySelector('+json.dumps(legacy)+').dataset.recordingState==="legacy" && document.querySelector('+json.dumps(legacy)+').textContent.includes("技能录制") && !document.querySelector('+json.dumps(completed+' [data-message-file-download]')+')'),'legacy recording filenames use the recording card and do not invent downloads'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+"),file=task.attachments.find(item=>item.id==='recording-pending');file.recording={recordingId:'a',state:'completed',workflowName:'已完成流程',durationMs:61000,actionCount:1,screenshotCount:0};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('document.querySelector('+json.dumps(pending)+')?.dataset.recordingState==="completed"')
        assert evaluate('document.querySelector('+json.dumps(pending)+').textContent.includes("01:01 · 1 个操作 · 0 张截图") && !document.querySelector('+json.dumps(pending+' [data-message-file-preview]')+').disabled && !document.querySelector('+json.dumps(pending+' [data-message-file-download]')+')'),'completion keeps the same file identity without fabricating original bytes'
        no_overflow();check(client+' processing, completed and legacy skill recording cards')
