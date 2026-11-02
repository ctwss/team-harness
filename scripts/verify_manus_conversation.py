#!/usr/bin/env python3
"""Compare explicitly matched, locally captured Manus and product states.

The manifest records capture conditions and allowed brand/privacy exclusions;
the operator must verify that its content digest and protected regions are true.
This tool never creates or updates a screenshot baseline.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import re
from verify_manus_reference import read_png, write_png

FIELDS=('viewport','dpr','theme','scroll','content_sha256','state','expanded','environment')
ENVIRONMENT_FIELDS=('browser','browser_version','os','font_fingerprint','render_mode','timezone','locale')
UNKNOWN_VALUES={'unknown','unavailable','unspecified','not recorded','not available','n/a','na','none','null','未知','未记录','不可用','不详'}
REGIONS=('conversation','tools','workspace')
# Each key is a visible, semantically distinct component, not a pixel-only
# substitute for verifying its presence in the actual browser and reference.
VISUAL_STATES={
    'question': ({'question_prompt':'conversation','question_options':'conversation'},None),
    'plan-reader': ({'file_header':'workspace','file_content':'workspace'},'conversation'),
    'tool-group': ({'tool_summary':'tools','tool_toggle':'tools'},'conversation'),
    'tool-detail': ({'tool_title':'workspace','tool_content':'workspace'},'conversation'),
    'child-card': ({'child_title':'conversation','child_status':'conversation'},None),
    'child-detail': ({'child_title':'workspace','child_status':'workspace','child_content':'workspace'},'conversation'),
    'file-reader': ({'file_tree':'workspace','file_header':'workspace','file_content':'workspace'},'conversation'),
    'terminal': ({'terminal_command':'workspace','terminal_output':'workspace'},'conversation'),
    'failure': ({'failure_message':'conversation','recovery_action':'conversation'},None),
    'recovery': ({'recovery_status':'conversation','recovery_content':'conversation'},None),
    'delivery': ({'delivery_card':'conversation','delivery_action':'conversation'},None),
    'versions': ({'version_control':'workspace','version_content':'workspace'},'conversation'),
    'continuation': ({'message':'conversation','composer':'conversation'},None),
}

def rectangle(value,width,height):
    if not isinstance(value,list) or len(value)!=4 or any(type(n) is not int for n in value):
        raise ValueError('rectangles must be integer [x,y,width,height]')
    x,y,w,h=value
    if x<0 or y<0 or w<=0 or h<=0 or x+w>width or y+h>height:
        raise ValueError('rectangle lies outside the screenshot')
    return x,y,w,h

def overlap(a,b):
    return a[0]<b[0]+b[2] and b[0]<a[0]+a[2] and a[1]<b[1]+b[3] and b[1]<a[1]+a[3]

def contains(outer,inner):
    return outer[0]<=inner[0] and outer[1]<=inner[1] and outer[0]+outer[2]>=inner[0]+inner[2] and outer[1]+outer[3]>=inner[1]+inner[3]

def write_overlay(manifest,base,path):
    """Show the original captures side by side with declared geometry outlined."""
    before=read_png(base/manifest['reference']['file'])
    after=read_png(base/manifest['actual']['file'])
    width,height=before[:2]
    rows=[]
    for y in range(height):
        row=bytearray()
        for image in (before,after):
            channels=image[2]
            row.extend(b''.join(image[3][y][x*channels:x*channels+3] for x in range(width)))
        rows.append(row)
    def outline(rect,color):
        x,y,w,h=rect
        for offset in (0,width):
            for px in range(x,x+w):
                for py in (y,y+h-1): rows[py][(px+offset)*3:(px+offset)*3+3]=color
            for py in range(y,y+h):
                for px in (x,x+w-1): rows[py][(px+offset)*3:(px+offset)*3+3]=color
    for rect in manifest['regions'].values():
        if rect is not None:outline(rect,b'\x00\xc8\xff')
    for rect in manifest['protected']:outline(rect,b'\x00\xff\x00')
    for item in manifest.get('exclusions',[]):outline(item['rect'],b'\xff\x00\x00')
    for rect in manifest['key_regions'].values():outline(rect,b'\xff\xff\x00')
    for rect in manifest['simulation_regions']:outline(rect,b'\xff\x00\xff')
    write_png(path,width*2,height,rows)


def write_difference(manifest,base,path):
    """Highlight threshold violations while leaving both original images untouched."""
    before=read_png(base/manifest['reference']['file'])
    after=read_png(base/manifest['actual']['file'])
    width,height=before[:2]
    masks=[rectangle(item['rect'],width,height) for item in manifest.get('exclusions',[])]
    rows=[]
    for y in range(height):
        row=bytearray()
        for x in range(width):
            left=before[3][y][x*before[2]:x*before[2]+3]
            right=after[3][y][x*after[2]:x*after[2]+3]
            if any(mx<=x<mx+mw and my<=y<my+mh for mx,my,mw,mh in masks):
                row.extend((0,80,180))
            elif any(abs(left[c]-right[c])>16 for c in range(3)):
                row.extend((255,0,0))
            else:
                shade=sum(left)//12
                row.extend((shade,shade,shade))
        rows.append(row)
    write_png(path,width,height,rows)

def compare(manifest,base):
    reference,actual=manifest['reference'],manifest['actual']
    if any(field not in reference or field not in actual or reference[field]!=actual[field] for field in FIELDS):
        raise ValueError('capture viewport, DPR, theme, scroll, content, state, expansion and environment must match')
    if reference['theme'] not in ('light','dark') or not isinstance(reference['state'],str) or not reference['state']:
        raise ValueError('capture theme and state are required')
    state=reference['state']
    client=manifest.get('client')
    if state not in VISUAL_STATES or client not in ('desktop','mobile'):
        raise ValueError('a known visual state and desktop or mobile client are required')
    if not isinstance(reference['content_sha256'],str) or not re.fullmatch(r'[0-9a-f]{64}',reference['content_sha256']):
        raise ValueError('a verified canonical content SHA-256 is required')
    position=lambda value:type(value) in (int,float) and math.isfinite(value) and value>=0
    for capture in (reference,actual):
        environment=capture['environment']
        if not isinstance(environment,dict) or any(not isinstance(environment.get(field),str) or not environment[field].strip() or environment[field].strip().casefold() in UNKNOWN_VALUES for field in ENVIRONMENT_FIELDS) or type(environment.get('zoom')) not in (int,float) or not math.isfinite(environment['zoom']) or environment['zoom']<=0:
            raise ValueError('browser, version, OS, fonts, rendering mode, timezone, locale and zoom must be recorded')
        if not isinstance(capture['viewport'],list) or len(capture['viewport'])!=2 or any(type(n) is not int or n<=0 for n in capture['viewport']) or type(capture['dpr']) not in (int,float) or not math.isfinite(capture['dpr']) or capture['dpr']<=0:
            raise ValueError('invalid viewport or DPR')
        scroll=capture['scroll']
        if not position(scroll) and not (isinstance(scroll,dict) and scroll and all(isinstance(key,str) and key.strip() and key.strip().casefold() not in UNKNOWN_VALUES and position(value) for key,value in scroll.items())):
            raise ValueError('scroll positions must be recorded as nonnegative numbers')
        expanded=capture['expanded']
        if not isinstance(expanded,list) or any(not isinstance(value,str) or not value.strip() or value.strip().casefold() in UNKNOWN_VALUES for value in expanded) or len(expanded)!=len(set(expanded)):
            raise ValueError('expanded controls must be recorded as a list of unique names')
    images=[]
    for entry in (reference,actual):
        path=base/entry['file']
        digest=hashlib.sha256(path.read_bytes()).hexdigest()
        if digest!=entry.get('sha256'):raise ValueError('screenshot hash does not match manifest')
        images.append(read_png(path))
    before,after=images
    width,height=before[:2]
    if (width,height)!=after[:2] or (width,height)!=(reference['viewport'][0]*reference['dpr'],reference['viewport'][1]*reference['dpr']):
        raise ValueError('image size does not match capture viewport and DPR')
    masks=[]
    for item in manifest.get('exclusions',[]):
        if item.get('reason') not in ('brand','privacy') or not item.get('description'):
            raise ValueError('only identified brand and privacy exclusions are allowed')
        masks.append(rectangle(item.get('rect'),width,height))
    protected=[rectangle(value,width,height) for value in manifest.get('protected',[])]
    if not protected or any(overlap(mask,area) for mask in masks for area in protected):
        raise ValueError('body and status must be protected from exclusions')
    simulation_regions=manifest.get('simulation_regions')
    if not isinstance(simulation_regions,list) or not simulation_regions:
        raise ValueError('the visible simulation marker regions must be declared')
    simulation_regions=[rectangle(value,width,height) for value in simulation_regions]
    if any(not any(contains(area,marker) for area in protected) or any(overlap(mask,marker) for mask in masks) for marker in simulation_regions):
        raise ValueError('simulation markers must be protected from exclusions')
    regions=manifest.get('regions')
    if not isinstance(regions,dict) or set(regions)!=set(REGIONS):raise ValueError('conversation, tools and workspace regions must be declared')
    key_spec, desktop_extra=VISUAL_STATES[state]
    required=set(key_spec.values())
    if client=='desktop' and desktop_extra:required.add(desktop_extra)
    if any(regions[name] is None for name in required):
        raise ValueError('a required region for this state and client is missing')
    targets={'whole':(0,0,width,height)}
    targets.update({name:rectangle(rect,width,height) for name,rect in regions.items() if rect is not None})
    keys=manifest.get('key_regions')
    if not isinstance(keys,dict) or set(keys)!=set(key_spec):
        raise ValueError('all key component regions for this state must be declared')
    for name,region_name in key_spec.items():
        area=rectangle(keys[name],width,height)
        if not contains(targets[region_name],area):
            raise ValueError('a key component lies outside its parent region')
        if not any(contains(protected_area,area) for protected_area in protected) or any(overlap(mask,area) for mask in masks):
            raise ValueError('a key component is not fully protected from exclusions')
        targets['key:'+name]=area
    results=[]
    for name,(x,y,w,h) in targets.items():
        total=different=0
        for py in range(y,y+h):
            left,right=before[3][py],after[3][py]
            for px in range(x,x+w):
                if any(mx<=px<mx+mw and my<=py<my+mh for mx,my,mw,mh in masks):continue
                total+=1
                if any(abs(left[px*before[2]+c]-right[px*after[2]+c])>16 for c in range(3)):different+=1
        if not total:raise ValueError('a comparison region is entirely excluded')
        ratio=different/total
        results.append({'region':name,'compared_pixels':total,'different_pixels':different,'difference_ratio':ratio,'pass':ratio<=0.01})
    return {'result_scope':'pixel_comparison_only','visual_review':'pending','client':client,'state':state,'threshold_per_channel':16,'maximum_difference_ratio':0.01,'captures':{'reference':reference,'actual':actual},'exclusions':manifest.get('exclusions',[]),'protected':manifest['protected'],'simulation_regions':manifest['simulation_regions'],'regions':results,'not_applicable':[name for name in REGIONS if regions[name] is None],'pass':all(item['pass'] for item in results)}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('manifest',type=Path)
    parser.add_argument('--report',required=True,type=Path)
    args=parser.parse_args()
    overlay=args.report.with_suffix('.overlay.png')
    difference=args.report.with_suffix('.diff.png')
    if any(path.exists() for path in (args.report,overlay,difference)):raise SystemExit('report or image already exists; choose a new path')
    manifest=json.loads(args.manifest.read_text())
    result=compare(manifest,args.manifest.parent)
    args.report.parent.mkdir(parents=True,exist_ok=True)
    reserved=[]
    try:
        for path in (args.report,overlay,difference):
            with path.open('xb'):pass
            reserved.append(path)
        write_overlay(manifest,args.manifest.parent,overlay)
        write_difference(manifest,args.manifest.parent,difference)
        result['overlay']={'file':overlay.name,'legend':{'region':'cyan','protected':'green','exclusion':'red','key':'yellow','simulation':'magenta'}}
        result['difference']={'file':difference.name,'legend':{'different':'red','excluded':'blue','within_threshold':'dim reference'}}
        args.report.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    except Exception:
        for path in reserved:path.unlink(missing_ok=True)
        raise
    print(('PASS' if result['pass'] else 'FAIL')+' pixel comparison only (visual review pending): '+str(args.report))
    if not result['pass']:raise SystemExit(1)

if __name__=='__main__':main()
