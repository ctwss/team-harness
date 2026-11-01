"""Generation cards use recorded local events and existing media readers."""
import json
import tempfile
import zipfile
from base64 import b64decode
from pathlib import Path
from verify_helpers import STORE, reset_desktop, role_clicker


def capture_composer_files(evaluate, wait, client, variable):
    """Use the IDs assigned by the actual composer, not reconstructed file metadata."""
    key=json.dumps('team-harness.composers.'+client+'.v1')
    target=json.dumps(variable)
    lookup="Object.values(JSON.parse(localStorage.getItem("+key+")||'{}')).flatMap(draft=>draft.attachments||[])"
    refs="(Array.isArray(window["+target+"])?window["+target+"]:[window["+target+"]])"
    match="file.name===ref.name&&file.size===ref.size&&file.type===ref.type"
    wait("("+refs+").every(ref=>("+lookup+").some(file=>"+match+"))")
    evaluate("(()=>{const original=window["+target+"],refs=Array.isArray(original)?original:[original],files="+lookup+";const found=refs.map(ref=>files.findLast(file=>"+match+"));window["+target+"]=Array.isArray(original)?found:found[0]})()")


def verify_media_canvas_tablet(command, evaluate, wait, desktop, mobile, no_overflow, check):
    click=role_clicker(command)
    command('set','viewport','1024','768');reset_desktop(desktop,click,wait);mobile()
    command('fill','[data-primary-editor=true]','本地画布平板工作区测试');command('click','[data-testid=composer-send]')
    wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
    evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.status='running';task.started=Date.now();task.answer='';task.answerDeliveryKind='progress';delete task.workTrace;delete task.answerContents;task.contentStream={schema:1,items:[{id:'tablet-images',type:'image-generation',images:[{id:'tablet-image',status:'running'}]}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""".replace('STORE',STORE))
    command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
    if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
        command('scrollintoview',toggle);command('click',toggle)
    gallery_button=turn+' [data-image-gallery-open]';command('scrollintoview',gallery_button);command('click',gallery_button)
    canvas='[data-testid=tool-detail][data-tool-id=tablet-images] [data-testid=image-canvas]';wait('!!document.querySelector('+json.dumps(canvas)+') && !!document.querySelector(".tablet-divider")')
    width=evaluate('document.querySelector('+json.dumps(canvas)+').getBoundingClientRect().width');click('展开阅读')
    wait('document.querySelector(".screen.preview-expanded") && document.querySelector('+json.dumps(canvas)+').getBoundingClientRect().width>'+str(width))
    click('恢复分栏');wait('!document.querySelector(".screen.preview-expanded") && !!document.querySelector(".tablet-divider")')
    assert evaluate('!!document.querySelector('+json.dumps(canvas)+')'),'tablet restore keeps the same canvas open'
    command('click','.mobile-preview .preview-head [aria-label=关闭]');wait('!document.querySelector('+json.dumps(canvas)+')');no_overflow()
    check('tablet canvas expands, restores the split workspace and closes without losing its source')


def verify_media_canvas_states(command, evaluate, wait, desktop, mobile, no_overflow, check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地画布生成状态测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.status='running';task.started=Date.now();task.answer='';task.answerDeliveryKind='progress';delete task.workTrace;delete task.answerContents;task.contentStream={schema:1,items:[{id:'state-images',type:'image-generation',model:'本地模型',images:[{id:'running',status:'running',canvasShape:{x:0,y:0,width:180,height:120}},{id:'failed',status:'failed',canvasShape:{x:220,y:0,width:180,height:120}},{id:'stopped',status:'stopped',canvasShape:{x:440,y:0,width:180,height:120}},{id:'missing',status:'succeeded',canvasShape:{x:660,y:0,width:180,height:120}},{id:'placeholder',status:'running',canvasPhase:'generating',canvasShape:{x:880,y:0,width:180,height:120}},{id:'not-recorded',status:'running'}]}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""".replace('STORE',STORE))
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        evaluate("""(()=>{const canvas=document.createElement('canvas');canvas.width=8;canvas.height=8;canvas.getContext('2d').fillRect(0,0,8,8);canvas.toBlob(blob=>{const file=new File([blob],'状态原图.png',{type:'image/png'}),data=new DataTransfer();window.__canvasStateFile={name:file.name,type:file.type,size:file.size};data.items.add(file);document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}))},'image/png');return true})()""")
        wait('!!document.querySelector(\'[aria-label="移除附件 状态原图.png"]\')')
        capture_composer_files(evaluate,wait,client,'__canvasStateFile')
        gallery_button=turn+' [data-image-gallery-open]';command('scrollintoview',gallery_button);command('click',gallery_button)
        canvas='[data-testid=tool-detail][data-tool-id=state-images] [data-testid=image-canvas]';wait('document.querySelectorAll('+json.dumps(canvas+' [data-canvas-state]')+').length===5')
        assert evaluate('!document.querySelector('+json.dumps(canvas+' [data-canvas-state-id=not-recorded]')+') && !document.querySelector('+json.dumps(canvas+' [data-canvas-state] img')+')'),'unrecorded placement and absent original never become fake images'
        assert evaluate('document.querySelector('+json.dumps(canvas+' [data-canvas-state=running]')+').textContent.includes("本地模型") && document.querySelector('+json.dumps(canvas+' [data-canvas-state=missing]')+').textContent.includes("原图未保留")'),'running and missing states have explicit labels'
        placeholder=canvas+' [data-canvas-state-id=placeholder]';assert evaluate('(()=>{const node=document.querySelector('+json.dumps(placeholder)+'),size=node?.querySelector("[data-canvas-placeholder-icon]")?.getBoundingClientRect().width;return node?.dataset.canvasPhase==="generating" && node.getAttribute("aria-label")==="图片生成中" && size>0 && size<=40.5})()'),'only the explicitly recorded generating phase displays its bounded placeholder'
        evaluate('window.__canvasPlaceholder=document.querySelector('+json.dumps(placeholder)+')')
        evaluate("""(()=>{const data=STORE,image=data.tasks[0].contentStream.items[0].images.find(item=>item.id==='placeholder');image.status='stopped';delete image.canvasPhase;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        wait('document.querySelector('+json.dumps(placeholder)+')?.dataset.canvasState==="stopped" && !document.querySelector('+json.dumps(placeholder+' [data-canvas-placeholder-icon]')+')')
        assert evaluate('window.__canvasPlaceholder===document.querySelector('+json.dumps(placeholder)+')'),'updating the generation phase preserves the shape identity'
        evaluate('window.__canvasStateNode=document.querySelector('+json.dumps(canvas+' [data-canvas-state-id=running]')+')')
        evaluate("""(()=>{const data=STORE,image=data.tasks[0].contentStream.items[0].images[0];image.canvasShape.x=20;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        wait('document.querySelector('+json.dumps(canvas+' [data-canvas-state-id=running]')+')?.style.left==="20px"')
        assert evaluate('window.__canvasStateNode===document.querySelector('+json.dumps(canvas+' [data-canvas-state-id=running]')+')'),'a state update keeps the same canvas object identity'
        evaluate("""(()=>{const data=STORE,image=data.tasks[0].contentStream.items[0].images[0];image.status='succeeded';image.file=window.__canvasStateFile;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        item=canvas+' [data-canvas-item=running]';wait('document.querySelector('+json.dumps(item+' img')+')?.naturalWidth===8 && !document.querySelector('+json.dumps(canvas+' [data-canvas-state-id=running]')+')')
        wait('document.querySelector('+json.dumps(item)+')?.style.left==="20px" && document.querySelector('+json.dumps(item)+')?.style.width==="180px" && document.querySelector('+json.dumps(item)+')?.style.height==="120px"')
        assert evaluate('document.querySelector('+json.dumps(item)+').style.left==="20px" && document.querySelector('+json.dumps(item)+').style.width==="180px" && document.querySelector('+json.dumps(item)+').style.height==="120px"'),'the real original inherits the recorded canvas geometry'
        command('scrollintoview',item);command('click',item);command('focus',canvas+' .th-image-canvas-stage');command('press','ArrowRight');wait('document.querySelector('+json.dumps(item)+')?.style.left==="21px"')
        evaluate("""(()=>{const data=STORE,images=data.tasks[0].contentStream.items[0].images;images[0].canvasShape={height:120,width:180,y:0,x:20};images[1].canvasShape.x=221;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        wait('document.querySelector('+json.dumps(canvas+' [data-canvas-state-id=failed]')+')?.style.left==="221px"')
        assert evaluate('document.querySelector('+json.dumps(item)+').style.left==="21px" && !document.querySelector('+json.dumps(canvas+' [data-canvas-undo]')+').disabled'),'reordered geometry fields do not discard local edits or history'
        evaluate("""(()=>{const data=STORE,image=data.tasks[0].contentStream.items[0].images[0];image.canvasShape.x=40;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        wait('document.querySelector('+json.dumps(item)+')?.style.left==="40px" && document.querySelector('+json.dumps(canvas+' [data-canvas-undo]')+').disabled')
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]');wait('!document.querySelector('+json.dumps(canvas)+')')
        evaluate("""(()=>{const data=STORE,image=data.tasks[0].contentStream.items[0].images[0];image.canvasShape.x=60;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        command('scrollintoview',gallery_button);command('click',gallery_button);wait('document.querySelector('+json.dumps(item+' img')+')?.naturalWidth===8 && document.querySelector('+json.dumps(item)+')?.style.left==="60px" && document.querySelectorAll('+json.dumps(canvas+' [data-canvas-state]')+').length===4')
        assert evaluate('document.querySelector('+json.dumps(canvas+' [data-canvas-undo]')+').disabled'),'reopening after a recorded geometry change cannot restore stale history'
        no_overflow();check(client+' canvas uses recorded generation states, stable identity and real local originals')


def verify_media_canvas_snapping(command, evaluate, wait, desktop, mobile, no_overflow, check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地画布对齐辅助线测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.status='running';task.started=Date.now();task.answer='';task.answerDeliveryKind='progress';delete task.workTrace;delete task.answerContents;task.contentStream={schema:1,items:[{id:'snap-images',type:'image-generation',images:[{id:'snap-a',status:'succeeded',canvasShape:{x:0,y:0,width:180,height:120}},{id:'snap-b',status:'succeeded',canvasShape:{x:260,y:210,width:180,height:120}}]}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""".replace('STORE',STORE))
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        evaluate("""(()=>{const canvas=document.createElement('canvas');canvas.width=8;canvas.height=8;canvas.getContext('2d').fillRect(0,0,8,8);canvas.toBlob(blob=>{const data=new DataTransfer();window.__snapFiles=['对齐原图一.png','对齐原图二.png'].map(name=>{const file=new File([blob],name,{type:'image/png'});data.items.add(file);return {name:file.name,type:file.type,size:file.size}});document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}))},'image/png');return true})()""")
        wait('!!document.querySelector(\'[aria-label="移除附件 对齐原图二.png"]\')')
        capture_composer_files(evaluate,wait,client,'__snapFiles')
        evaluate("""(()=>{const data=STORE,images=data.tasks[0].contentStream.items[0].images;images.forEach((image,index)=>image.file=window.__snapFiles[index]);localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        gallery=turn+' [data-image-gallery-open]';command('scrollintoview',gallery);command('click',gallery)
        canvas='[data-testid=tool-detail][data-tool-id=snap-images] [data-testid=image-canvas]';first=canvas+' [data-canvas-item=snap-a]';second=canvas+' [data-canvas-item=snap-b]';guides=canvas+' [data-canvas-guides] line'
        wait('document.querySelector('+json.dumps(first+' img')+')?.naturalWidth===8 && document.querySelector('+json.dumps(second+' img')+')?.naturalWidth===8')
        stage=canvas+' .th-image-canvas-stage';command('focus',stage)
        if evaluate('document.querySelector('+json.dumps(first)+').getAttribute("aria-pressed")==="true" || document.querySelector('+json.dumps(second)+').getAttribute("aria-pressed")==="true"'):
            command('press','Escape')
        def hover_image():
            point=evaluate('(()=>{const n=document.querySelector('+json.dumps(first)+'),r=n.getBoundingClientRect(),x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2);return {x,y,hit:n.contains(document.elementFromPoint(x,y))}})()')
            assert point['hit'],'unselected image is reachable for hover'
            command('mouse','move',str(point['x']),str(point['y']));wait('document.querySelector('+json.dumps(first)+').matches(":hover")')
        def image_hover_visible():
            return evaluate('(()=>{const style=getComputedStyle(document.querySelector('+json.dumps(first)+'));return style.outlineStyle==="solid" && style.outlineColor==="rgb(0, 129, 242)" && parseFloat(style.outlineWidth)>0})()')
        hover_image();assert image_hover_visible(),'select mode shows the unselected image hover border'
        def hover_line_width():
            return evaluate('(()=>{const world=document.querySelector('+json.dumps(canvas+' .th-image-canvas-world')+'),scale=new DOMMatrixReadOnly(getComputedStyle(world).transform).a;return parseFloat(getComputedStyle(world).getPropertyValue("--th-canvas-hover-width"))*scale})()')
        assert abs(hover_line_width()-1.5)<.01,'the hover border keeps its screen width at the initial zoom'
        command('scrollintoview',canvas+' [data-canvas-zoom-in]');command('click',canvas+' [data-canvas-zoom-in]');hover_image();assert image_hover_visible() and abs(hover_line_width()-1.5)<.01,'zooming keeps the hover border width stable'
        command('scrollintoview',canvas+' [data-canvas-zoom-out]');command('click',canvas+' [data-canvas-zoom-out]')
        command('scrollintoview',canvas+' [data-canvas-comment-tool]');command('click',canvas+' [data-canvas-comment-tool]');hover_image();assert image_hover_visible(),'comment mode shows the unselected image hover border'
        command('scrollintoview',canvas+' [data-canvas-hand]');command('click',canvas+' [data-canvas-hand]');hover_image();assert not image_hover_visible(),'hand mode hides the image hover border'
        command('scrollintoview',canvas+' [data-canvas-select]');command('click',canvas+' [data-canvas-select]')
        command('scrollintoview',first);command('click',first)
        point=evaluate('(()=>{const a=document.querySelector('+json.dumps(first)+').getBoundingClientRect(),b=document.querySelector('+json.dumps(second)+').getBoundingClientRect();return {x:Math.round((a.left+a.right)/2),y:Math.round((a.top+a.bottom)/2),dx:Math.round(b.left-a.right-3),before:document.querySelector('+json.dumps(first)+').style.left}})()')
        def begin_drag():
            command('mouse','move',str(point['x']),str(point['y']));command('mouse','down');command('mouse','move',str(point['x']+point['dx']),str(point['y']))
            wait('document.querySelectorAll('+json.dumps(guides)+').length>0')
            assert evaluate('Math.abs(document.querySelector('+json.dumps(first)+').getBoundingClientRect().right-document.querySelector('+json.dumps(second)+').getBoundingClientRect().left)<1'),'the moving edge snaps to the other object'
        begin_drag();command('focus',first);command('press','Escape');wait('document.querySelector('+json.dumps(first)+').style.left==='+json.dumps(point['before'])+' && document.querySelectorAll('+json.dumps(guides)+').length===0');command('mouse','up')
        begin_drag();command('mouse','up');assert evaluate('document.querySelectorAll('+json.dumps(guides)+').length===0'),'guides disappear after release'
        moved=evaluate('document.querySelector('+json.dumps(first)+').style.left');assert moved!=point['before']
        for action in ['undo','redo']:
            control=canvas+' [data-canvas-'+action+']';command('scrollintoview',control)
            assert evaluate('(()=>{const n=document.querySelector('+json.dumps(control)+'),r=n.getBoundingClientRect(),hit=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);return !!hit && (hit===n || n.contains(hit))})()'),action+' is visible and reachable after scrolling the toolbar'
            command('click',control);wait('document.querySelector('+json.dumps(first)+').style.left==='+json.dumps(point['before'] if action=='undo' else moved))
        no_overflow();check(client+' canvas drag snaps to a recorded object, clears guides and supports cancel, undo and redo')


def verify_media_canvas_text(command, evaluate, wait, desktop, mobile, no_overflow, check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,640)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地图片文字编辑测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.status='running';task.started=Date.now();task.answer='';task.answerDeliveryKind='progress';delete task.workTrace;delete task.answerContents;task.contentStream={schema:1,items:[{id:'text-images',type:'image-generation',images:[{id:'text-image',status:'succeeded',canvasShape:{x:0,y:0,width:180,height:120}}]}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""".replace('STORE',STORE))
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        evaluate("""(()=>{const canvas=document.createElement('canvas');canvas.width=8;canvas.height=8;canvas.getContext('2d').fillRect(0,0,8,8);canvas.toBlob(blob=>{const file=new File([blob],'文字原图.png',{type:'image/png'}),data=new DataTransfer();window.__textImage={name:file.name,type:file.type,size:file.size};data.items.add(file);document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}))},'image/png');return true})()""")
        wait('!!document.querySelector(\'[aria-label="移除附件 文字原图.png"]\')')
        capture_composer_files(evaluate,wait,client,'__textImage')
        evaluate("""(()=>{const data=STORE,image=data.tasks[0].contentStream.items[0].images[0];image.file=window.__textImage;image.ocr={simulated:true,width:8,height:8,annotations:[{description:'模拟票据',vertices:[{x:1,y:1},{x:7,y:1},{x:7,y:3},{x:1,y:3}]},{description:'模拟日期',vertices:[{x:1,y:5},{x:7,y:5},{x:7,y:7},{x:1,y:7}]}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        gallery=turn+' [data-image-gallery-open]';command('scrollintoview',gallery);command('click',gallery)
        canvas='[data-testid=tool-detail][data-tool-id=text-images] [data-testid=image-canvas]';image=canvas+' [data-canvas-item=text-image]';panel=canvas+' [data-canvas-text-panel]';area=canvas+' [data-canvas-text-area="0"]';editor=canvas+' [data-canvas-text-editor]'
        wait('document.querySelector('+json.dumps(image+' img')+')?.naturalWidth===8')
        def open_text():
            command('scrollintoview',image);command('click',image);command('click',canvas+' [data-canvas-edit-text]')
            wait('!document.querySelector('+json.dumps(panel)+').hidden && document.querySelectorAll('+json.dumps(canvas+' [data-canvas-text-area]')+').length===2')
        open_text();assert evaluate('document.querySelector('+json.dumps(panel)+').textContent.includes("模拟识别记录") && document.querySelector('+json.dumps(canvas+' [data-canvas-text-apply]')+').disabled'),'recognition is explicitly simulated and cannot be applied without changes'
        second=canvas+' [data-canvas-text-area="1"]';command('click',second);command('fill',editor+' textarea','新的日期');command('click',editor+' button[type=submit]');wait('document.querySelector('+json.dumps(second)+').dataset.edited==="true"')
        command('click',area);assert evaluate('document.querySelector('+json.dumps(editor+' textarea')+').value==="模拟票据"'),'the editor opens the recorded region text'
        command('fill',editor+' textarea','报销金额 100 元');command('click',editor+' button[type=submit]');wait('document.querySelector('+json.dumps(area)+').dataset.edited==="true"')
        assert evaluate('document.querySelector('+json.dumps(second+' span')+').textContent==="1" && document.querySelector('+json.dumps(area+' span')+').textContent==="2"'),'edit markers retain the order of changes'
        evaluate("""(()=>{const data=STORE,image=data.tasks[0].contentStream.items[0].images[0],ocr=image.ocr;image.ocr={annotations:ocr.annotations.map(a=>({vertices:a.vertices.map(p=>({y:p.y,x:p.x})),description:a.description})),height:ocr.height,width:ocr.width,simulated:true};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        wait('!document.querySelector('+json.dumps(panel)+').hidden && document.querySelector('+json.dumps(area)+').dataset.edited==="true"')
        command('click',second);command('fill',editor+' textarea','模拟日期');assert evaluate('document.querySelector('+json.dumps(editor+' button[type=submit]')+').disabled'),'restoring the original text keeps the source save action disabled'
        command('fill',editor+' textarea','尚未保存的日期')
        close='aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]'
        command('click',close);wait('!document.querySelector('+json.dumps(canvas)+')');command('scrollintoview',gallery);command('click',gallery);wait('document.querySelector('+json.dumps(image+' img')+')?.naturalWidth===8');open_text()
        wait('document.querySelector('+json.dumps(editor+' textarea')+')?.value==="尚未保存的日期"')
        assert evaluate('document.querySelector('+json.dumps(area)+').dataset.edited==="true"'),'reopening retains the saved edit and the unfinished input for this image'
        command('press','Escape');wait('!document.querySelector('+json.dumps(editor)+')')
        apply=canvas+' [data-canvas-text-apply]'
        assert evaluate('(()=>{const button=document.querySelector('+json.dumps(apply)+'),panel=document.querySelector('+json.dumps(panel)+'),b=button.getBoundingClientRect(),p=panel.getBoundingClientRect(),hit=document.elementFromPoint((b.left+b.right)/2,(b.top+b.bottom)/2);return b.left>=p.left && b.right<=p.right && (hit===button||button.contains(hit))})()'),'the apply action is fully visible and receives a real click at narrow widths'
        command('click',apply)
        wait('document.querySelector('+json.dumps(panel)+').hidden && document.querySelector('+json.dumps(canvas)+').textContent.includes("图片原件没有修改")')
        assert evaluate('document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item]')+').length===1 && document.querySelector('+json.dumps(image+' img')+').naturalWidth===8'),'mock application never invents an output or modifies the original'
        open_text();evaluate("""(()=>{const data=STORE;data.tasks[0].contentStream.items[0].images[0].ocr.width=7;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        wait('document.querySelector('+json.dumps(panel)+').hidden && document.querySelector('+json.dumps(canvas)+').textContent.includes("记录与当前图片不匹配")')
        no_overflow();check(client+' '+str(width)+' canvas edits explicit mock text, retains drafts and invalidates changed image metadata')


def verify_media_canvas_generator(command, evaluate, wait, desktop, mobile, no_overflow, check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,640)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地画布生成输入测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.status='running';task.started=Date.now();task.answer='';task.answerDeliveryKind='progress';delete task.workTrace;delete task.answerContents;task.contentStream={schema:1,items:[{id:'generator-images',type:'image-generation',model:'记录模型',images:[{id:'reference-image',status:'succeeded',canvasShape:{x:0,y:0,width:180,height:120}}]}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""".replace('STORE',STORE))
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        evaluate("""(()=>{const canvas=document.createElement('canvas');canvas.width=8;canvas.height=8;canvas.getContext('2d').fillRect(0,0,8,8);canvas.toBlob(blob=>{const file=new File([blob],'生成参考图.png',{type:'image/png'}),data=new DataTransfer();window.__canvasGeneratorFile={name:file.name,type:file.type,size:file.size};data.items.add(file);document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}))},'image/png');return true})()""")
        wait('!!document.querySelector(\'[aria-label="移除附件 生成参考图.png"]\')')
        capture_composer_files(evaluate,wait,client,'__canvasGeneratorFile')
        evaluate("""(()=>{const data=STORE;data.tasks[0].contentStream.items[0].images[0].file=window.__canvasGeneratorFile;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        gallery_button=turn+' [data-image-gallery-open]';command('scrollintoview',gallery_button);command('click',gallery_button)
        canvas='[data-testid=tool-detail][data-tool-id=generator-images] [data-testid=image-canvas]';wait('document.querySelector('+json.dumps(canvas+' [data-canvas-item=reference-image] img')+')?.naturalWidth===8')
        image=canvas+' [data-canvas-item=reference-image]';tools=canvas+' [data-canvas-image-tools]'
        command('scrollintoview',image);command('click',image);wait('!document.querySelector('+json.dumps(tools)+').hidden')
        command('click',tools+' [data-canvas-upscale]');resolution=tools+' [data-canvas-upscale-resolution]'
        assert evaluate('document.querySelector('+json.dumps(resolution)+').selectedOptions[0].textContent.includes("2048 × 1365")'),'the default target preserves the selected image ratio'
        command('select',resolution,'4096');assert evaluate('document.querySelector('+json.dumps(resolution)+').selectedOptions[0].textContent.includes("4096 × 2731")'),'changing resolution updates the target dimensions'
        evaluate('window.__canvasProcessing=[];new MutationObserver(()=>{for(const e of document.querySelectorAll('+json.dumps(canvas+' [data-canvas-processing]')+'))window.__canvasProcessing.push({kind:e.dataset.canvasProcessing,label:e.getAttribute("aria-label")})}).observe(document.querySelector('+json.dumps(canvas)+'),{subtree:true,childList:true,attributes:true})')
        command('click',tools+' [data-canvas-upscale-confirm]');wait('document.querySelector('+json.dumps(tools+' [role=status]')+').textContent.includes("未调用服务")')
        assert evaluate('window.__canvasProcessing.some(item=>item.kind==="upscale"&&item.label.includes("模拟放大")) && !document.querySelector('+json.dumps(canvas+' [data-canvas-processing]')+')'),'the bounded local simulation shows and clears the upscale overlay'
        assert evaluate('document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item]')+').length===1 && document.querySelector('+json.dumps(image+' img')+').naturalWidth===8'),'simulated upscale does not invent a result file or change the original'
        command('click',tools+' [data-canvas-upscale-back]');command('click',tools+' [data-canvas-remove-background]');wait('document.querySelector('+json.dumps(tools+' [role=status]')+').textContent.includes("未调用服务")')
        assert evaluate('window.__canvasProcessing.some(item=>item.kind==="background"&&item.label.includes("模拟去背景")) && !document.querySelector('+json.dumps(canvas+' [data-canvas-processing]')+')'),'background processing uses a distinct simulated overlay'
        command('click',tools+' [data-canvas-edit-text]');wait('document.querySelector('+json.dumps(tools+' [role=status]')+').textContent.includes("未调用文字识别")')
        assert evaluate('window.__canvasProcessing.some(item=>item.kind==="text"&&item.label.includes("模拟识别")) && !document.querySelector('+json.dumps(canvas+' [data-canvas-processing]')+')'),'recognition uses the scanning state and leaves the original unchanged'
        more=tools+' [data-canvas-image-more]';command('scrollintoview',more);command('click',more);command('click',tools+' [data-canvas-image-preview]')
        wait("document.querySelector('[data-testid=canvas-image-preview] img')?.naturalWidth===8");command('press','Escape');wait("!document.querySelector('[data-testid=canvas-image-preview]')")
        assert evaluate('document.activeElement.matches('+json.dumps(more)+')'),'closing the image preview returns focus to its action'
        generate=canvas+' [data-canvas-generate]';form=canvas+' [data-canvas-generator]';reference=form+' [data-canvas-reference-selected=reference-image]';option=canvas+' [data-canvas-reference-option=reference-image]';submit=form+' [data-canvas-generate-submit]'
        wait('!document.querySelector('+json.dumps(generate)+').disabled');command('scrollintoview',generate);command('click',generate)
        assert evaluate('!document.querySelector('+json.dumps(form)+').hidden && document.querySelector('+json.dumps(submit)+').disabled'),'an empty simulation request cannot be sent'
        prompt=form+' [data-canvas-generate-prompt]';command('fill',prompt,'画一张虚构的旅行票据')
        evaluate('window.__canvasMicCalls=0;if(navigator.mediaDevices)Object.defineProperty(navigator.mediaDevices,"getUserMedia",{value:()=>{window.__canvasMicCalls++;return Promise.reject(new Error("unexpected microphone request"))}})')
        voice=form+' [data-canvas-voice]';command('scrollintoview',voice);command('click',voice)
        assert evaluate('document.querySelector('+json.dumps(prompt)+').hidden && document.querySelector('+json.dumps(form+' [data-canvas-voice-status]')+').textContent.includes("未访问麦克风")'),'simulated recording is identified and replaces the prompt field'
        evaluate('document.querySelector('+json.dumps(form)+').requestSubmit()')
        assert evaluate('STORE.tasks[0].contentStream.items[0].images.length===1'.replace('STORE',STORE)),'recording mode cannot accidentally submit the draft'
        voice_cancel=form+' [data-canvas-voice-cancel]';command('scrollintoview',voice_cancel);command('click',voice_cancel);assert evaluate('!document.querySelector('+json.dumps(prompt)+').hidden && document.querySelector('+json.dumps(prompt)+').value==="画一张虚构的旅行票据"'),'cancel preserves the prompt'
        command('scrollintoview',voice);command('click',voice);voice_confirm=form+' [data-canvas-voice-confirm]';command('scrollintoview',voice_confirm);command('click',voice_confirm);wait('document.querySelector('+json.dumps(form)+').textContent.includes("未转写或添加文字")')
        assert evaluate('window.__canvasMicCalls===0 && document.querySelector('+json.dumps(prompt)+').value==="画一张虚构的旅行票据"'),'the simulated transcription requests no microphone and adds no invented text'
        add=form+' [data-canvas-reference-menu]';menu=canvas+' [data-canvas-reference-owner=image]';choose=menu+' [data-canvas-reference-choose]';confirm=canvas+' [data-canvas-reference-confirm]'
        command('scrollintoview',add);command('click',add);command('click',choose);command('click',option);command('press','Escape')
        assert evaluate('!document.querySelector('+json.dumps(reference)+') && document.activeElement.matches('+json.dumps(add)+')'),'cancelling the picker discards pending choices and restores focus'
        command('click',add);command('click',choose);command('click',option)
        assert evaluate('document.activeElement.matches('+json.dumps(option)+') && document.querySelector('+json.dumps(option)+').getAttribute("aria-pressed")==="true"'),'selection in the canvas picker preserves keyboard focus'
        command('click',confirm);assert evaluate('!!document.querySelector('+json.dumps(reference)+') && document.activeElement.matches('+json.dumps(add)+')'),'confirming adds the reference and restores focus'
        uploaded=form+' [data-canvas-reference-uploaded]';remove=uploaded+' [data-canvas-reference-remove]';upload_input=form+' [data-canvas-reference-upload-input]'
        evaluate('window.__referenceUploadClicks=0;document.querySelector('+json.dumps(upload_input)+').addEventListener("click",event=>{event.preventDefault();window.__referenceUploadClicks++})')
        command('click',add);command('click',menu+' [data-canvas-reference-upload]');assert evaluate('window.__referenceUploadClicks===1'),'the upload menu item opens the local file chooser'
        with tempfile.TemporaryDirectory(prefix='th-canvas-reference-') as upload_dir:
            valid=Path(upload_dir)/'参考图.png';valid.write_bytes(b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg=='))
            valid2=Path(upload_dir)/'参考图二.png';valid2.write_bytes(valid.read_bytes());valid3=Path(upload_dir)/'参考图三.png';valid3.write_bytes(valid.read_bytes())
            corrupt=Path(upload_dir)/'损坏.png';corrupt.write_bytes(b'not an image')
            command('upload',upload_input,str(corrupt));wait('document.querySelector('+json.dumps(uploaded)+')?.dataset.referenceState==="error"')
            assert evaluate('document.querySelector('+json.dumps(submit)+').disabled && document.querySelector('+json.dumps(form)+').textContent.includes("参考图无法读取")'),'an unreadable reference cannot be submitted'
            command('scrollintoview',remove);command('focus',remove);command('click',remove)
            assert evaluate('document.activeElement.matches('+json.dumps(add)+') && !document.querySelector('+json.dumps(submit)+').disabled'),'removing the broken reference restores focus and submission'
            command('upload',upload_input,str(valid),str(valid2),str(valid3));wait('document.querySelectorAll('+json.dumps(uploaded+'[data-reference-state=ready]')+').length===3')
            first_id=evaluate('Array.from(document.querySelectorAll('+json.dumps(uploaded)+')).find(node=>node.querySelector("button")?.getAttribute("aria-label")==="预览参考图 参考图.png").dataset.canvasReferenceUploaded')
            first_upload=form+' [data-canvas-reference-uploaded='+json.dumps(first_id)+']'
            assert evaluate('document.querySelector('+json.dumps(first_upload+' img')+')?.naturalWidth===1'),'the reference preview displays the real selected image'
            second_id=evaluate('Array.from(document.querySelectorAll('+json.dumps(uploaded)+')).find(node=>node.querySelector("button")?.getAttribute("aria-label")==="预览参考图 参考图二.png").dataset.canvasReferenceUploaded')
            second_remove=form+' [data-canvas-reference-uploaded='+json.dumps(second_id)+'] [data-canvas-reference-remove]';command('scrollintoview',second_remove);command('focus',second_remove);command('click',second_remove)
            assert evaluate('document.querySelectorAll('+json.dumps(uploaded)+').length===2 && !!document.querySelector('+json.dumps(first_upload)+') && !document.querySelector('+json.dumps(form+' [data-canvas-reference-uploaded='+json.dumps(second_id)+']')+')'),'removing one uploaded reference preserves the other identities'
            command('upload',upload_input,str(valid2));wait('document.querySelectorAll('+json.dumps(uploaded+'[data-reference-state=ready]')+').length===3')
            canvas_file=Path(upload_dir)/'画布原图.png';canvas_file.write_bytes(valid.read_bytes())
            command('upload',canvas+' [data-canvas-upload-input]',str(canvas_file));canvas_image=canvas+' [data-canvas-item^="canvas-upload:"]'
            wait('document.querySelector('+json.dumps(canvas_image+' img')+')?.naturalWidth===1');canvas_id=evaluate('document.querySelector('+json.dumps(canvas_image)+').dataset.canvasItem')
            canvas_option=canvas+' [data-canvas-reference-option='+json.dumps(canvas_id)+']';canvas_reference=form+' [data-canvas-reference-selected='+json.dumps(canvas_id)+']'
            command('scrollintoview',add);command('click',add);command('click',choose);command('click',option)
            assert evaluate('document.querySelector('+json.dumps(option)+').getAttribute("aria-pressed")==="false"'),'each picker option toggles its own image'
            command('click',option);command('click',canvas_option);command('click',confirm)
            assert evaluate('!!document.querySelector('+json.dumps(canvas_reference)+')'),'a locally uploaded canvas image is available in the picker'
            command('click',add);assert evaluate('document.querySelector('+json.dumps(menu+' [data-canvas-reference-upload]')+').disabled'),'five selected references disable further uploads'
            command('press','Escape')
            if client=='mobile':
                previous=form+' [data-canvas-reference-previous]';next_button=form+' [data-canvas-reference-next]';wait('!document.querySelector('+json.dumps(previous)+').hidden');command('click',previous);wait('!document.querySelector('+json.dumps(next_button)+').hidden')
            close='aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]'
            command('click',close);wait('!document.querySelector('+json.dumps(canvas)+')')
            command('scrollintoview',gallery_button);command('click',gallery_button)
            wait('!document.querySelector('+json.dumps(form)+')?.hidden && document.querySelector('+json.dumps(form+' [data-canvas-generate-prompt]')+')?.value==="画一张虚构的旅行票据"')
            wait('document.querySelectorAll('+json.dumps(uploaded+'[data-reference-state=ready]')+').length===3')
            assert evaluate('!!document.querySelector('+json.dumps(reference)+') && !!document.querySelector('+json.dumps(canvas_reference)+') && document.querySelector('+json.dumps(first_upload+' img')+').naturalWidth===1'),'reopening restores event, canvas and directly uploaded references'
            preview=first_upload+' [aria-label^="预览参考图"]';command('scrollintoview',preview);command('focus',preview);wait('!document.querySelector('+json.dumps(canvas+' [data-canvas-reference-hover]')+').hidden')
            assert evaluate('(()=>{const r=document.querySelector('+json.dumps(preview)+').getBoundingClientRect(),clip=document.querySelector('+json.dumps(form+' [data-canvas-generate-references]')+').getBoundingClientRect();return r.left>=clip.left-1&&r.right<=clip.right+1})()'),'focusing a reference brings the entire thumbnail inside its scrolling area'
            assert evaluate('(()=>{const a=document.querySelector('+json.dumps(preview)+').getBoundingClientRect(),b=document.querySelector('+json.dumps(canvas+' [data-canvas-reference-hover]')+').getBoundingClientRect();return b.bottom<=a.top||b.top>=a.bottom||b.right<=a.left||b.left>=a.right})()'),'the reference hover must not cover the thumbnail, including on narrow screens'
            try:
                wait('(()=>{const n=document.querySelector('+json.dumps(preview)+'),r=n?.getBoundingClientRect();if(!r||r.right<=0||r.left>=innerWidth||r.bottom<=0||r.top>=innerHeight)return false;const hit=document.elementFromPoint((Math.max(0,r.left)+Math.min(innerWidth,r.right))/2,(Math.max(0,r.top)+Math.min(innerHeight,r.bottom))/2);return !!hit&&n.contains(hit)})()')
            except AssertionError as error:
                diagnostic=evaluate('(()=>{const n=document.querySelector('+json.dumps(preview)+');if(!n)return {missing:true};const r=n.getBoundingClientRect(),x=(Math.max(0,r.left)+Math.min(innerWidth,r.right))/2,y=(Math.max(0,r.top)+Math.min(innerHeight,r.bottom))/2,hit=document.elementFromPoint(x,y),parents=[];for(let p=n;p&&parents.length<8;p=p.parentElement){const b=p.getBoundingClientRect(),s=getComputedStyle(p);parents.push({tag:p.tagName,class:p.className,rect:{left:b.left,right:b.right,top:b.top,bottom:b.bottom},overflowX:s.overflowX,overflowY:s.overflowY,scrollLeft:p.scrollLeft,scrollTop:p.scrollTop})}return {x,y,hit:hit?.outerHTML.slice(0,400),parents}})()')
                raise AssertionError('Reference preview is not reachable: '+json.dumps(diagnostic,ensure_ascii=False)) from error
            command('click',preview);wait("document.querySelector('[data-testid=canvas-image-preview] img')?.naturalWidth===1");command('press','Escape');wait("!document.querySelector('[data-testid=canvas-image-preview]')")
            assert evaluate('document.activeElement.matches('+json.dumps(preview)+')'),'closing the reference preview returns focus to the selected image'
            command('scrollintoview',submit);command('click',submit)
            wait('document.querySelector('+json.dumps(form)+')?.hidden && document.querySelector('+json.dumps(canvas+' [data-canvas-state=failed]')+')?.textContent.includes("未调用服务")')
            assert evaluate("""(()=>{const a=STORE.tasks[0].contentStream.items[0].images.at(-1),u=a.request.referenceUploads;return a.status==='failed'&&a.request.simulated&&a.request.prompt==='画一张虚构的旅行票据'&&a.request.referenceIds.length===5&&a.request.referenceIds[0]==='reference-image'&&u?.length===4&&u.every((item,index)=>item.id===a.request.referenceIds[index+1])&&u.map(item=>item.file.name).join()==='参考图.png,参考图三.png,参考图二.png,画布原图.png'&&!a.file})()""".replace('STORE',STORE)),'the local model records the ordered reference types and never invents an output file'
            assert evaluate('document.activeElement===document.querySelector('+json.dumps(generate)+')'),'submission restores focus to the generation action'
            command('click',close);wait('!document.querySelector('+json.dumps(canvas)+')');command('scrollintoview',gallery_button);command('click',gallery_button)
            wait('document.querySelector('+json.dumps(canvas+' [data-canvas-state=failed]')+')?.textContent.includes("未调用服务")')
            no_overflow();check(client+' '+str(width)+' image canvas retains a scoped generation draft and records a clearly labelled local simulation')


def verify_media_canvas_video(command, evaluate, wait, desktop, mobile, no_overflow, check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,640)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地视频画布状态测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.status='running';task.started=Date.now();task.answer='';task.answerDeliveryKind='progress';delete task.workTrace;delete task.answerContents;task.contentStream={schema:1,items:[{id:'video-canvas-images',type:'image-generation',images:[{id:'image-placeholder',status:'running',canvasShape:{x:0,y:140,width:120,height:80}}]},{id:'canvas-video-ready',type:'media-generation',generationId:'canvas-video-1',mediaType:'video',status:'succeeded',canvas:{imageEventId:'video-canvas-images',shape:{x:0,y:0,width:160,height:90}}},{id:'canvas-video-generating',type:'media-generation',generationId:'canvas-video-2',mediaType:'video',status:'running',canvas:{imageEventId:'video-canvas-images',shape:{x:190,y:0,width:160,height:90},phase:'generating'}},{id:'canvas-video-missing',type:'media-generation',generationId:'canvas-video-3',mediaType:'video',status:'succeeded',canvas:{imageEventId:'video-canvas-images',shape:{x:380,y:0,width:160,height:90}}},{id:'canvas-video-corrupt',type:'media-generation',generationId:'canvas-video-bad',mediaType:'video',status:'succeeded',canvas:{imageEventId:'video-canvas-images',shape:{x:190,y:110,width:160,height:90}}},{id:'canvas-video-other',type:'media-generation',generationId:'canvas-video-4',mediaType:'video',status:'running',canvas:{imageEventId:'another-canvas',shape:{x:570,y:0,width:160,height:90}}}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""".replace('STORE',STORE))
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        evaluate("""(async()=>{const canvas=document.createElement('canvas');canvas.width=16;canvas.height=16;const context=canvas.getContext('2d'),stream=canvas.captureStream(5),chunks=[],recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'});recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)};const done=new Promise(resolve=>recorder.onstop=resolve);recorder.start();let frame=0;const timer=setInterval(()=>{context.fillStyle=frame++%2?'#f00':'#00f';context.fillRect(0,0,16,16)},80);await new Promise(resolve=>setTimeout(resolve,650));clearInterval(timer);recorder.stop();await done;stream.getTracks().forEach(track=>track.stop());const file=new File(chunks,'画布视频.webm',{type:'video/webm'}),transfer=new DataTransfer();window.__canvasVideoFile={name:file.name,type:file.type,size:file.size};const bad=new File(['invalid video'],'损坏视频.webm',{type:'video/webm'});window.__canvasBadVideoFile={name:bad.name,type:bad.type,size:bad.size};transfer.items.add(file);transfer.items.add(bad);document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:transfer}));return file.size})()""")
        wait('!!document.querySelector(\'[aria-label="移除附件 画布视频.webm"]\')')
        capture_composer_files(evaluate,wait,client,'__canvasVideoFile')
        capture_composer_files(evaluate,wait,client,'__canvasBadVideoFile')
        evaluate("""(()=>{const data=STORE;data.tasks[0].contentStream.items.find(item=>item.id==='canvas-video-ready').file=window.__canvasVideoFile;data.tasks[0].contentStream.items.find(item=>item.id==='canvas-video-corrupt').file=window.__canvasBadVideoFile;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        gallery=turn+' [data-image-gallery-open]';command('scrollintoview',gallery);command('click',gallery)
        canvas='[data-testid=tool-detail][data-tool-id=video-canvas-images] [data-testid=image-canvas]';ready=canvas+' [data-canvas-video-id=canvas-video-ready]';tools=canvas+' [data-canvas-video-tools]'
        wait('document.querySelectorAll('+json.dumps(canvas+' [data-canvas-video-id]')+').length===4 && document.querySelector('+json.dumps(ready)+')?.dataset.previewState==="ready" && document.querySelector('+json.dumps(ready+' video')+')?.readyState>=2')
        def hover_video():
            point=evaluate('(()=>{const n=document.querySelector('+json.dumps(ready)+'),r=n.getBoundingClientRect();for(const fy of [.15,.85])for(const fx of [.85,.15]){const x=Math.round(r.left+r.width*fx),y=Math.round(r.top+r.height*fy),hit=document.elementFromPoint(x,y);if(hit&&n.contains(hit)&&!hit.closest("[data-canvas-video-play]"))return {x,y}}return null})()')
            assert point,'unselected video is reachable for hover'
            command('mouse','move',str(point['x']),str(point['y']));wait('document.querySelector('+json.dumps(ready)+').matches(":hover")')
        def video_hover_visible():
            return evaluate('(()=>{const style=getComputedStyle(document.querySelector('+json.dumps(ready)+'));return style.outlineStyle==="solid" && style.outlineColor==="rgb(0, 129, 242)" && parseFloat(style.outlineWidth)>0})()')
        hover_video();assert video_hover_visible(),'select mode shows the unselected video hover border'
        command('scrollintoview',canvas+' [data-canvas-comment-tool]');command('click',canvas+' [data-canvas-comment-tool]');hover_video();assert not video_hover_visible(),'comment mode hides the video hover border'
        command('scrollintoview',canvas+' [data-canvas-select]');command('click',canvas+' [data-canvas-select]')
        # Use the same inner image ID as the video event to exercise typed identity.
        evaluate("""(()=>{const bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0)),file=new File([bytes],'混合图片.png',{type:'image/png'}),transfer=new DataTransfer();window.__canvasMixedFile={name:file.name,type:file.type,size:file.size};transfer.items.add(file);document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:transfer}));return true})()""")
        wait('!!document.querySelector(\'[aria-label="移除附件 混合图片.png"]\')')
        capture_composer_files(evaluate,wait,client,'__canvasMixedFile')
        evaluate("""(()=>{const data=STORE,item=data.tasks[0].contentStream.items.find(value=>value.id==='video-canvas-images');item.images.push({id:'canvas-video-ready',status:'succeeded',file:window.__canvasMixedFile,canvasShape:{x:0,y:250,width:120,height:80}});localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        mixed_image=canvas+' [data-canvas-item=canvas-video-ready]';group=canvas+' [data-canvas-group-hit]';transform=canvas+' [data-canvas-transform]';wait('document.querySelector('+json.dumps(mixed_image+' img')+')?.naturalWidth>0')
        command('focus',mixed_image);command('press','Enter');command('focus',ready);command('press','Shift+Enter')
        wait('document.querySelector('+json.dumps(mixed_image)+').getAttribute("aria-pressed")==="true" && document.querySelector('+json.dumps(ready)+').getAttribute("aria-pressed")==="true" && !document.querySelector('+json.dumps(group)+').hidden')
        assert evaluate('document.querySelector('+json.dumps(canvas+' [data-canvas-group-tools]')+').hidden && document.querySelector('+json.dumps(tools)+').hidden'),'mixed selection hides the image and video single-type toolbars'
        workspace_close='aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]'
        command('click',workspace_close);wait('!document.querySelector('+json.dumps(canvas)+')');command('scrollintoview',gallery);command('click',gallery)
        wait('document.querySelector('+json.dumps(mixed_image)+')?.getAttribute("aria-pressed")==="true" && document.querySelector('+json.dumps(ready)+')?.getAttribute("aria-pressed")==="true" && !document.querySelector('+json.dumps(group)+').hidden')
        before_mixed=evaluate('(()=>{const a=document.querySelector('+json.dumps(mixed_image)+').style,b=document.querySelector('+json.dumps(ready)+').style;return {ax:parseFloat(a.left),ay:parseFloat(a.top),aw:parseFloat(a.width),bx:parseFloat(b.left),by:parseFloat(b.top),bw:parseFloat(b.width)}})()')
        point=evaluate('(()=>{const n=document.querySelector('+json.dumps(group)+'),r=n.getBoundingClientRect(),s=document.querySelector('+json.dumps(canvas+' .th-image-canvas-stage')+').getBoundingClientRect(),x=Math.round((Math.max(r.left,s.left)+Math.min(r.right,s.right))/2),y=Math.round((Math.max(r.top,s.top)+Math.min(r.bottom,s.bottom))/2);return {x,y,hit:document.elementFromPoint(x,y)===n}})()')
        assert point['hit'],'the mixed group drag surface is reachable'
        command('mouse','move',str(point['x']),str(point['y']));command('mouse','down');command('mouse','move',str(point['x']+20),str(point['y']+10),'--duration','150','--steps','6');command('press','Escape');command('mouse','up')
        wait('parseFloat(document.querySelector('+json.dumps(mixed_image)+').style.left)==='+str(before_mixed['ax'])+' && parseFloat(document.querySelector('+json.dumps(ready)+').style.left)==='+str(before_mixed['bx']))
        command('mouse','move',str(point['x']),str(point['y']));command('mouse','down');command('mouse','move',str(point['x']+20),str(point['y']+10),'--duration','150','--steps','6')
        evaluate("""(()=>{const data=STORE,item=data.tasks[0].contentStream.items.find(value=>value.id==='canvas-video-ready');item.canvas.shape.x+=30;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        wait('parseFloat(document.querySelector('+json.dumps(mixed_image)+').style.left)==='+str(before_mixed['ax'])+' && parseFloat(document.querySelector('+json.dumps(ready)+').style.left)==='+str(before_mixed['bx']+30));command('mouse','up')
        evaluate("""(()=>{const data=STORE,item=data.tasks[0].contentStream.items.find(value=>value.id==='canvas-video-ready');item.canvas.shape.x-=30;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        wait('parseFloat(document.querySelector('+json.dumps(ready)+').style.left)==='+str(before_mixed['bx'])+' && !document.querySelector('+json.dumps(group)+').hidden')
        point=evaluate('(()=>{const n=document.querySelector('+json.dumps(group)+'),r=n.getBoundingClientRect(),s=document.querySelector('+json.dumps(canvas+' .th-image-canvas-stage')+').getBoundingClientRect(),x=Math.round((Math.max(r.left,s.left)+Math.min(r.right,s.right))/2),y=Math.round((Math.max(r.top,s.top)+Math.min(r.bottom,s.bottom))/2);return {x,y,hit:document.elementFromPoint(x,y)===n}})()');assert point['hit'],'the group remains reachable after a recorded source update'
        command('mouse','move',str(point['x']),str(point['y']));command('mouse','down');command('mouse','move',str(point['x']+20),str(point['y']+10),'--duration','150','--steps','6');command('mouse','up')
        moved=evaluate('(()=>{const a=document.querySelector('+json.dumps(mixed_image)+').style,b=document.querySelector('+json.dumps(ready)+').style;return {ax:parseFloat(a.left),ay:parseFloat(a.top),bx:parseFloat(b.left),by:parseFloat(b.top)}})()')
        assert abs((moved['ax']-before_mixed['ax'])-(moved['bx']-before_mixed['bx']))<.01 and abs((moved['ay']-before_mixed['ay'])-(moved['by']-before_mixed['by']))<.01 and moved['ax']!=before_mixed['ax'],'a mixed group moves both independently identified shapes together'
        command('click',canvas+' [data-canvas-undo]');wait('parseFloat(document.querySelector('+json.dumps(mixed_image)+').style.left)==='+str(before_mixed['ax'])+' && parseFloat(document.querySelector('+json.dumps(ready)+').style.left)==='+str(before_mixed['bx']))
        command('click',canvas+' [data-canvas-redo]');wait('Math.abs(parseFloat(document.querySelector('+json.dumps(mixed_image)+').style.left)-'+str(moved['ax'])+')<.01 && Math.abs(parseFloat(document.querySelector('+json.dumps(ready)+').style.left)-'+str(moved['bx'])+')<.01')
        command('click',canvas+' [data-canvas-undo]');wait('parseFloat(document.querySelector('+json.dumps(mixed_image)+').style.left)==='+str(before_mixed['ax'])+' && parseFloat(document.querySelector('+json.dumps(ready)+').style.left)==='+str(before_mixed['bx']))
        resize_mixed=canvas+' [data-canvas-resize=bottom-right]';command('focus',resize_mixed);command('press','Shift+ArrowRight');wait('parseFloat(document.querySelector('+json.dumps(mixed_image)+').style.width)>'+str(before_mixed['aw'])+' && parseFloat(document.querySelector('+json.dumps(ready)+').style.width)>'+str(before_mixed['bw']))
        scaled=evaluate('({image:parseFloat(document.querySelector('+json.dumps(mixed_image)+').style.width),video:parseFloat(document.querySelector('+json.dumps(ready)+').style.width)})')
        assert abs(scaled['image']/before_mixed['aw']-scaled['video']/before_mixed['bw'])<.001,'a mixed resize applies the same scale to both media types'
        command('click',canvas+' [data-canvas-undo]');wait('parseFloat(document.querySelector('+json.dumps(mixed_image)+').style.width)==='+str(before_mixed['aw'])+' && parseFloat(document.querySelector('+json.dumps(ready)+').style.width)==='+str(before_mixed['bw']))
        point=evaluate('(()=>{const n=document.querySelector('+json.dumps(group)+'),r=n.getBoundingClientRect(),s=document.querySelector('+json.dumps(canvas+' .th-image-canvas-stage')+').getBoundingClientRect(),x=Math.round((Math.max(r.left,s.left)+Math.min(r.right,s.right))/2),y=Math.round((Math.max(r.top,s.top)+Math.min(r.bottom,s.bottom))/2);return {x,y,hit:document.elementFromPoint(x,y)===n}})()');assert point['hit'],'the mixed group context target remains reachable after undo'
        command('mouse','move',str(point['x']),str(point['y']));command('mouse','down','right');command('mouse','up','right');wait('document.querySelector('+json.dumps(canvas+' [data-canvas-context]')+')?.dataset.canvasContextTarget==="group"')
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(canvas+' [data-canvas-context] [role=menuitem]')+')).filter(item=>!item.hidden).map(item=>item.textContent).join(",")==="删除"'),'a mixed group offers only delete in its context menu'
        command('click',canvas+' [data-canvas-delete]');wait('document.querySelector('+json.dumps(mixed_image)+').hidden && document.querySelector('+json.dumps(ready)+').hidden');command('click',canvas+' [data-canvas-undo]');wait('!document.querySelector('+json.dumps(mixed_image)+').hidden && !document.querySelector('+json.dumps(ready)+').hidden')
        brush=evaluate('(()=>{const a=document.querySelector('+json.dumps(mixed_image)+').getBoundingClientRect(),b=document.querySelector('+json.dumps(ready)+').getBoundingClientRect(),s=document.querySelector('+json.dumps(canvas+' .th-image-canvas-stage')+').getBoundingClientRect(),x1=Math.round(Math.max(s.left+2,Math.min(a.left,b.left)-4)),y1=Math.round(Math.max(s.top+2,Math.min(a.top,b.top)-4)),x2=Math.round(Math.min(s.right-2,Math.max(a.right,b.right)+4)),y2=Math.round(Math.min(s.bottom-2,Math.max(a.bottom,b.bottom)+4)),hit=document.elementFromPoint(x1,y1);return {x1,y1,x2,y2,blank:hit?.matches(".th-image-canvas-stage,.th-image-canvas-world")}})()')
        assert brush['blank'] and brush['x2']>brush['x1'] and brush['y2']>brush['y1'],'mixed brushing starts on reachable empty canvas'
        command('mouse','move',str(brush['x1']),str(brush['y1']));command('mouse','down');command('mouse','move',str(brush['x2']),str(brush['y2']),'--duration','150','--steps','6');command('mouse','up')
        wait('document.querySelector('+json.dumps(mixed_image)+').getAttribute("aria-pressed")==="true" && document.querySelector('+json.dumps(ready)+').getAttribute("aria-pressed")==="true" && !document.querySelector('+json.dumps(group)+').hidden')
        command('press','ArrowRight');wait('parseFloat(document.querySelector('+json.dumps(mixed_image)+').style.left)==='+str(before_mixed['ax']+1)+' && parseFloat(document.querySelector('+json.dumps(ready)+').style.left)==='+str(before_mixed['bx']+1))
        command('click',canvas+' [data-canvas-undo]');wait('parseFloat(document.querySelector('+json.dumps(mixed_image)+').style.left)==='+str(before_mixed['ax'])+' && parseFloat(document.querySelector('+json.dumps(ready)+').style.left)==='+str(before_mixed['bx']))
        command('focus',canvas+' .th-image-canvas-stage')
        command('press','Escape');wait('document.querySelector('+json.dumps(mixed_image)+').getAttribute("aria-pressed")==="false" && document.querySelector('+json.dumps(ready)+').getAttribute("aria-pressed")==="false"')
        missing=canvas+' [data-canvas-video-id=canvas-video-missing]';command('focus',ready);command('press','Enter');command('focus',missing);command('press','Shift+Enter')
        wait('document.querySelector('+json.dumps(ready)+').getAttribute("aria-pressed")==="true" && document.querySelector('+json.dumps(missing)+').getAttribute("aria-pressed")==="true"')
        assert evaluate('document.querySelector('+json.dumps(transform)+').hidden'),'a group with an unavailable video cannot partially transform'
        unavailable_before=evaluate('parseFloat(document.querySelector('+json.dumps(ready)+').style.left)')
        point=evaluate('(()=>{const n=document.querySelector('+json.dumps(ready)+'),r=n.getBoundingClientRect();for(const fy of [.15,.85])for(const fx of [.85,.15]){const x=Math.round(r.left+r.width*fx),y=Math.round(r.top+r.height*fy),hit=document.elementFromPoint(x,y);if(hit&&n.contains(hit)&&!hit.closest("[data-canvas-video-play]"))return {x,y}}return null})()');assert point,'the ready video remains reachable beside an unavailable selection'
        command('mouse','move',str(point['x']),str(point['y']));command('mouse','down');command('mouse','move',str(point['x']+20),str(point['y']+10),'--duration','150','--steps','6');command('mouse','up')
        assert evaluate('parseFloat(document.querySelector('+json.dumps(ready)+').style.left)==='+str(unavailable_before)),'a pointer drag cannot move just the ready video of an unavailable group'
        assert evaluate('document.querySelector('+json.dumps(ready)+').getAttribute("aria-pressed")==="true" && document.querySelector('+json.dumps(missing)+').getAttribute("aria-pressed")==="true"'),'a blocked video drag preserves the selection'
        command('focus',canvas+' .th-image-canvas-stage')
        command('press','Escape');wait('document.querySelector('+json.dumps(ready)+').getAttribute("aria-pressed")==="false" && document.querySelector('+json.dumps(missing)+').getAttribute("aria-pressed")==="false"')
        command('focus',missing);command('press','Enter');command('focus',mixed_image);command('press','Shift+Enter')
        wait('document.querySelector('+json.dumps(missing)+').getAttribute("aria-pressed")==="true" && document.querySelector('+json.dumps(mixed_image)+').getAttribute("aria-pressed")==="true"')
        unavailable_image_before=evaluate('parseFloat(document.querySelector('+json.dumps(mixed_image)+').style.left)')
        point=evaluate('(()=>{const n=document.querySelector('+json.dumps(mixed_image)+'),r=n.getBoundingClientRect(),x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2),hit=document.elementFromPoint(x,y);return hit&&n.contains(hit)?{x,y}:null})()');assert point,'the image remains reachable beside an unavailable video'
        command('mouse','move',str(point['x']),str(point['y']));command('mouse','down');command('mouse','move',str(point['x']+20),str(point['y']+10),'--duration','150','--steps','6');command('mouse','up')
        assert evaluate('parseFloat(document.querySelector('+json.dumps(mixed_image)+').style.left)==='+str(unavailable_image_before)),'a pointer drag cannot move just the image of an unavailable group'
        assert evaluate('document.querySelector('+json.dumps(mixed_image)+').getAttribute("aria-pressed")==="true" && document.querySelector('+json.dumps(missing)+').getAttribute("aria-pressed")==="true"'),'a blocked image drag preserves the selection'
        command('focus',canvas+' .th-image-canvas-stage');command('press','Escape')
        wait('document.querySelector('+json.dumps(canvas+' [data-canvas-video-id=canvas-video-corrupt]')+')?.dataset.previewState==="error"')
        assert evaluate('document.querySelector('+json.dumps(canvas+' [data-canvas-video-id=canvas-video-corrupt]')+').textContent.includes("无法播放")'),'a corrupt local file displays an error rather than a fake frame'
        assert evaluate('document.querySelector('+json.dumps(canvas+' [data-canvas-video-id=canvas-video-generating]')+').dataset.canvasVideoPhase==="generating" && document.querySelector('+json.dumps(canvas+' [data-canvas-video-id=canvas-video-missing]')+').textContent.includes("原件未保留")'),'recorded generating and missing-original states stay distinct, and another canvas is excluded'
        assert evaluate('(()=>{const node=document.querySelector('+json.dumps(canvas+' [data-canvas-video-id=canvas-video-generating]')+'),icon=node?.querySelector("[data-canvas-video-generating-icon]"),width=icon?.getBoundingClientRect().width;return node?.getAttribute("aria-label")==="视频生成中" && width>0 && width<=40.5})()'),'the explicit generating placeholder keeps its icon bounded after canvas scaling'
        generating=canvas+' [data-canvas-video-id=canvas-video-generating]';evaluate('window.__canvasVideoNode=document.querySelector('+json.dumps(generating)+')')
        evaluate("""(()=>{const data=STORE,item=data.tasks[0].contentStream.items.find(value=>value.id==='canvas-video-generating');item.status='failed';delete item.canvas.phase;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        wait('document.querySelector('+json.dumps(generating)+')?.dataset.canvasVideoState==="failed" && !document.querySelector('+json.dumps(generating+' [data-canvas-video-generating-icon]')+')')
        assert evaluate('window.__canvasVideoNode===document.querySelector('+json.dumps(generating)+')'),'a generation update preserves the video shape identity'
        play=ready+' [data-canvas-video-play]';inline=canvas+' [data-canvas-video-inline]'
        command('scrollintoview',play);command('click',play)
        wait('!document.querySelector('+json.dumps(inline)+').hidden && document.querySelector('+json.dumps(inline+' video')+')?.readyState>=1')
        assert evaluate('document.querySelector('+json.dumps(canvas+' [data-canvas-transform]')+').hidden'),'the transform handles do not obscure the in-canvas player'
        command('press','Escape');wait('document.querySelector('+json.dumps(inline)+').hidden')
        assert evaluate('document.activeElement.matches('+json.dumps(play)+')'),'closing the in-canvas player restores focus to its play action'
        wait('!document.querySelector('+json.dumps(tools)+').hidden')
        preview=tools+' [data-canvas-video-preview]';command('click',preview);wait("document.querySelector('[data-testid=canvas-video-preview] video')?.readyState>=1");command('press','Escape');wait("!document.querySelector('[data-testid=canvas-video-preview]')")
        assert evaluate('document.activeElement.matches('+json.dumps(preview)+')'),'closing video preview restores focus to its toolbar action'
        with tempfile.TemporaryDirectory(prefix='th-canvas-video-') as directory:
            destination=Path(directory)/'video.webm';command('download',tools+' [data-canvas-video-download]',str(destination));assert destination.stat().st_size==evaluate('window.__canvasVideoFile.size'),'download uses the real local original'
        resize=canvas+' [data-canvas-resize=bottom-right]';wait('!document.querySelector('+json.dumps(canvas+' [data-canvas-transform]')+').hidden')
        before_size=evaluate('(()=>{const s=document.querySelector('+json.dumps(ready)+').style;return {x:parseFloat(s.left),y:parseFloat(s.top),width:parseFloat(s.width),height:parseFloat(s.height)}})()')
        command('scrollintoview',resize);point=evaluate('(()=>{const node=document.querySelector('+json.dumps(resize)+'),r=node.getBoundingClientRect(),x=Math.round((r.left+r.right)/2),y=Math.round((r.top+r.bottom)/2);return {x,y,reachable:document.elementFromPoint(x,y)===node}})()')
        assert point['reachable'],'the selected video resize handle is reachable'
        command('mouse','move',str(point['x']),str(point['y']));command('mouse','down');command('mouse','move',str(point['x']-18),str(point['y']-12),'--duration','150','--steps','6');command('press','Escape');command('mouse','up')
        wait('parseFloat(document.querySelector('+json.dumps(ready)+').style.width)==='+str(before_size['width']))
        command('focus',resize);command('press','Shift+ArrowRight');wait('parseFloat(document.querySelector('+json.dumps(ready)+').style.width)>'+str(before_size['width']))
        after_size=evaluate('(()=>{const s=document.querySelector('+json.dumps(ready)+').style;return {x:parseFloat(s.left),y:parseFloat(s.top),width:parseFloat(s.width),height:parseFloat(s.height)}})()')
        assert after_size['x']==before_size['x'] and after_size['y']==before_size['y'] and abs(after_size['width']/after_size['height']-before_size['width']/before_size['height'])<.001,'video resizing preserves the opposite corner and aspect ratio'
        command('click',canvas+' [data-canvas-undo]');wait('parseFloat(document.querySelector('+json.dumps(ready)+').style.width)==='+str(before_size['width']))
        command('click',canvas+' [data-canvas-redo]');wait('Math.abs(parseFloat(document.querySelector('+json.dumps(ready)+').style.width)-'+str(after_size['width'])+')<.001')
        command('click',canvas+' [data-canvas-undo]');wait('parseFloat(document.querySelector('+json.dumps(ready)+').style.width)==='+str(before_size['width']))
        command('focus',ready);command('press','Escape');wait('document.querySelector('+json.dumps(canvas+' [data-canvas-transform]')+').hidden && document.querySelector('+json.dumps(ready)+').getAttribute("aria-pressed")==="false"')
        command('focus',ready);command('press','Enter');wait('!document.querySelector('+json.dumps(canvas+' [data-canvas-transform]')+').hidden')
        command('click',tools+' [data-canvas-video-delete]');assert evaluate('document.querySelector('+json.dumps(ready)+').hidden'),'delete hides only the selected video'
        command('click',canvas+' [data-canvas-undo]');wait('!document.querySelector('+json.dumps(ready)+').hidden')
        command('scrollintoview',ready)
        point=evaluate('(()=>{const node=document.querySelector('+json.dumps(ready)+'),r=node.getBoundingClientRect();for(const fy of [.15,.85])for(const fx of [.85,.15]){const x=Math.round(r.left+r.width*fx),y=Math.round(r.top+r.height*fy),hit=document.elementFromPoint(x,y);if(hit&&node.contains(hit)&&!hit.closest("[data-canvas-video-play]"))return {x,y}}return null})()')
        assert point,'the video context menu needs a reachable video point'
        command('mouse','move',str(point['x']),str(point['y']));command('mouse','down','right');command('mouse','up','right')
        wait('document.querySelector('+json.dumps(canvas+' [data-canvas-context]')+')?.dataset.canvasContextTarget==="video"')
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(canvas+' [data-canvas-context] [role=menuitem]')+')).filter(item=>!item.hidden).map(item=>item.textContent).join(",")==="删除"'),'a video context menu offers only delete'
        command('click',canvas+' [data-canvas-delete]');wait('document.querySelector('+json.dumps(ready)+').hidden');command('click',canvas+' [data-canvas-undo]');wait('!document.querySelector('+json.dumps(ready)+').hidden')
        command('scrollintoview',ready);command('focus',ready);command('press','Enter');before=evaluate('(()=>{const s=document.querySelector('+json.dumps(ready)+').style;return {x:parseFloat(s.left),y:parseFloat(s.top)}})()')
        point=evaluate('(()=>{const node=document.querySelector('+json.dumps(ready)+'),r=node.getBoundingClientRect();for(const fy of [.15,.85,.5,.3,.7])for(const fx of [.85,.15,.7,.3]){const x=Math.round(r.left+r.width*fx),y=Math.round(r.top+r.height*fy),hit=document.elementFromPoint(x,y);if(hit&&node.contains(hit)&&!hit.closest("[data-canvas-video-play]"))return {x,y}}return null})()')
        assert point,'the video has a visible draggable area not covered by another canvas object'
        command('mouse','move',str(point['x']),str(point['y']));command('mouse','down');command('mouse','move',str(point['x']+24),str(point['y']+12),'--duration','150','--steps','6')
        assert evaluate('document.querySelector('+json.dumps(canvas+' [data-canvas-transform]')+').hidden'),'dragging hides the video transform until the gesture ends'
        command('press','Escape');command('mouse','up')
        wait('parseFloat(document.querySelector('+json.dumps(ready)+').style.left)==='+str(before['x'])+' && document.querySelector('+json.dumps(ready)+').getAttribute("aria-pressed")==="true" && !document.querySelector('+json.dumps(canvas+' [data-canvas-transform]')+').hidden')
        command('mouse','move',str(point['x']),str(point['y']));command('mouse','down');command('mouse','move',str(point['x']+24),str(point['y']+12),'--duration','150','--steps','6');command('mouse','up')
        assert evaluate('parseFloat(document.querySelector('+json.dumps(ready)+').style.left)>'+str(before['x'])),'the video can be dragged within the canvas'
        command('click',canvas+' [data-canvas-undo]');wait('parseFloat(document.querySelector('+json.dumps(ready)+').style.left)==='+str(before['x']))
        close='aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]'
        command('click',close);wait('!document.querySelector('+json.dumps(canvas)+')');command('scrollintoview',gallery);command('click',gallery)
        wait('document.querySelector('+json.dumps(ready+' video')+')?.readyState>=1 && !document.querySelector('+json.dumps(ready)+').hidden')
        command('click',close);wait('!document.querySelector('+json.dumps(canvas)+')')
        evaluate("""(()=>{const data=STORE,item=data.tasks[0].contentStream.items.find(value=>value.id==='canvas-video-ready');item.canvas.shape.x+=30;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        command('scrollintoview',gallery);command('click',gallery);wait('parseFloat(document.querySelector('+json.dumps(ready)+')?.style.left)==='+str(before['x']+30))
        assert evaluate('document.querySelector('+json.dumps(canvas+' [data-canvas-redo]')+').disabled'),'a changed recorded video shape cannot restore stale canvas history'
        evaluate("""(()=>{const data=STORE;data.tasks[0].status='cancelled';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        command('scrollintoview',ready);command('focus',ready);command('press','Enter');wait('!document.querySelector('+json.dumps(tools)+').hidden && document.querySelector('+json.dumps(tools+' [data-canvas-video-delete]')+').disabled')
        assert evaluate('!document.querySelector('+json.dumps(tools+' [data-canvas-video-preview]')+').disabled'),'read-only history still permits viewing the recorded original'
        assert evaluate('document.querySelector('+json.dumps(canvas+' [data-canvas-transform]')+').hidden'),'read-only videos do not expose resize controls'
        point=evaluate('(()=>{const node=document.querySelector('+json.dumps(ready)+'),r=node.getBoundingClientRect();for(const fy of [.15,.85])for(const fx of [.85,.15]){const x=Math.round(r.left+r.width*fx),y=Math.round(r.top+r.height*fy),hit=document.elementFromPoint(x,y);if(hit&&node.contains(hit)&&!hit.closest("[data-canvas-video-play]"))return {x,y}}return null})()')
        assert point,'the read-only video remains reachable'
        command('mouse','move',str(point['x']),str(point['y']));command('mouse','down','right');command('mouse','up','right')
        wait('document.querySelector('+json.dumps(canvas+' [data-canvas-context]')+')?.dataset.canvasContextTarget==="video"')
        assert evaluate('document.querySelector('+json.dumps(canvas+' [data-canvas-delete]')+').disabled'),'read-only video cannot be removed from the context menu'
        command('press','Escape');wait('document.querySelector('+json.dumps(canvas+' [data-canvas-context]')+').hidden')
        command('focus',mixed_image);command('press','Enter');command('focus',ready);command('press','Shift+Enter')
        wait('document.querySelector('+json.dumps(mixed_image)+').getAttribute("aria-pressed")==="true" && document.querySelector('+json.dumps(ready)+').getAttribute("aria-pressed")==="true"')
        readonly_before=evaluate('(()=>{const a=document.querySelector('+json.dumps(mixed_image)+').style,b=document.querySelector('+json.dumps(ready)+').style;return {ax:parseFloat(a.left),bx:parseFloat(b.left)}})()')
        assert evaluate('document.querySelector('+json.dumps(transform)+').hidden'),'read-only mixed selection exposes no transform handles'
        command('focus',canvas+' .th-image-canvas-stage');command('press','ArrowRight');command('press','Delete')
        assert evaluate('!document.querySelector('+json.dumps(mixed_image)+').hidden && !document.querySelector('+json.dumps(ready)+').hidden && parseFloat(document.querySelector('+json.dumps(mixed_image)+').style.left)==='+str(readonly_before['ax'])+' && parseFloat(document.querySelector('+json.dumps(ready)+').style.left)==='+str(readonly_before['bx'])),'read-only mixed selection cannot be partially moved or deleted'
        no_overflow()
        check(client+' '+str(width)+' canvas videos keep explicit placement, local playback, selection, resizing, scoped visibility and reversible actions')


def verify_media_canvas_video_generator(command, evaluate, wait, desktop, mobile, no_overflow, check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,640)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地视频生成输入测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.status='succeeded';task.answer='本地演示';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;task.contentStream={schema:1,items:[{id:'video-generator-images',type:'image-generation',images:[{id:'video-ref-a',status:'succeeded',canvasShape:{x:0,y:0,width:180,height:120}},{id:'video-ref-b',status:'succeeded',canvasShape:{x:220,y:0,width:180,height:120}}]}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""".replace('STORE',STORE))
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        evaluate("""(()=>{const canvas=document.createElement('canvas');canvas.width=8;canvas.height=8;canvas.getContext('2d').fillRect(0,0,8,8);canvas.toBlob(blob=>{const transfer=new DataTransfer();window.__videoGeneratorFiles=['视频参考一.png','视频参考二.png'].map(name=>{const file=new File([blob],name,{type:'image/png'});transfer.items.add(file);return {name:file.name,type:file.type,size:file.size}});document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:transfer}))},'image/png');return true})()""")
        wait('!!document.querySelector(\'[aria-label="移除附件 视频参考二.png"]\')')
        capture_composer_files(evaluate,wait,client,'__videoGeneratorFiles')
        evaluate("""(()=>{const data=STORE;data.tasks[0].contentStream.items[0].images.forEach((image,index)=>image.file=window.__videoGeneratorFiles[index]);localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}))})()""".replace('STORE',STORE))
        gallery=turn+' [data-image-gallery-open]';command('scrollintoview',gallery);command('click',gallery)
        canvas='[data-testid=tool-detail][data-tool-id=video-generator-images] [data-testid=image-canvas]';form=canvas+' [data-canvas-video-generator]';trigger=canvas+' [data-canvas-generate-video]'
        wait('document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item] img')+').length===2 && [...document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item] img')+')].every(image=>image.naturalWidth)')
        command('scrollintoview',trigger);command('click',trigger);wait('!document.querySelector('+json.dumps(form)+').hidden')
        assert evaluate('document.querySelector('+json.dumps(form)+').textContent.includes("不会调用模型")'),'the video form explicitly identifies its local simulation'
        placeholder=canvas+' [data-canvas-video-placeholder]';wait('!!document.querySelector('+json.dumps(placeholder)+')')
        assert evaluate('(()=>{const n=document.querySelector('+json.dumps(placeholder)+');return n.getAttribute("aria-label").includes("本地模拟") && Math.abs(parseFloat(n.style.width)/parseFloat(n.style.height)-16/9)<.001})()'),'the draft placeholder is labelled and starts in landscape'
        command('press','Escape');wait('!document.querySelector('+json.dumps(placeholder)+')')
        assert evaluate('!'+STORE+'.tasks[0].contentStream.items.some(item=>item.type==="media-generation")'),'cancelling the draft creates no video event'
        command('scrollintoview',trigger);command('click',trigger);wait('!!document.querySelector('+json.dumps(placeholder)+')')
        menu=canvas+' [data-canvas-reference-owner=video]';add=form+' [data-canvas-reference-menu]'
        def open_references():
            command('scrollintoview',add)
            wait('(()=>{const n=document.querySelector('+json.dumps(add)+'),r=n?.getBoundingClientRect();if(!r)return false;const hit=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);return hit===n||n.contains(hit)})()')
            command('click',add);wait('!document.querySelector('+json.dumps(menu)+').hidden');command('click',menu+' [data-canvas-reference-choose]')
        command('fill',form+' [data-canvas-generate-prompt]','让票据缓慢旋转');open_references()
        wait('!!document.querySelector("dialog[open] [data-canvas-reference-option=video-ref-a]")')
        command('click','dialog[open] [data-canvas-reference-option=video-ref-a]');command('click','dialog[open] [data-canvas-reference-option=video-ref-b]');command('click','dialog[open] [data-canvas-reference-confirm]')
        wait('document.querySelectorAll('+json.dumps(form+' [data-canvas-reference-selected]')+').length===2')
        command('select',form+' [data-canvas-generate-model]','veo-3.1-generate-preview')
        assert evaluate('document.querySelector('+json.dumps(form+' [data-canvas-generate-submit]')+').disabled && document.querySelector('+json.dumps(form)+').textContent.includes("最多支持 1 张")'),'changing model applies its reference limit without discarding the draft'
        open_references();command('click','dialog[open] [data-canvas-reference-option=video-ref-b]');command('click','dialog[open] [data-canvas-reference-confirm]')
        command('select',form+' [data-canvas-video-resolution]','1080p');wait('document.querySelector('+json.dumps(form+' [data-canvas-video-duration]')+').value==="8"');command('select',form+' [data-canvas-video-aspect]','9:16')
        assert evaluate('(()=>{const n=document.querySelector('+json.dumps(placeholder)+');return Math.abs(parseFloat(n.style.height)/parseFloat(n.style.width)-16/9)<.001})()'),'changing aspect updates the draft shape'
        image_trigger=canvas+' [data-canvas-generate]';command('scrollintoview',image_trigger);command('click',image_trigger);wait('!document.querySelector('+json.dumps(canvas+' [data-canvas-generator]')+').hidden')
        assert evaluate('!document.querySelector('+json.dumps(placeholder)+')'),'switching to image input removes the temporary video shape'
        command('scrollintoview',trigger);command('click',trigger);wait('!document.querySelector('+json.dumps(form)+').hidden')
        assert evaluate('document.querySelector('+json.dumps(form+' [data-canvas-generate-prompt]')+').value==="让票据缓慢旋转" && document.querySelector('+json.dumps(form+' [data-canvas-video-duration]')+').value==="8"'),'switching input panels preserves the draft and valid settings'
        shape=evaluate('(()=>{const n=document.querySelector('+json.dumps(placeholder)+');return {x:parseFloat(n.style.left),y:parseFloat(n.style.top),width:parseFloat(n.style.width),height:parseFloat(n.style.height)}})()')
        submit=form+' [data-canvas-generate-submit]';command('scrollintoview',submit);command('click',submit)
        wait('document.querySelector('+json.dumps(form)+').hidden && '+STORE+'.tasks[0].contentStream.items.some(item=>item.type==="media-generation" && item.request?.simulated)')
        recorded=evaluate('(()=>{const item='+STORE+'.tasks[0].contentStream.items.find(item=>item.type==="media-generation" && item.request?.simulated);return {placeholder:!!document.querySelector('+json.dumps(placeholder)+'),shape:item.canvas.shape}})()')
        assert not recorded['placeholder'] and recorded['shape']==shape,'the temporary shape is removed and its exact geometry becomes the recorded simulation: '+str((shape,recorded))
        assert evaluate("""(()=>{const item=STORE.tasks[0].contentStream.items.find(value=>value.type==='media-generation'&&value.request?.simulated);return item.status==='failed'&&!item.file&&item.canvas.imageEventId==='video-generator-images'&&item.canvas.shape.height>item.canvas.shape.width&&item.request.model==='veo-3.1-generate-preview'&&item.request.resolution==='1080p'&&item.request.durationSeconds===8&&item.request.referenceIds.join()==='video-ref-a'})()""".replace('STORE',STORE)),'the model records the source, settings and local simulation without inventing a video'
        wait('document.querySelector('+json.dumps(canvas+' [data-canvas-video-id]')+')?.textContent.includes("未生成视频")')
        no_overflow();check(client+' '+str(width)+' video generation saves scoped references and settings as a labelled local event')


def verify_media_generation(command, evaluate, wait, desktop, mobile, no_overflow, check):
    click = role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,740)]:
        command('set', 'viewport', str(width), str(height))
        reset_desktop(desktop, click, wait)
        if client == 'mobile':
            mobile()
        command('fill', '[data-primary-editor=true]', '本地媒体生成组件测试')
        command('click', '[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        task_id = evaluate(f'{STORE}.tasks[0].id')
        evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.status='running';task.started=Date.now();task.answer='';task.answerDeliveryKind='progress';delete task.workTrace;delete task.answerContents;task.contentStream={schema:1,items:[{id:'video-event',type:'media-generation',generationId:'video-1',mediaType:'video',status:'running',model:'示例模型'},{id:'speech-event',type:'media-generation',generationId:'speech-1',mediaType:'speech',status:'failed'},{id:'music-event',type:'media-generation',generationId:'music-1',mediaType:'music',status:'truncated'},{id:'sound-event',type:'media-generation',generationId:'sound-1',mediaType:'sound',status:'succeeded',file:{id:'本地音效.wav:16044:0',name:'本地音效.wav',type:'audio/wav',size:16044}},{id:'empty-image-group',type:'image-generation',images:[]},{id:'image-group',type:'image-generation',images:[{id:'image-a',status:'succeeded'},{id:'image-b',status:'running'},{id:'image-c',status:'failed'},{id:'image-d',status:'stopped'}]},{id:'generation-wait',type:'question',question:{schema:1,id:'generation-wait',prompt:'请选择下一步',multiple:false,options:[{id:'continue',label:'继续'}]}}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""".replace('STORE', STORE))
        command('reload')
        turn='[data-turn-id="'+task_id+'"]'; toggle=turn+' [data-testid=progress-toggle]'
        wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        cards=turn+' [data-testid=media-generation]'
        wait('document.querySelectorAll('+json.dumps(cards)+').length===4')
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(cards)+')).map(node=>node.dataset.mediaType+":"+node.dataset.generationStatus).join(",")==="video:running,speech:failed,music:truncated,sound:succeeded"'),'each recorded media generation keeps its type and state'
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(cards)+')).every(node=>node.textContent.includes("本地模拟"))'),'the cards identify simulated data'
        images=turn+' [data-testid=image-generation]';wait('!!document.querySelector('+json.dumps(images)+')')
        assert evaluate('!document.querySelector('+json.dumps(turn+' [data-step-item-id=empty-image-group]')+')'),'an image group without recorded images renders no card'
        assert evaluate('document.querySelector('+json.dumps(images)+').textContent.includes("1/4") && document.querySelectorAll('+json.dumps(images+' [data-image-id]')+').length===2 && !!document.querySelector('+json.dumps(images+' [data-image-id=image-b]')+')'),'the compact card shows the completed and current image with real counts'
        gallery_button=images+' [data-image-gallery-open]';command('scrollintoview',gallery_button);command('focus',gallery_button);command('press','Enter')
        gallery='[data-testid=tool-detail][data-tool-id=image-group]';wait('document.querySelectorAll('+json.dumps(gallery+' [data-gallery-image]')+').length===4')
        assert evaluate('document.querySelector('+json.dumps(gallery+' [data-gallery-image=image-d] [data-image-id]')+').dataset.imageStatus==="stopped"'),'the image workspace exposes every recorded state'
        canvas=gallery+' [data-testid=image-canvas]';wait('!!document.querySelector('+json.dumps(canvas)+')')
        if client=='desktop':
            old_width=evaluate('document.querySelector('+json.dumps(canvas)+').getBoundingClientRect().width')
            command('click','[data-canvas-expand]');wait('document.querySelector("[data-reader-expanded=true]") && document.querySelector('+json.dumps(canvas)+').getBoundingClientRect().width>'+str(old_width))
            command('press','Escape');wait('!document.querySelector("[data-reader-expanded=true]") && !!document.querySelector('+json.dumps(canvas)+')')
        assert evaluate('!document.querySelector('+json.dumps(canvas+' [data-canvas-item]')+') && document.querySelector('+json.dumps(canvas)+').textContent.includes("暂无可在画布中打开的本地图片原件")'),'missing originals never become fake canvas images'
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]');wait('!document.querySelector('+json.dumps(gallery)+')')
        sound=turn+' [data-step-item-id=sound-event]'
        command('scrollintoview',sound);command('click',sound)
        wait("document.querySelector('[data-testid=media-preview]')?.textContent.includes('原文件未保留')")
        command('press','Escape');wait("!document.querySelector('[data-testid=media-preview]')")
        evaluate("""(()=>{const bytes=new ArrayBuffer(16044),view=new DataView(bytes),write=(at,text)=>[...text].forEach((char,index)=>view.setUint8(at+index,char.charCodeAt(0)));write(0,'RIFF');view.setUint32(4,16036,true);write(8,'WAVE');write(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,8000,true);view.setUint32(28,8000,true);view.setUint16(32,1,true);view.setUint16(34,8,true);write(36,'data');view.setUint32(40,16000,true);new Uint8Array(bytes,44).fill(128);const file=new File([bytes],'本地音效.wav',{type:'audio/wav',lastModified:0}),data=new DataTransfer();window.__generationFile={name:file.name,type:file.type,size:file.size};data.items.add(file);document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}));return true})()""")
        wait("!!document.querySelector('[aria-label=\"移除附件 本地音效.wav\"]')")
        capture_composer_files(evaluate,wait,client,'__generationFile')
        evaluate("""(()=>{const data=STORE,event=data.tasks[0].contentStream.items.find(item=>item.id==='sound-event');event.file=window.__generationFile;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}));return true})()""".replace('STORE', STORE))
        wait('document.querySelector('+json.dumps(sound)+')?.textContent.includes("本地音效.wav")')
        command('scrollintoview',sound);command('click',sound)
        wait("document.querySelector('[data-testid=media-player]')?.readyState>=1")
        command('click','[data-testid=media-toggle]');wait("!document.querySelector('[data-testid=media-player]').paused")
        command('press','Escape');wait("!document.querySelector('[data-testid=media-preview]')")
        evaluate("""(()=>{const canvas=document.createElement('canvas');canvas.width=8;canvas.height=8;canvas.getContext('2d').fillRect(0,0,8,8);canvas.toBlob(blob=>{const files=['本地图像.png','本地图像二.png'].map(name=>new File([blob],name,{type:'image/png'})),data=new DataTransfer();window.__generationImages=files.map(file=>({name:file.name,type:file.type,size:file.size}));files.forEach(file=>data.items.add(file));document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}))},'image/png');return true})()""")
        wait("!!document.querySelector('[aria-label=\"移除附件 本地图像.png\"]') && !!document.querySelector('[aria-label=\"移除附件 本地图像二.png\"]')")
        capture_composer_files(evaluate,wait,client,'__generationImages')
        evaluate("""(()=>{const data=STORE,event=data.tasks[0].contentStream.items.find(item=>item.id==='image-group');event.images[0].file=window.__generationImages[0];event.images.push({id:'image-e',status:'succeeded',file:window.__generationImages[1]});localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',storageArea:localStorage}));return true})()""".replace('STORE', STORE))
        image=images+' [data-image-id=image-a]';wait('document.querySelector('+json.dumps(image+' img')+')?.naturalWidth===8')
        command('scrollintoview',gallery_button);command('click',gallery_button);wait('!!document.querySelector('+json.dumps(gallery+' [data-gallery-image=image-a]')+')')
        wait('document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item]')+').length===2 && Array.from(document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item] img')+')).every(img=>img.naturalWidth===8)')
        assert evaluate('document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item][aria-pressed=true]')+').length===2'),'all available originals start selected'
        stage=canvas+' .th-image-canvas-stage';command('scrollintoview',stage)
        wait('!document.querySelector('+json.dumps(canvas+' [data-canvas-group-tools]')+').hidden')
        with tempfile.TemporaryDirectory(prefix='team-harness-canvas-archive-') as directory:
            destination=Path(directory)/'images.zip';command('download',canvas+' [data-canvas-download-images]',str(destination))
            with zipfile.ZipFile(destination) as archive:
                assert archive.namelist()==['本地图像.png','本地图像二.png'] and all(archive.read(name).startswith(b'\x89PNG\r\n\x1a\n') for name in archive.namelist()),'the archive contains both real local PNG originals'
        assert evaluate('document.querySelector('+json.dumps(canvas+' [data-canvas-group-tools]')+').hidden && document.activeElement.matches('+json.dumps(stage)+')'),'downloading clears selection and returns focus to the canvas'
        command('press','Control+A');wait('document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item][aria-pressed=true]')+').length===2')
        points=evaluate('(()=>{const s=document.querySelector('+json.dumps(stage)+').getBoundingClientRect(),a=document.querySelector('+json.dumps(canvas+' [data-canvas-item=image-a]')+').getBoundingClientRect();return {sx:Math.round(s.left+5),sy:Math.round(s.top+5),ex:Math.round(s.right-5),ey:Math.round(s.bottom-5),firstX:Math.round((a.left+a.right)/2),firstY:Math.round((a.top+a.bottom)/2)}})()')
        command('mouse','move',str(points['sx']),str(points['sy']));command('mouse','down');command('mouse','move',str(points['firstX']),str(points['firstY']),'--duration','150','--steps','6')
        assert evaluate('!document.querySelector('+json.dumps(canvas+' [data-canvas-brush]')+').hidden && document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item][aria-pressed=true]')+').length===1'),'brush selection updates while dragging'
        command('mouse','up');assert evaluate('document.querySelector('+json.dumps(canvas+' [data-canvas-brush]')+').hidden && document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item][aria-pressed=true]')+').length===1'),'brush selection remains after release'
        command('mouse','move',str(points['ex']),str(points['ey']));command('mouse','down');command('mouse','move',str(points['sx']),str(points['sy']),'--duration','150','--steps','6');command('mouse','up')
        assert evaluate('document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item][aria-pressed=true]')+').length===2'),'reverse dragging selects intersecting images'
        command('mouse','move',str(points['sx']),str(points['sy']));command('mouse','down');command('mouse','move',str(points['firstX']),str(points['firstY']),'--duration','150','--steps','6');command('press','Escape');command('mouse','up')
        assert evaluate('document.querySelector('+json.dumps(canvas+' [data-canvas-brush]')+').hidden && document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item][aria-pressed=true]')+').length===2'),'Escape cancels the selection and restores the previous selection'
        item=canvas+' [data-canvas-item=image-a]';command('scrollintoview',item);command('click',item)
        wait('document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item][aria-pressed=true]')+').length===1')
        assert evaluate('document.querySelector('+json.dumps(canvas+' [data-canvas-image-info]')+').textContent.includes("本地图像.png") && document.querySelector('+json.dumps(canvas+' [data-canvas-image-info]')+').textContent.includes("8 × 8")'),'the selected image exposes its name and original resolution'
        command('scrollintoview',canvas+' [data-canvas-zoom]');command('click',canvas+' [data-canvas-zoom]');command('click',canvas+' [data-canvas-fit-selection]')
        before=evaluate('(()=>{const s=document.querySelector('+json.dumps(item)+').style;return {x:parseFloat(s.left),right:parseFloat(s.left)+parseFloat(s.width)}})()');top_left=canvas+' [data-canvas-resize=top-left]'
        command('scrollintoview',top_left);command('focus',top_left);command('press','ArrowLeft')
        assert evaluate('(()=>{const s=document.querySelector('+json.dumps(item)+').style,x=parseFloat(s.left),right=x+parseFloat(s.width);return x<'+str(before['x'])+' && Math.abs(right-'+str(before['right'])+')<0.001})()'),'the top-left handle moves its own corner while keeping the opposite corner fixed'
        command('click',canvas+' [data-canvas-undo]');wait('parseFloat(document.querySelector('+json.dumps(item)+').style.left)==='+str(before['x']))
        resize=canvas+' [data-canvas-resize=bottom-right]';original_size=evaluate('parseFloat(document.querySelector('+json.dumps(item)+').style.width)')
        point=evaluate('(()=>{const r=document.querySelector('+json.dumps(resize)+').getBoundingClientRect();return {x:Math.round((r.left+r.right)/2),y:Math.round((r.top+r.bottom)/2)}})()')
        command('mouse','move',str(point['x']),str(point['y']));command('mouse','down');command('mouse','move',str(point['x']-20),str(point['y']-20),'--duration','150','--steps','6');command('mouse','up')
        resized=evaluate('parseFloat(document.querySelector('+json.dumps(item)+').style.width)');assert resized<original_size,'the resize handle changes the selected image'
        command('click',canvas+' [data-canvas-undo]');wait('parseFloat(document.querySelector('+json.dumps(item)+').style.width)==='+str(original_size))
        command('click',canvas+' [data-canvas-redo]');wait('Math.abs(parseFloat(document.querySelector('+json.dumps(item)+').style.width)-'+str(resized)+')<.001')
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]');wait('!document.querySelector('+json.dumps(gallery)+')')
        command('scrollintoview',gallery_button);command('click',gallery_button);wait('Math.abs(parseFloat(document.querySelector('+json.dumps(item)+')?.style.width)-'+str(resized)+')<.001')
        command('scrollintoview',canvas+' [data-canvas-undo]');command('click',canvas+' [data-canvas-undo]');wait('parseFloat(document.querySelector('+json.dumps(item)+').style.width)==='+str(original_size))
        before=evaluate('parseInt(document.querySelector('+json.dumps(canvas+' [data-canvas-zoom]')+').textContent)');command('click',canvas+' [data-canvas-zoom-in]')
        wait('parseInt(document.querySelector('+json.dumps(canvas+' [data-canvas-zoom]')+').textContent)>'+str(before))
        command('click',canvas+' [data-canvas-zoom]');command('click',canvas+' [data-canvas-zoom-reset]');wait('document.querySelector('+json.dumps(canvas+' [data-canvas-zoom]')+').textContent==="100%"')
        command('focus',canvas+' .th-image-canvas-stage');command('press','Control+A');wait('document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item][aria-pressed=true]')+').length===2')
        command('click',canvas+' [data-canvas-zoom]');command('click',canvas+' [data-canvas-fit]')
        widths=evaluate('Array.from(document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item]')+')).map(node=>parseFloat(node.style.width))')
        point=evaluate('(()=>{const r=document.querySelector('+json.dumps(resize)+').getBoundingClientRect();return {x:Math.round((r.left+r.right)/2),y:Math.round((r.top+r.bottom)/2)}})()')
        command('mouse','move',str(point['x']),str(point['y']));command('mouse','down');command('mouse','move',str(point['x']-10),str(point['y']-15),'--duration','150','--steps','6');command('mouse','up')
        scaled=evaluate('Array.from(document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item]')+')).map(node=>parseFloat(node.style.width))')
        assert scaled[0]<widths[0] and scaled[1]<widths[1] and abs(scaled[0]/widths[0]-scaled[1]/widths[1])<.001,'group resizing preserves the relative scale'
        command('click',canvas+' [data-canvas-undo]');wait('JSON.stringify(Array.from(document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item]')+')).map(node=>parseFloat(node.style.width)))==='+json.dumps(json.dumps(widths,separators=(',',':'))))
        positions='Array.from(document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item]')+')).map(node=>node.style.top)'
        original=evaluate(positions);assert original[0]!=original[1],'the original images occupy distinct positions'
        align=canvas+' [data-canvas-align]';command('scrollintoview',align);command('select',align,'top')
        wait('new Set('+positions+').size===1')
        undo=canvas+' [data-canvas-undo]';redo=canvas+' [data-canvas-redo]';command('scrollintoview',undo);command('click',undo)
        wait('JSON.stringify('+positions+')==='+json.dumps(json.dumps(original,separators=(',',':'))))
        command('scrollintoview',redo);command('click',redo);wait('new Set('+positions+').size===1')
        command('scrollintoview',undo);command('click',undo);wait('JSON.stringify('+positions+')==='+json.dumps(json.dumps(original,separators=(',',':'))))
        command('scrollintoview',item);command('click',item)
        command('scrollintoview',canvas+' [data-canvas-zoom]');command('click',canvas+' [data-canvas-zoom]');command('click',canvas+' [data-canvas-fit-selection]')
        point=evaluate('(()=>{const r=document.querySelector('+json.dumps(item)+').getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}})()')
        old_x=evaluate('parseFloat(document.querySelector('+json.dumps(item)+').style.left)')
        evaluate('(()=>{const stage=document.querySelector('+json.dumps(canvas+' .th-image-canvas-stage')+');window.__canvasPointerTrace=[];for(const type of ["pointerdown","pointermove","pointerup","pointercancel","dragstart"])stage.addEventListener(type,event=>window.__canvasPointerTrace.push({type,target:event.target.tagName,x:event.clientX,y:event.clientY,button:event.button}),true)})()')
        command('mouse','move',str(point['x']),str(point['y']));command('mouse','down');command('mouse','move',str(point['x']+20),str(point['y']+12),'--duration','150','--steps','6')
        assert evaluate('document.querySelector('+json.dumps(canvas+' [data-canvas-transform]')+').hidden'),'the selection frame is hidden while dragging an image'
        command('mouse','up')
        if not evaluate('parseFloat(document.querySelector('+json.dumps(item)+').style.left)>'+str(old_x)):
            raise AssertionError('canvas drag did not move the image: '+json.dumps(evaluate('window.__canvasPointerTrace'),ensure_ascii=False))
        moved_x=evaluate('parseFloat(document.querySelector('+json.dumps(item)+').style.left)')
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]');wait('!document.querySelector('+json.dumps(gallery)+')')
        command('scrollintoview',gallery_button);command('click',gallery_button);wait('parseFloat(document.querySelector('+json.dumps(item)+')?.style.left)==='+str(moved_x))
        command('scrollintoview',undo);command('click',undo);wait('parseFloat(document.querySelector('+json.dumps(item)+').style.left)==='+str(old_x))
        comment_tool=canvas+' [data-canvas-comment-tool]';command('scrollintoview',comment_tool);command('click',comment_tool)
        command('scrollintoview',item);command('click',item);editor=canvas+' [data-canvas-comment-editor] textarea';wait('!!document.querySelector('+json.dumps(editor)+')')
        command('fill',editor,'请调整票据图片布局')
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]');wait('!document.querySelector('+json.dumps(gallery)+')')
        command('scrollintoview',gallery_button);command('click',gallery_button);wait('document.querySelector('+json.dumps(editor)+')?.value==="请调整票据图片布局"')
        command('press','Enter');wait('document.querySelectorAll('+json.dumps(canvas+' [data-canvas-comment]')+').length===1')
        select_tool=canvas+' [data-canvas-select]';command('scrollintoview',select_tool);command('click',select_tool);dialog=canvas+' [data-canvas-comment-dialog]';wait('!!document.querySelector('+json.dumps(dialog)+')')
        command('click',dialog+' [data-canvas-comment-apply]');wait('!document.querySelector('+json.dumps(dialog)+') && document.querySelector('+json.dumps(canvas)+').textContent.includes("本地模拟：未调用服务，批注已清除，图片没有被修改")')
        command('click',item)
        command('scrollintoview',canvas+' [data-canvas-zoom]');command('click',canvas+' [data-canvas-zoom]');command('click',canvas+' [data-canvas-fit-selection]');command('scrollintoview',comment_tool);command('click',comment_tool)
        points=evaluate('(()=>{const r=document.querySelector('+json.dumps(item)+').getBoundingClientRect();return {sx:Math.round(r.left+r.width*.25),sy:Math.round(r.top+r.height*.25),ex:Math.round(r.left+r.width*.75),ey:Math.round(r.top+r.height*.75)}})()')
        command('mouse','move',str(points['sx']),str(points['sy']));command('mouse','down');command('mouse','move',str(points['ex']),str(points['ey']),'--duration','150','--steps','6')
        assert evaluate('!document.querySelector('+json.dumps(canvas+' [data-canvas-brush]')+').hidden'),'a dragged comment exposes its selected area'
        command('mouse','up');wait('!!document.querySelector('+json.dumps(editor)+')');command('fill',editor,'调整这一片区域')
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]');wait('!document.querySelector('+json.dumps(gallery)+')')
        command('scrollintoview',gallery_button);command('click',gallery_button);wait('document.querySelector('+json.dumps(editor)+')?.value==="调整这一片区域"')
        command('press','Enter');region=canvas+' [data-canvas-comment-region]';wait('!!document.querySelector('+json.dumps(region)+')')
        assert evaluate('(()=>{const a=document.querySelector('+json.dumps(item)+').getBoundingClientRect(),r=document.querySelector('+json.dumps(region)+').getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=a.left-1&&r.right<=a.right+1&&r.top>=a.top-1&&r.bottom<=a.bottom+1})()'),'comment area remains attached to the image after reopening'
        command('scrollintoview',select_tool);command('click',select_tool);wait('!!document.querySelector('+json.dumps(dialog)+')');command('click',dialog+' [data-canvas-comment-discard]');wait('!document.querySelector('+json.dumps(region)+')')
        command('scrollintoview',item);command('click',item)
        if client=='desktop':
            point=evaluate('(()=>{const r=document.querySelector('+json.dumps(item)+').getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}})()')
            command('mouse','move',str(point['x']),str(point['y']));command('mouse','down','right');command('mouse','up','right')
            wait('!document.querySelector('+json.dumps(canvas+' [data-canvas-context]')+').hidden')
            command('click',canvas+' [data-canvas-delete]');assert evaluate('document.querySelector('+json.dumps(item)+').hidden'),'delete removes the selected shape locally'
            command('click','aside[data-open=true] header [aria-label=关闭]');wait('!document.querySelector('+json.dumps(gallery)+')')
            command('scrollintoview',gallery_button);command('click',gallery_button);wait('document.querySelector('+json.dumps(item)+')?.hidden===true')
            command('scrollintoview',undo);command('click',undo);wait('document.querySelector('+json.dumps(item)+')?.hidden===false')
            command('scrollintoview',item);command('click',item);point=evaluate('(()=>{const r=document.querySelector('+json.dumps(item)+').getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}})()')
            command('mouse','move',str(point['x']),str(point['y']));command('mouse','down','right');command('mouse','up','right')
            wait('!document.querySelector('+json.dumps(canvas+' [data-canvas-context]')+').hidden')
            assert evaluate('Array.from(document.querySelectorAll('+json.dumps(canvas+' [data-canvas-context] [role=menuitem]')+')).filter(item=>!item.hidden).map(item=>item.textContent).join(",")==="复制图片,剪切,删除"'),'the image context menu exposes copy, cut and delete'
            command('press','Escape');wait('document.querySelector('+json.dumps(canvas+' [data-canvas-context]')+').hidden')
            with tempfile.TemporaryDirectory(prefix='team-harness-canvas-download-') as directory:
                destination=Path(directory)/'original.png';command('download',canvas+' [data-canvas-image-download]',str(destination))
                assert destination.read_bytes().startswith(b'\x89PNG\r\n\x1a\n'),'canvas downloads actual local PNG bytes'
            command('scrollintoview',comment_tool);command('click',comment_tool)
            result=evaluate("""(()=>{const stage=document.querySelector(STAGE),item=document.querySelector(ITEM),r=item.getBoundingClientRect();stage.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left-5,clientY:r.top-5}));if(stage.querySelector('[data-canvas-comment-editor]'))return 'background accepted';for(let i=0;i<10;i++){item.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+10+i,clientY:r.top+10+i}));const input=stage.querySelector('[data-canvas-comment-editor] textarea');if(!input)return 'editor missing '+i;input.value='批注 '+i;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))}item.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+20,clientY:r.top+20}));return stage.querySelectorAll('[data-canvas-comment]').length===10&&!stage.querySelector('[data-canvas-comment-editor]')&&stage.parentElement.textContent.includes('最多添加 10 条批注')?'ok':'limit failed'})()""".replace('STAGE',json.dumps(canvas+' .th-image-canvas-stage')).replace('ITEM',json.dumps(item)))
            assert result=='ok','comments require an image and stop at ten: '+str(result)
            point=evaluate('(()=>{const nodes=[...document.querySelectorAll('+json.dumps(canvas+' [data-canvas-comment]')+')].reverse();for(const node of nodes){const r=node.getBoundingClientRect(),x=Math.round((r.left+r.right)/2),y=Math.round((r.top+r.bottom)/2);if(document.elementFromPoint(x,y)===node)return {x,y}}return null})()')
            assert point,'a comment marker must be reachable for its context menu'
            command('mouse','move',str(point['x']),str(point['y']));command('mouse','down','right');command('mouse','up','right')
            wait('document.querySelector('+json.dumps(canvas+' [data-canvas-context]')+')?.dataset.canvasContextTarget==="comment"');command('click',canvas+' [data-canvas-delete]')
            wait('document.querySelectorAll('+json.dumps(canvas+' [data-canvas-comment]')+').length===9')
            command('scrollintoview',select_tool);command('click',select_tool);wait('!!document.querySelector('+json.dumps(dialog)+')');command('click',dialog+' [data-canvas-comment-discard]')
            result=evaluate("""(()=>{const stage=document.querySelector(STAGE),task=STORE.tasks[0],scope=JSON.stringify([task.conversationId||task.id,task.id,task.attempt,'image-group']),before=stage.querySelectorAll('[data-canvas-item]').length;function paste(value){const data={type:'team-harness-canvas',version:1,scope:value,shapes:[{sourceId:'image-a',x:0,y:0,width:180,height:180}]},transfer=new DataTransfer();transfer.setData('text/html','<div data-team-harness-canvas="'+encodeURIComponent(JSON.stringify(data))+'"></div>');stage.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:transfer}))}paste('another-task');if(stage.querySelectorAll('[data-canvas-item]').length!==before)return 'cross-scope accepted';paste(scope);return stage.querySelectorAll('[data-canvas-item]').length===before+1?'ok':'matching scope rejected'})()""".replace('STAGE',json.dumps(canvas+' .th-image-canvas-stage')).replace('STORE',STORE))
            assert result=='ok','canvas paste validates the task scope and local source: '+str(result)
            command('focus',canvas+' .th-image-canvas-stage');command('press','Control+Z');wait('document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item]:not([hidden])')+').length===2')
            count=evaluate('document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item]')+').length');command('press','Control+A');command('press','Control+D')
            wait('document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item]')+').length==='+str(count+2));command('scrollintoview',undo);command('click',undo)
            wait('document.querySelectorAll('+json.dumps(canvas+' [data-canvas-item]:not([hidden])')+').length===2')
            settings_button=canvas+' [data-canvas-settings]';preference=canvas+' [data-canvas-preference=wheelZoom]'
            command('scrollintoview',settings_button);command('click',settings_button);command('click',canvas+' [data-canvas-shortcuts]')
            old_setting=evaluate('document.querySelector('+json.dumps(preference)+').checked');command('click',preference);wait('document.querySelector('+json.dumps(preference)+').checked==='+str(not old_setting).lower());command('press','Escape')
            command('scrollintoview',settings_button);command('click',settings_button);command('click',canvas+' [data-canvas-shortcuts]');assert evaluate('document.querySelector('+json.dumps(preference)+').checked') is (not old_setting),'canvas setting survives reopening'
            command('click',preference);command('press','Escape')
            stage=canvas+' .th-image-canvas-stage';point=evaluate('(()=>{const r=document.querySelector('+json.dumps(stage)+').getBoundingClientRect();return {x:Math.round(r.left+5),y:Math.round(r.top+5)}})()');world=canvas+' .th-image-canvas-world'
            previous=evaluate('document.querySelector('+json.dumps(world)+').style.transform');command('mouse','move',str(point['x']),str(point['y']));command('mouse','down','right');command('mouse','move',str(point['x']+18),str(point['y']+12),'--duration','150','--steps','6');command('mouse','up','right')
            assert evaluate('document.querySelector('+json.dumps(world)+').style.transform')!=previous and evaluate('document.querySelector('+json.dumps(canvas+' [data-canvas-context]')+').hidden'),'right dragging pans without leaving a menu open'
            command('scrollintoview',item);command('click',item)
        command('scrollintoview',canvas+' [data-canvas-open]');command('click',canvas+' [data-canvas-open]')
        wait("document.querySelector('[data-testid=canvas-image-preview] img')?.naturalWidth===8")
        command('press','Escape');wait("!document.querySelector('[data-testid=canvas-image-preview]')")
        wait('!!document.querySelector('+json.dumps(canvas)+')')
        assert evaluate('document.activeElement===document.querySelector('+json.dumps(canvas+' [data-canvas-open]')+')'),'closing a canvas preview returns focus to its opener'
        with tempfile.TemporaryDirectory(prefix='team-harness-canvas-upload-') as directory:
            local=Path(directory)/'canvas-local.png';local.write_bytes(b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jM1sAAAAASUVORK5CYII='))
            invalid=Path(directory)/'invalid.svg';invalid.write_text('<svg xmlns="http://www.w3.org/2000/svg"/>')
            upload=canvas+' [data-canvas-item^="canvas-upload:"]';command('upload',canvas+' [data-canvas-upload-input]',str(local));wait('document.querySelector('+json.dumps(upload+' img')+')?.naturalWidth===1')
            assert evaluate('document.querySelector('+json.dumps(image+' img')+')?.naturalWidth===8'),'canvas uploads do not evict existing composer originals'
            command('scrollintoview',canvas+' [data-canvas-zoom]');command('click',canvas+' [data-canvas-zoom]');command('click',canvas+' [data-canvas-fit-selection]')
            command('scrollintoview',undo);command('click',undo);wait('document.querySelector('+json.dumps(upload)+')?.hidden===true')
            command('scrollintoview',redo);command('click',redo);wait('document.querySelector('+json.dumps(upload)+')?.hidden===false')
            command('scrollintoview',upload);command('click',upload);command('scrollintoview',canvas+' [data-canvas-open]');command('click',canvas+' [data-canvas-open]')
            wait("document.querySelector('[data-testid=canvas-image-preview] img')?.naturalWidth===1");command('press','Escape');wait("!document.querySelector('[data-testid=canvas-image-preview]') && !!document.querySelector("+json.dumps(canvas)+")")
            command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]');wait('!document.querySelector('+json.dumps(gallery)+')')
            command('scrollintoview',gallery_button);command('click',gallery_button);wait('document.querySelector('+json.dumps(upload+' img')+')?.naturalWidth===1')
            command('upload',canvas+' [data-canvas-upload-input]',str(invalid));assert evaluate('document.querySelector('+json.dumps(canvas)+').textContent.includes("仅支持 PNG")'),'unsupported image types are rejected'
        evaluate("""(()=>{const data=STORE,task=data.tasks[0],event=task.contentStream.items.find(item=>item.id==='video-event');event.status='succeeded';event.file={id:'video-file',name:'示例视频.mp4',type:'video/mp4',size:20};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""".replace('STORE', STORE))
        command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        video=turn+' [data-step-item-id=video-event]'
        wait('document.querySelector('+json.dumps(video)+')?.dataset.generationStatus==="succeeded"')
        assert evaluate('document.querySelectorAll('+json.dumps(cards)+').length===4 && document.querySelector('+json.dumps(video)+').textContent.includes("示例视频.mp4")'),'completion updates the original card without a duplicate'
        assert evaluate('document.querySelector('+json.dumps(image)+')?.title==="本地图像.png" && !document.querySelector('+json.dumps(image+' img')+')'),'refresh preserves recorded image metadata without pretending to retain the original bytes'
        command('scrollintoview',gallery_button);command('click',gallery_button);wait('!!document.querySelector('+json.dumps(canvas)+')')
        assert evaluate('!document.querySelector('+json.dumps(canvas+' [data-canvas-item]')+')'),'refresh does not invent local image bytes'
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]');wait('!document.querySelector('+json.dumps(gallery)+')')
        command('scrollintoview',video);command('click',video)
        wait("document.querySelector('[data-testid=media-preview]')?.dataset.kind==='video'")
        command('press','Escape');wait("!document.querySelector('[data-testid=media-preview]')")
        no_overflow()
        check(client+' '+str(width)+' media and image generation preserve recorded states, canvas selection, zoom, layout, drag history, local comments, files and matching readers')


def verify_media_canvas_marks(command, evaluate, wait, desktop, mobile, no_overflow, check):
    """Real local image -> canvas mark -> composer -> persisted follow-up, on both clients."""
    from verify_image_annotation import png
    click=role_clicker(command)
    with tempfile.TemporaryDirectory(prefix='team-canvas-marks-') as directory:
        for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,700)]:
            command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
            if client=='mobile':mobile()
            command('fill','[data-primary-editor=true]','本地画布标记测试');command('click','[data-testid=composer-send]')
            wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
            evaluate("""(()=>{const data=STORE,task=data.tasks[0];delete task.workTrace;task.contentStream={schema:1,items:[{id:'mark-images',type:'image-generation',images:[{id:'waiting-image',status:'running'}]}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""".replace('STORE',STORE))
            command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
            if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
                command('scrollintoview',toggle);command('click',toggle)
            gallery=turn+' [data-image-gallery-open]';command('scrollintoview',gallery);command('click',gallery)
            canvas='[data-testid=tool-detail][data-tool-id=mark-images] [data-testid=image-canvas]';wait('!!document.querySelector('+json.dumps(canvas)+')')
            local=Path(directory)/'票据.png';local.write_bytes(b64decode(png(80,120,160,120,80).split(',',1)[1]))
            command('upload',canvas+' [data-canvas-upload-input]',str(local))
            image=canvas+' [data-canvas-item^="canvas-upload:"]';wait('document.querySelector('+json.dumps(image+' img')+')?.naturalWidth===120')
            command('focus',canvas+' .th-image-canvas-stage')
            if evaluate('document.querySelector('+json.dumps(image)+').getAttribute("aria-pressed")==="true"'):command('press','Escape')
            mark_tool=canvas+' [data-canvas-mark-tool]';wait('!document.querySelector('+json.dumps(mark_tool)+').disabled');command('scrollintoview',mark_tool);command('click',mark_tool)
            def image_point(fx,fy):
                return evaluate('(()=>{const r=document.querySelector('+json.dumps(image)+').getBoundingClientRect();return {x:Math.round(r.x+r.width*'+str(fx)+'),y:Math.round(r.y+r.height*'+str(fy)+')}})()')
            first=image_point(.25,.25);command('mouse','move',str(first['x']),str(first['y']));wait('document.querySelector('+json.dumps(image)+').matches(":hover")');assert evaluate('(()=>{const style=getComputedStyle(document.querySelector('+json.dumps(image)+'));return style.outlineStyle==="solid" && style.outlineColor==="rgb(0, 129, 242)" && parseFloat(style.outlineWidth)>0})()'),'mark mode shows the unselected image hover border';command('mouse','down');command('mouse','up')
            badge=canvas+' [data-canvas-mark-id]';chip='[data-primary-editor=true] .th-editor-canvas-mark'
            wait('document.querySelectorAll('+json.dumps(badge)+').length===1 && document.querySelector('+json.dumps(chip+' img')+')?.naturalWidth>0')
            assert evaluate('document.querySelector('+json.dumps(chip)+').getAttribute("aria-label").includes("图片标记 1")'),'the editor displays the image reference and its number'
            original_id=evaluate('document.querySelector('+json.dumps(chip)+').dataset.canvasMark')
            point=evaluate('(()=>{const node=document.querySelector('+json.dumps(badge)+'),r=node.getBoundingClientRect(),x=Math.round((r.left+r.right)/2),y=Math.round((r.top+r.bottom)/2);return {x,y,reachable:document.elementFromPoint(x,y)===node}})()')
            assert point['reachable'],'the mark must be reachable for its context menu'
            command('mouse','move',str(point['x']),str(point['y']));command('mouse','down','right');command('mouse','up','right')
            wait('document.querySelector('+json.dumps(canvas+' [data-canvas-context]')+')?.dataset.canvasContextTarget==="mark"');command('click',canvas+' [data-canvas-delete]')
            wait('document.querySelectorAll('+json.dumps(badge)+').length===0 && document.querySelectorAll('+json.dumps(chip)+').length===0')
            if client=='mobile':
                command('click','.mobile-preview .preview-head [aria-label=关闭]');wait('!document.querySelector('+json.dumps(canvas)+')')
            command('focus','[data-primary-editor=true]');command('press','Control+z');wait('document.querySelector('+json.dumps(chip)+')?.dataset.canvasMark==='+json.dumps(original_id))
            if client=='mobile':
                command('scrollintoview',gallery);command('click',gallery);wait('!!document.querySelector('+json.dumps(canvas)+')')
                wait('document.querySelector('+json.dumps(image+' img')+')?.naturalWidth===120')
                command('scrollintoview',mark_tool);command('click',mark_tool)
            wait('!!document.querySelector('+json.dumps(badge)+')')
            command('click',badge);wait('document.querySelectorAll('+json.dumps(badge)+').length===0 && document.querySelectorAll('+json.dumps(chip)+').length===0')
            start=image_point(.35,.35);end=image_point(.7,.7);command('mouse','move',str(start['x']),str(start['y']));command('mouse','down');command('mouse','move',str(end['x']),str(end['y']),'--duration','150','--steps','6');command('mouse','up')
            wait('document.querySelectorAll('+json.dumps(badge)+').length===1 && !!document.querySelector('+json.dumps(canvas+' [data-canvas-mark-region]')+')')
            replacement_id=evaluate('document.querySelector('+json.dumps(chip)+').dataset.canvasMark');assert replacement_id!=original_id
            command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
            wait('!document.querySelector('+json.dumps(canvas)+') && !!document.querySelector('+json.dumps(chip+' img')+')')
            command('focus','[data-primary-editor=true]');command('press','Control+z');wait('document.querySelectorAll('+json.dumps(chip)+').length===0')
            command('press','Control+z');wait('document.querySelector('+json.dumps(chip)+')?.dataset.canvasMark==='+json.dumps(original_id)+' && document.querySelector('+json.dumps(chip+' img')+')?.naturalWidth>0')
            command('press','Control+Shift+z');wait('document.querySelectorAll('+json.dumps(chip)+').length===0')
            command('press','Control+Shift+z');wait('document.querySelector('+json.dumps(chip)+')?.dataset.canvasMark==='+json.dumps(replacement_id)+' && document.querySelector('+json.dumps(chip+' img')+')?.naturalWidth>0')
            command('reload');wait('document.querySelector('+json.dumps(chip+' img')+')?.naturalWidth>0')
            command('click','[data-testid=composer-send]')
            wait('(()=>{const task='+STORE+'.tasks.find(item=>item.parentTaskId==='+json.dumps(task_id)+');return task?.inlineContents?.parts.some(part=>part.kind==="image-annotation")})()')
            sent=evaluate('(()=>{const task='+STORE+'.tasks.find(item=>item.parentTaskId==='+json.dumps(task_id)+');return {prompt:task.prompt,parts:task.inlineContents.parts}})()')
            annotation=next(part for part in sent['parts'] if part['kind']=='image-annotation')
            assert annotation['simulated'] and annotation['bounds']['width']>0 and annotation['image'].startswith('data:image/jpeg;base64,') and annotation['name'] in sent['prompt'],'the sent content retains a bounded real local reference'
            wait('!!document.querySelector(\'[data-inline-kind="image-annotation"]\')');no_overflow()
            check(client+' '+str(width)+': create, delete, replace, undo/redo, restore and send a local image reference')
