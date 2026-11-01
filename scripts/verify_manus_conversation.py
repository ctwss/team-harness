#!/usr/bin/env python3
"""Compare explicitly matched, locally captured Manus and product states.

The manifest records capture conditions and allowed brand/privacy exclusions;
the operator must verify that its content digest and protected regions are true.
This tool never creates or updates a screenshot baseline.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
from verify_manus_reference import read_png

FIELDS=('viewport','dpr','theme','scroll','content_sha256','state','expanded')
REGIONS=('conversation','tools','workspace')

def rectangle(value,width,height):
    if not isinstance(value,list) or len(value)!=4 or any(type(n) is not int for n in value):
        raise ValueError('rectangles must be integer [x,y,width,height]')
    x,y,w,h=value
    if x<0 or y<0 or w<=0 or h<=0 or x+w>width or y+h>height:
        raise ValueError('rectangle lies outside the screenshot')
    return x,y,w,h

def overlap(a,b):
    return a[0]<b[0]+b[2] and b[0]<a[0]+a[2] and a[1]<b[1]+b[3] and b[1]<a[1]+a[3]

def compare(manifest,base):
    reference,actual=manifest['reference'],manifest['actual']
    if any(field not in reference or field not in actual or reference[field]!=actual[field] for field in FIELDS):
        raise ValueError('capture viewport, DPR, theme, scroll, content, state and expansion must match')
    if reference['theme'] not in ('light','dark') or not isinstance(reference['state'],str) or not reference['state']:
        raise ValueError('capture theme and state are required')
    if not isinstance(reference['content_sha256'],str) or not re.fullmatch(r'[0-9a-f]{64}',reference['content_sha256']):
        raise ValueError('a verified canonical content SHA-256 is required')
    if not isinstance(reference['viewport'],list) or len(reference['viewport'])!=2 or any(type(n) is not int or n<=0 for n in reference['viewport']) or type(reference['dpr']) not in (int,float) or reference['dpr']<=0:
        raise ValueError('invalid viewport or DPR')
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
    regions=manifest.get('regions')
    if not isinstance(regions,dict) or set(regions)!=set(REGIONS):raise ValueError('conversation, tools and workspace regions must be declared')
    targets={'whole':(0,0,width,height)}
    targets.update({name:rectangle(rect,width,height) for name,rect in regions.items() if rect is not None})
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
    return {'threshold_per_channel':16,'maximum_difference_ratio':0.01,'captures':{'reference':reference,'actual':actual},'exclusions':manifest.get('exclusions',[]),'protected':manifest['protected'],'regions':results,'not_applicable':[name for name in REGIONS if regions[name] is None],'pass':all(item['pass'] for item in results)}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('manifest',type=Path)
    parser.add_argument('--report',required=True,type=Path)
    args=parser.parse_args()
    if args.report.exists():raise SystemExit('report already exists; choose a new path')
    manifest=json.loads(args.manifest.read_text())
    result=compare(manifest,args.manifest.parent)
    args.report.parent.mkdir(parents=True,exist_ok=True)
    args.report.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print(('PASS' if result['pass'] else 'FAIL')+' matched Manus comparison: '+str(args.report))
    if not result['pass']:raise SystemExit(1)

if __name__=='__main__':main()
