"""Recorded image annotations stay inline and preview only bounded local raster data."""
import base64
import json
import struct
import zlib
from verify_helpers import STORE,reset_desktop,role_clicker, install_long_fixture


def png(red,green,blue,width=4,height=2):
    def chunk(kind,data):return struct.pack('!I',len(data))+kind+data+struct.pack('!I',zlib.crc32(kind+data)&0xffffffff)
    pixels=(b'\0'+bytes([red,green,blue,255])*width)*height
    raw=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('!IIBBBBB',width,height,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(pixels))+chunk(b'IEND',b'')
    return 'data:image/png;base64,'+base64.b64encode(raw).decode()


def verify_image_annotation(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    command('set','viewport','1440','900');reset_desktop(desktop,click,wait);install_long_fixture(command,evaluate,wait)
    task='example-project-32'
    annotation={'kind':'image-annotation','id':'mark-1','name':'票据标注','image':png(80,120,160),'markedImage':png(220,90,40),'index':1,'bounds':{'x':0,'y':0,'width':1,'height':1,'imageWidth':4,'imageHeight':2},'simulated':True}
    bad={'kind':'image-annotation','id':'mark-bad','name':'损坏标注','image':'data:image/png;base64,YmFk','simulated':True}
    parts=[{'kind':'text','text':'请看 '},annotation,{'kind':'text','text':' 和 '},bad,{'kind':'text','text':'。'}]
    plain='请看 票据标注 和 损坏标注。'
    evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.prompt="+json.dumps(plain,ensure_ascii=False)+";task.inlineContents="+json.dumps({'schema':1,'parts':parts},ensure_ascii=False)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
    command('reload');wait('window.__TEAM_APP__?.ready === true')
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,700)]:
        command('set','viewport',str(width),str(height))
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        root='[data-turn-id="'+task+'"] [data-message-content]'
        refs=root+' [data-inline-kind=image-annotation]'
        wait('document.querySelectorAll('+json.dumps(refs)+').length===2')
        first=refs+':first-of-type button';bad_button=refs+':last-of-type button'
        command('scrollintoview',first)
        assert evaluate('document.querySelector('+json.dumps(first)+').textContent.includes("1")'),'the saved mark number is visible'
        if client=='desktop':
            command('hover',first)
            hover='[data-testid=reference-hover][data-reference-kind=annotation]'
            wait('!!document.querySelector('+json.dumps(hover+' img')+') && getComputedStyle(document.querySelector('+json.dumps(hover+' img')+')).transform!=="none"')
            assert evaluate('(()=>{const r=document.querySelector('+json.dumps(hover)+').getBoundingClientRect();return r.width===216&&r.height===216})()'),'hover opens the square mark preview'
            fitted=evaluate('(()=>{const image=document.querySelector('+json.dumps(hover+' img')+'),panel=image.parentElement;return [image.offsetWidth,image.offsetHeight,panel.clientWidth,panel.clientHeight]})()')
            assert fitted==[216,108,216,216], 'crop zoom must start from the actual aspect-fitted image bounds: '+str(fitted)
        command('focus',first);command('press','Enter')
        dialog='[data-testid=image-annotation-dialog]'
        wait('!!document.querySelector('+json.dumps(dialog+' .th-annotation-view img')+')')
        assert evaluate('document.querySelector('+json.dumps(dialog)+').textContent.includes("未连接原画布")')
        command('click',dialog+' nav button:nth-child(2)')
        assert evaluate('document.querySelector('+json.dumps(dialog+' nav button:nth-child(2)')+').getAttribute("aria-pressed")==="true"')
        wait('document.querySelector('+json.dumps(dialog+' .th-annotation-view img')+').naturalWidth===4')
        command('press','Escape');wait('!document.querySelector('+json.dumps(dialog)+')')
        wait('document.activeElement===document.querySelector('+json.dumps(first)+')')
        command('scrollintoview',bad_button);command('click',bad_button)
        wait('document.querySelector('+json.dumps(dialog+' .th-annotation-view')+').textContent.includes("图片不可预览")')
        command('press','Escape');wait('!document.querySelector('+json.dumps(dialog)+')')
        no_overflow();command('reload');wait('document.querySelectorAll('+json.dumps(refs)+').length===2')
        check(client+' '+str(width)+': inline image mark, local previews, failure fallback, focus and reload')
