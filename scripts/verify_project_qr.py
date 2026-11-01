"""Decode the displayed local QR and verify the publication record boundary."""
import json
import subprocess
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_project_qr(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,700)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        example='[data-testid=assistant-example-demo-website]'
        command('click','details:has('+example+') > summary' if client=='desktop' else '.mobile-examples-toggle')
        command('scrollintoview',example);command('click',example);wait("!!document.querySelector('[data-primary-editor=true]')?.dataset.editorSource")
        command('click','[data-testid=composer-send]');wait(f"{STORE}.tasks[0].manusScenario==='website' && {STORE}.tasks[0].status==='succeeded'")
        artifact=evaluate(f'{STORE}.tasks[0].artifactId');card='[data-project-card='+json.dumps(artifact)+']'
        wait('document.querySelector('+json.dumps(card)+')?.dataset.projectPlatform==="web"')
        evaluate("(()=>{const data="+STORE+",id="+json.dumps(artifact)+",artifact=data.artifacts.find(x=>x.id===id);if(artifact.previousArtifactId)throw Error('fixture must be the root project');data.projectDeliveries=[...(data.projectDeliveries||[]).filter(x=>x.familyId!==id),{familyId:id,headArtifactId:id,activeArtifactId:id,publishedArtifactId:id,visibility:'public'}];localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('!!document.querySelector('+json.dumps(card+' .th-web-project-menu summary')+')')
        dialog='[role=dialog][aria-label="发布网站"]'
        def open_settings():
            menu=card+' .th-web-project-menu summary';command('scrollintoview',menu);command('click',menu)
            command('click',card+' [data-project-publish-settings]');wait('!!document.querySelector('+json.dumps(dialog)+')')
        open_settings()
        assert evaluate('!document.querySelector('+json.dumps(dialog+' [data-project-qr]')+') && document.querySelector('+json.dumps(dialog)+').textContent.includes("本地模拟不生成公开链接")'),'no address or QR is invented for a simulated publication'
        command('press','Escape');wait('!document.querySelector('+json.dumps(dialog)+')')
        stored='https://example.invalid/项目?q=测试';first='https://example.invalid/%E9%A1%B9%E7%9B%AE?q=%E6%B5%8B%E8%AF%95'
        evaluate("(()=>{const data="+STORE+";data.projectDeliveries.find(x=>x.familyId==="+json.dumps(artifact)+").publishedUrl="+json.dumps(stored)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('!!document.querySelector('+json.dumps(card+' .th-web-project-menu summary')+')');open_settings()
        link=dialog+' .th-publish-url';trigger=link+' [data-project-qr]';panel=link+' [data-project-qr-panel]';image=panel+' img'
        assert evaluate('document.querySelector('+json.dumps(link+' a')+')?.href==='+json.dumps(first)),'only the explicitly recorded URL is shown'
        evaluate("(()=>{window.__projectCopied='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.__projectCopied=value}}});return true})()")
        command('click',link+' [data-project-url-copy]');wait('window.__projectCopied==='+json.dumps(first))
        command('scrollintoview',trigger);command('focus',trigger)
        if not evaluate('document.querySelector('+json.dumps(link+' details')+').open'):command('press','Enter')
        wait('document.querySelector('+json.dumps(image)+')?.naturalWidth>0')
        assert evaluate('(()=>{const e=document.querySelector('+json.dumps(panel)+'),r=e.getBoundingClientRect(),hit=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&!!hit&&e.contains(hit)&&e.textContent.includes("本地模拟")})()'),'the simulated QR is visible within the viewport'
        def decode_image():
            assert evaluate('(()=>{const p=document.querySelector('+json.dumps(panel)+').getBoundingClientRect(),r=document.querySelector('+json.dumps(image)+').getBoundingClientRect();return r.left>=p.left&&r.right<=p.right&&r.top>=p.top&&r.bottom<=p.bottom&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})()'),'the complete QR is visible within the panel and viewport'
            pixels=evaluate('(()=>{const i=document.querySelector('+json.dumps(image)+'),r=i.getBoundingClientRect(),c=document.createElement("canvas");c.width=Math.round(r.width*devicePixelRatio);c.height=Math.round(r.height*devicePixelRatio);const x=c.getContext("2d");x.imageSmoothingEnabled=false;x.drawImage(i,0,0,c.width,c.height);const p=x.getImageData(0,0,c.width,c.height).data,g=new Uint8Array(p.length/4);for(let n=0;n<g.length;n++)g[n]=p[n*4];let s="";for(let n=0;n<g.length;n+=16384)s+=String.fromCharCode(...g.subarray(n,n+16384));return {width:c.width,height:c.height,pixels:btoa(s)}})()')
            script="const fs=require('node:fs'),decode=require('jsqr'),v=JSON.parse(fs.readFileSync(0,'utf8')),g=Buffer.from(v.pixels,'base64'),p=new Uint8ClampedArray(g.length*4);for(let i=0;i<g.length;i++){p[i*4]=p[i*4+1]=p[i*4+2]=g[i];p[i*4+3]=255}process.stdout.write(decode(p,v.width,v.height)?.data||'')"
            return subprocess.run(['node','-e',script],input=json.dumps(pixels),capture_output=True,text=True,check=True).stdout
        assert decode_image()==first,'the actual displayed QR decodes to the recorded address'
        no_overflow();command('press','Escape');wait('!document.querySelector('+json.dumps(link+' details')+').open && document.activeElement===document.querySelector('+json.dumps(trigger)+')')
        assert evaluate('!!document.querySelector('+json.dumps(dialog)+')'),'closing the QR does not close the publication panel'
        command('press','Escape');wait('!document.querySelector('+json.dumps(dialog)+')')
        longer='https://example.invalid/'+('a'*500)
        evaluate("(()=>{const data="+STORE+";data.projectDeliveries.find(x=>x.familyId==="+json.dumps(artifact)+").publishedUrl="+json.dumps(longer)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('!!document.querySelector('+json.dumps(card+' .th-web-project-menu summary')+')');open_settings()
        command('scrollintoview',trigger);command('focus',trigger)
        if not evaluate('document.querySelector('+json.dumps(link+' details')+').open'):command('press','Enter')
        wait('document.querySelector('+json.dumps(image)+')?.naturalWidth>0')
        assert decode_image()==longer,'a longer address is decoded from its displayed size without pixel interpolation'
        command('press','Escape');command('press','Escape');wait('!document.querySelector('+json.dumps(dialog)+')')
        if client=='mobile':
            dense='https://example.invalid/'+('a'*1900)
            evaluate("(()=>{const data="+STORE+";data.projectDeliveries.find(x=>x.familyId==="+json.dumps(artifact)+").publishedUrl="+json.dumps(dense)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
            command('reload');wait('!!document.querySelector('+json.dumps(card+' .th-web-project-menu summary')+')');open_settings()
            command('scrollintoview',trigger);command('focus',trigger)
            if not evaluate('document.querySelector('+json.dumps(link+' details')+').open'):command('press','Enter')
            wait('document.querySelector('+json.dumps(panel)+')?.textContent.includes("当前屏幕不足")')
            assert evaluate('!document.querySelector('+json.dumps(image)+')'),'a dense QR is not displayed too small to scan'
            assert evaluate('!document.querySelector('+json.dumps(panel)+').textContent.includes("用手机扫描")'),'the dense fallback does not offer a contradictory scanning instruction'
            command('set','viewport','1440','900');wait('document.querySelector('+json.dumps(image)+')?.naturalWidth>0')
            assert decode_image()==dense,'the same recorded URL becomes scannable when sufficient space is available'
            command('set','viewport',str(width),str(height));wait('document.querySelector('+json.dumps(panel)+')?.textContent.includes("当前屏幕不足")')
            command('press','Escape');command('press','Escape');wait('!document.querySelector('+json.dumps(dialog)+')')
        evaluate("(()=>{const data="+STORE+";data.projectDeliveries.find(x=>x.familyId==="+json.dumps(artifact)+").visibility='private';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('!!document.querySelector('+json.dumps(card+' .th-web-project-menu summary')+')');open_settings()
        assert evaluate('!document.querySelector('+json.dumps(dialog+' [data-project-qr]')+') && !document.querySelector('+json.dumps(dialog+' .th-publish-url')+')'),'private project URLs are not exposed as shareable QR codes'
        no_overflow();command('press','Escape');wait('!document.querySelector('+json.dumps(dialog)+')')
        check(client+' '+str(width)+' recorded project QR decodes locally, handles missing/private URLs and restores focus')
