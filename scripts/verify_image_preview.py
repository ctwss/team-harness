"""The shared local image reader owns zoom, drag, pinch and source failure."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_image_preview(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,700)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','查看本地图片')
        evaluate("""(()=>{const items=new DataTransfer(),canvas=document.createElement('canvas');canvas.width=480;canvas.height=300;const ctx=canvas.getContext('2d');ctx.fillStyle='#168';ctx.fillRect(0,0,480,300);items.items.add(new File([Uint8Array.from(atob(canvas.toDataURL('image/png').split(',')[1]),c=>c.charCodeAt(0))],'手势.png',{type:'image/png'}));items.items.add(new File(['invalid'],'损坏.png',{type:'image/png'}));document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:items}));return true})()""")
        wait("!!document.querySelector('[aria-label=\"移除附件 手势.png\"]')");command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task=evaluate(f'{STORE}.tasks[0].id')
        gallery='[data-turn-id="'+task+'"] [data-testid=message-attachments]';valid=gallery+' [title="手势.png"]';bad=gallery+' [title="损坏.png"]'
        wait('document.querySelector('+json.dumps(valid+' img')+')?.naturalWidth===480');command('scrollintoview',valid);command('click',valid)
        viewer='[data-testid=image-preview]';canvas=viewer+' .th-image-preview-canvas';image=viewer+' img'
        wait('document.querySelector('+json.dumps(image)+')?.naturalWidth===480 && !document.querySelector('+json.dumps(viewer+' [aria-label="放大图片"]')+').disabled')
        command('click',viewer+' [aria-label="放大图片"]');wait('document.querySelector('+json.dumps(viewer)+').textContent.includes("125%")')
        evaluate("""(()=>{const c=document.querySelector('.th-image-preview-canvas'),r=c.getBoundingClientRect();c.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:-120,clientX:r.left+r.width*.75,clientY:r.top+r.height*.5}));return true})()""")
        wait('parseInt(document.querySelector('+json.dumps(viewer)+').textContent.match(/(\\d+)%/)[1])>125')
        before=evaluate('getComputedStyle(document.querySelector('+json.dumps(image)+')).transform')
        evaluate("""(()=>{const c=document.querySelector('.th-image-preview-canvas'),r=c.getBoundingClientRect(),fire=(type,x,y)=>c.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:91,pointerType:'mouse',button:0,buttons:type==='pointerup'?0:1,clientX:x,clientY:y}));fire('pointerdown',r.left+80,r.top+80);fire('pointermove',r.left+120,r.top+110);fire('pointerup',r.left+120,r.top+110);return true})()""")
        assert evaluate('getComputedStyle(document.querySelector('+json.dumps(image)+')).transform')!=before,'drag moves the image'
        command('click',viewer+' .th-image-preview-tools button:nth-child(2)');wait('document.querySelector('+json.dumps(viewer)+').textContent.includes("100%")')
        assert evaluate('getComputedStyle(document.querySelector('+json.dumps(image)+')).transform==="matrix(1, 0, 0, 1, 0, 0)"'),'fit also recenters the image'
        evaluate("""(()=>{const c=document.querySelector('.th-image-preview-canvas'),r=c.getBoundingClientRect(),fire=(type,id,x)=>c.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',button:0,buttons:type==='pointerup'?0:1,clientX:r.left+x,clientY:r.top+100}));fire('pointerdown',1,70);fire('pointerdown',2,170);fire('pointermove',2,220);fire('pointerup',2,220);fire('pointerup',1,70);return true})()""")
        wait('document.querySelector('+json.dumps(viewer)+').textContent.includes("150%")')
        before=evaluate('getComputedStyle(document.querySelector('+json.dumps(image)+')).transform')
        evaluate("""(()=>{const c=document.querySelector('.th-image-preview-canvas');c.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaX:20,deltaY:5}));return true})()""")
        assert evaluate('getComputedStyle(document.querySelector('+json.dumps(image)+')).transform')!=before and evaluate('document.querySelector('+json.dumps(viewer)+').textContent.includes("150%")'),'trackpad scrolling pans without zooming'
        evaluate("""(()=>{const c=document.querySelector('.th-image-preview-canvas'),r=c.getBoundingClientRect();for(let i=0;i<30;i++)c.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,ctrlKey:true,deltaY:240,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));return true})()""")
        wait('document.querySelector('+json.dumps(viewer)+').textContent.includes("10%")');assert evaluate('document.querySelector('+json.dumps(viewer+' [aria-label="缩小图片"]')+').disabled')
        evaluate("""(()=>{const c=document.querySelector('.th-image-preview-canvas'),r=c.getBoundingClientRect();for(let i=0;i<30;i++)c.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,ctrlKey:true,deltaY:-240,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));return true})()""")
        wait('document.querySelector('+json.dumps(viewer)+').textContent.includes("1000%")');assert evaluate('document.querySelector('+json.dumps(viewer+' [aria-label="放大图片"]')+').disabled')
        thumbs=viewer+' [data-image-gallery]';wait('document.querySelectorAll('+json.dumps(thumbs+' [data-image-gallery-file]')+').length===2')
        bad_thumb=thumbs+' [aria-label="查看图片 损坏.png"]';wait('!!document.querySelector('+json.dumps(bad_thumb+' [data-image-gallery-fallback]')+') && !document.querySelector('+json.dumps(bad_thumb+' [data-image-gallery-thumb]')+')')
        assert evaluate('document.querySelector('+json.dumps(thumbs+' [aria-label="查看图片 手势.png"]')+').getAttribute("aria-pressed")==="true"'),'the gallery selects the same recorded image as the reader'
        command('click',thumbs+' [aria-label="查看图片 手势.png"]');wait('document.querySelector('+json.dumps(viewer)+').textContent.includes("100%")')
        command('focus',canvas);command('press','ArrowRight');wait('document.querySelector('+json.dumps(viewer+' [role=alert]')+')?.textContent.includes("图片无法加载")')
        assert evaluate('document.querySelector('+json.dumps(thumbs+' [aria-label="查看图片 损坏.png"]')+').getAttribute("aria-pressed")==="true"'),'keyboard navigation keeps the selected image identity'
        command('click',thumbs+' [aria-label="查看图片 手势.png"]');wait('document.querySelector('+json.dumps(image)+')?.naturalWidth===480 && document.querySelector('+json.dumps(viewer)+').textContent.includes("100%")')
        no_overflow();command('press','Escape');wait('!document.querySelector('+json.dumps(viewer)+')')
        command('scrollintoview',bad);command('click',bad);wait('document.querySelector('+json.dumps(viewer+' [role=alert]')+')?.textContent.includes("图片无法加载")')
        command('press','Escape');wait('!document.querySelector('+json.dumps(viewer)+')')
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        command('reload');wait('!!document.querySelector('+json.dumps(valid)+')');command('scrollintoview',valid);command('click',valid)
        wait('document.querySelector('+json.dumps(viewer)+')?.textContent.includes("原文件未保留")')
        command('press','Escape');wait('!document.querySelector('+json.dumps(viewer)+')')
        check(client+' '+str(width)+': image fit, wheel, pan, pinch, zoom limits, failed and unavailable sources')
