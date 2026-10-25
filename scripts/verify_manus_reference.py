#!/usr/bin/env python3
"""Compare the three reference home cards without masking illustration or controls.
Requires the user's read-only Manus preview on 4173 and the delivery on 3004.
PNG decoding uses the standard library. Baselines are never replaced on failure.
"""
import json,struct,zlib,subprocess,hashlib,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'reports/manus-ui'

def read_png(path):
    raw=path.read_bytes();position=8;payload=b''
    while position<len(raw):
        size=struct.unpack('>I',raw[position:position+4])[0];kind=raw[position+4:position+8];value=raw[position+8:position+8+size];position+=size+12
        if kind==b'IHDR':width,height,depth,color,*_=struct.unpack('>IIBBBBB',value)
        elif kind==b'IDAT':payload+=value
    assert depth==8 and color in (2,6),'Unsupported screenshot PNG'
    channels=3 if color==2 else 4;stride=width*channels;data=zlib.decompress(payload);rows=[];previous=bytearray(stride);offset=0
    for _ in range(height):
        mode=data[offset];row=bytearray(data[offset+1:offset+1+stride]);offset+=stride+1
        for x in range(stride):
            a=row[x-channels] if x>=channels else 0;b=previous[x];c=previous[x-channels] if x>=channels else 0
            if mode==1:predict=a
            elif mode==2:predict=b
            elif mode==3:predict=(a+b)//2
            elif mode==4:
                p=a+b-c;pa,pb,pc=abs(p-a),abs(p-b),abs(p-c);predict=a if pa<=pb and pa<=pc else b if pb<=pc else c
            else:predict=0
            row[x]=(row[x]+predict)%256
        rows.append(row);previous=row
    return width,height,channels,rows

def write_png(path,width,height,rows):
    def chunk(kind,data):return struct.pack('>I',len(data))+kind+data+struct.pack('>I',zlib.crc32(kind+data)&0xffffffff)
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',width,height,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(b''.join(b'\0'+bytes(row) for row in rows)))+chunk(b'IEND',b''))

def browser(session,*args):
    result=subprocess.run(['agent-browser','--session',session,*args,'--json'],capture_output=True,text=True,check=True)
    value=json.loads(result.stdout);assert value['success'],value
    return value.get('data',{})

def capture(session,url,reference,theme):
    browser(session,'set','viewport','1440','1000');browser(session,'open',url)
    selector='[data-home-template-trigger=build]' if reference else '[data-home-art=build]'
    browser(session,'wait','--fn',f"document.querySelector('{selector}')!==null && document.fonts.status==='loaded'")
    if reference:
        browser(session,'eval',"document.documentElement.classList.remove('light','dark');document.documentElement.classList.add('"+theme+"')")
    else:
        browser(session,'eval',"location.hash='#/settings'")
        browser(session,'wait','--fn',"document.querySelector('[role=dialog][aria-label=设置]')!==null")
        browser(session,'find','role','button','click','--name','外观','--exact')
        browser(session,'find','role','button','click','--name','浅色' if theme=='light' else '深色','--exact')
        browser(session,'find','role','button','click','--name','关闭','--exact')
        browser(session,'wait','--fn',"document.querySelector('[data-home-art=build]')!==null && document.documentElement.dataset.theme==='"+theme+"'")
    browser(session,'wait','--fn',"Array.from(document.images).filter(i=>getComputedStyle(i).display!=='none').every(i=>i.complete&&i.naturalWidth>0)")
    browser(session,'mouse','move','0','0')
    browser(session,'wait','--fn',"document.getAnimations().every(a=>a.playState==='finished'||a.playState==='paused'||a.effect?.getTiming().iterations===Infinity)")
    expression="""(()=>{const reference=REFERENCE;const buttons=reference?[document.querySelector('[data-home-template-trigger=build]'),document.querySelector('[data-home-template-trigger=create]'),document.querySelector('[data-card-motion=folder-front]').closest('button')]:['build','create','folder'].map(k=>document.querySelector('[data-home-art='+k+']').closest('button'));return {font:getComputedStyle(document.body).fontFamily,cards:buttons.map(button=>{const walker=document.createTreeWalker(button,NodeFilter.SHOW_TEXT);const masks=[];let node;while(node=walker.nextNode()){if(!node.textContent.trim())continue;const range=document.createRange();range.selectNodeContents(node);for(const rect of range.getClientRects())masks.push({text:node.textContent,...rect.toJSON()})}return {rect:button.getBoundingClientRect().toJSON(),masks}})}})()""".replace('REFERENCE','true' if reference else 'false')
    metrics=browser(session,'eval',expression)['result']
    filename=('reference-cards-' if reference else 'product-cards-')+theme+'.png'
    browser(session,'screenshot',str(OUT/filename));return metrics,read_png(OUT/filename)

def motion_frames(session):
    return browser(session,'eval',"""(()=>{const tracks=document.getAnimations().filter(a=>a.effect?.target?.hasAttribute('data-card-motion'));return [0,80,160,278.6,380,420].flatMap(time=>{tracks.forEach(a=>{a.pause();a.currentTime=time});return tracks.map(a=>{const e=a.effect.target,s=getComputedStyle(e);return {time,name:e.dataset.cardMotion,duration:a.effect.getTiming().duration,transform:s.transform,radius:s.borderRadius,opacity:s.opacity}})}).sort((a,b)=>a.time-b.time||a.name.localeCompare(b.name))})()""")['result']

def compare_motion(reference,actual):
    assert len(reference)==len(actual)==78,'All 13 illustration tracks must be sampled at six timeline positions'
    for before,after in zip(reference,actual):
        assert (before['name'],before['time'],before['duration'])==(after['name'],after['time'],after['duration'])
        for property in ['transform','radius','opacity']:
            numbers=lambda value:[float(n) for n in re.findall(r'-?\d+(?:\.\d+)?',value)]
            left,right=numbers(before[property]),numbers(after[property])
            assert len(left)==len(right) and all(abs(a-b)<=.0001 for a,b in zip(left,right)),(before,after)


def connector_shell(session,reference,product_url,theme):
    if reference:
        browser(session,'eval',"(()=>{const s=[...document.querySelectorAll('span[title=Plugins]')].find(e=>e.getBoundingClientRect().width>1);let p=s;while(p&&!(typeof p.className==='string'&&p.className.includes('group/nav-tab')))p=p.parentElement;p?.click();return true})()")
        browser(session,'wait','--fn',"location.pathname==='/app/plugins' && !!document.querySelector('input[placeholder=Search]')")
        browser(session,'eval',"document.documentElement.classList.toggle('dark','"+theme+"'==='dark')")
    else:
        browser(session,'eval',"location.hash='#/customize?section=connectors'")
        browser(session,'wait','--fn',"!!document.querySelector('input[aria-label=搜索连接器]')")
    browser(session,'wait','--fn',"document.fonts.status==='loaded'")
    browser(session,'mouse','move','0','0')
    expression=r"""(()=>{const rect=e=>e?e.getBoundingClientRect().toJSON():null;const all=[...document.querySelectorAll('*')];if(REFERENCE){const input=document.querySelector('input[placeholder=Search]');let chip=[...document.querySelectorAll('span')].find(e=>e.textContent.trim()==='All'&&e.getBoundingClientRect().height>1);while(chip&&Math.round(chip.getBoundingClientRect().height)!==32)chip=chip.parentElement;const suggestion=all.find(e=>e.tagName==='DIV'&&e.textContent.includes('Bring email, docs, and calendar together.')&&Math.round(e.getBoundingClientRect().width)===280);return {font:getComputedStyle(document.body).fontFamily,stage:rect(input?.closest('div[class*="max-w-"]')),suggestion:rect(suggestion),search:rect(input?.parentElement),chip:rect(chip)}}const input=document.querySelector('input[aria-label=搜索连接器]');return {font:getComputedStyle(document.body).fontFamily,stage:rect(input?.closest('[class*=directory]')),suggestion:rect(document.querySelector('[class*=suggestionCard]')),search:rect(input?.closest('label')),chip:rect(document.querySelector('button[aria-label=全部]'))}})()""".replace('REFERENCE','true' if reference else 'false')
    metrics=browser(session,'eval',expression)['result'];prefix='reference-connectors-' if reference else 'product-connectors-';browser(session,'screenshot',str(OUT/(prefix+theme+'.png')));return metrics

def compare_connector_shell(reference,actual):
    assert reference['font']==actual['font'],'Connector reference system font changed'
    regions=[]
    for name in ['stage','suggestion','search','chip']:
        r,a=reference[name],actual[name];assert r and a,name
        keys=['x','width'] if name=='stage' else ['x','y','width','height']
        error=max(abs(r[k]-a[k]) for k in keys)
        regions.append({'name':name,'reference':r,'actual':a,'geometry_error_px':error,'pass':error<=1})
    return regions

def run(product_url="http://10.0.0.100:3004/desktop/"):
    sessions=['th-manus-compare-reference','th-manus-compare-product'];result={'threshold':16,'maximum_ratio':.01,'native_bar_exclusion':0,'reference_url':'http://10.0.0.100:4173/app?demo=0','regions':[]}
    frozen=json.loads((ROOT/'packages/demo/visual/reference.json').read_text())
    directory=Path(frozen['directory'])
    for name,digest in frozen['files'].items():assert hashlib.sha256((directory/name).read_bytes()).hexdigest()==digest,'Manus reference source changed: '+name
    try:
        all_pass=True
        for theme in ['light','dark']:
            ref,ref_image=capture(sessions[0],'http://10.0.0.100:4173/app?demo=0',True,theme)
            actual,image=capture(sessions[1],product_url,False,theme)
            reference_frames,actual_frames=motion_frames(sessions[0]),motion_frames(sessions[1])
            result.setdefault('motion_frames',[]).append({'theme':theme,'samples':len(actual_frames),'reference':reference_frames,'actual':actual_frames,'pass':True})
            try:compare_motion(reference_frames,actual_frames)
            except AssertionError:
                result['motion_frames'][-1]['pass']=False
                (OUT/'reference-comparison.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
                raise
            assert ref['font']==actual['font'],'Reference system font changed'
            connector_ref=connector_shell(sessions[0],True,'http://10.0.0.100:4173/app?demo=0',theme)
            connector_actual=connector_shell(sessions[1],False,product_url,theme)
            connector_regions=compare_connector_shell(connector_ref,connector_actual)
            result.setdefault('connector_shells',[]).append({'theme':theme,'regions':connector_regions,'pass':all(item['pass'] for item in connector_regions)})
            all_pass&=result['connector_shells'][-1]['pass']
            for i,name in enumerate(['build','create','folder']):
                r,a=ref['cards'][i],actual['cards'][i];rr,ar=r['rect'],a['rect']
                geometry=max(abs(rr[k]-ar[k]) for k in ['x','y','width','height'])
                masks=[dict(x=m['x']-rect['x']-1,y=m['y']-rect['y']-1,width=m['width']+2,height=m['height']+2,text=m['text']) for item,rect in [(r,rr),(a,ar)] for m in item['masks']]
                width,height=round(rr['width']),round(rr['height']);count=diff=0;rows=[]
                for y in range(height):
                    row=[]
                    for x in range(width):
                        masked=any(m['x']<=x<m['x']+m['width'] and m['y']<=y<m['y']+m['height'] for m in masks)
                        rp=ref_image[3][round(rr['y'])+y];ap=image[3][round(ar['y'])+y];rx=(round(rr['x'])+x)*ref_image[2];ax=(round(ar['x'])+x)*image[2]
                        changed=max(abs(rp[rx+c]-ap[ax+c]) for c in range(3))>16
                        if not masked:count+=1;diff+=int(changed)
                        row.extend([210,210,210] if masked else [255,50,60] if changed else [ap[ax+c] for c in range(3)])
                    rows.append(row)
                ratio=diff/count;passed=geometry<=1 and ratio<=.01;all_pass&=passed
                result['regions'].append({'theme':theme,'name':name,'geometry_error_px':geometry,'compared_pixels':count,'different_pixels':diff,'ratio':ratio,'pass':passed,'text_masks':masks})
                write_png(OUT/('diff-'+name+'-'+theme+'.png'),width,height,rows)
        result['pass']=all_pass
        (OUT/'reference-comparison.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
        print(json.dumps({r['theme']+'/'+r['name']:{'geometry':r['geometry_error_px'],'difference':r['ratio'],'pass':r['pass']} for r in result['regions']},ensure_ascii=False))
        print(json.dumps({'connectors':[{'theme':item['theme'],'regions':{region['name']:region['geometry_error_px'] for region in item['regions']}} for item in result.get('connector_shells',[])]},ensure_ascii=False))
        assert all_pass,'Reference visual comparison exceeds the approved tolerance; see reports/manus-ui/reference-comparison.json'
    finally:
        for session in sessions:browser(session,'close')
if __name__=='__main__':run()
