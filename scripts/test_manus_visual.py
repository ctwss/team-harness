from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib
import json
import subprocess
import sys
from copy import deepcopy
from verify_manus_reference import read_png, write_png
from verify_manus_conversation import compare, write_overlay, write_difference, VISUAL_STATES

with TemporaryDirectory(prefix='th-manus-pixels-') as temporary:
    root=Path(temporary)
    def screenshot(name,changed):
        rows=[bytearray([0,0,0]*10) for _ in range(10)]
        for x,y in changed:rows[y][x*3]=17
        path=root/name
        write_png(path,10,10,rows)
        return hashlib.sha256(path.read_bytes()).hexdigest()
    reference=screenshot('reference.png',[])
    actual=screenshot('actual.png',[(4,4)])
    environment={'browser':'Chromium','browser_version':'test','os':'test','font_fingerprint':'test-fonts','render_mode':'headless','timezone':'UTC','locale':'zh-CN','zoom':1}
    state={'viewport':[10,10],'dpr':1,'theme':'light','scroll':0,'content_sha256':'a'*64,'state':'question','expanded':[],'environment':environment}
    manifest={'client':'desktop','reference':{**state,'file':'reference.png','sha256':reference},'actual':{**state,'file':'actual.png','sha256':actual},'regions':{'conversation':[0,0,10,10],'tools':None,'workspace':None},'key_regions':{'question_prompt':[2,2,1,1],'question_options':[3,2,1,1]},'protected':[[2,2,8,8]],'simulation_regions':[[8,8,1,1]],'exclusions':[{'reason':'brand','description':'header mark','rect':[0,0,2,2]}]}
    result=compare(manifest,root)
    assert result['pass'] is False and result['regions'][0]['different_pixels']==1, 'one changed pixel of 96 unmasked pixels exceeds one percent'
    manifest['exclusions']=[]
    assert compare(manifest,root)['pass'], 'exactly one percent passes'
    manifest['actual']['sha256']=screenshot('actual.png',[(4,4),(5,5)])
    assert not compare(manifest,root)['pass'], 'two percent fails'
    manifest['exclusions']=[{'reason':'brand','description':'header mark','rect':[0,0,2,2]}]
    manifest['actual']['sha256']=screenshot('actual.png',[(0,0)])
    assert compare(manifest,root)['pass'], 'only the registered brand area is excluded'
    manifest['actual']['content_sha256']='b'*64
    try:compare(manifest,root);raise AssertionError('mismatched content must be refused')
    except ValueError:pass
    manifest['actual']['content_sha256']='a'*64
    manifest['actual']['environment']={**environment,'browser_version':'different'}
    try:compare(manifest,root);raise AssertionError('different browser versions must be refused')
    except ValueError:pass
    manifest['actual']['environment']={**environment,'timezone':'Asia/Shanghai'}
    try:compare(manifest,root);raise AssertionError('different timezones must be refused')
    except ValueError:pass
    manifest['actual']['environment']={**environment,'locale':'en-US'}
    try:compare(manifest,root);raise AssertionError('different locales must be refused')
    except ValueError:pass
    manifest['actual']['environment']={**environment,'font_fingerprint':''}
    manifest['reference']['environment']={**environment,'font_fingerprint':''}
    try:compare(manifest,root);raise AssertionError('missing font information must be refused')
    except ValueError:pass
    manifest['actual']['environment']={**environment,'zoom':float('inf')}
    manifest['reference']['environment']={**environment,'zoom':float('inf')}
    try:compare(manifest,root);raise AssertionError('non-finite zoom must be refused')
    except ValueError:pass
    manifest['actual']['environment']=environment
    manifest['reference']['environment']=environment
    for placeholder in ('unknown','未记录',' N/A '):
        invalid=deepcopy(manifest)
        invalid['actual']['environment']['browser_version']=placeholder
        invalid['reference']['environment']['browser_version']=placeholder
        try:compare(invalid,root);raise AssertionError('unknown capture metadata cannot pass by matching itself')
        except ValueError:pass
    for invalid_scroll in (None,'unknown',-1,{'transcript':None},float('nan')):
        invalid=deepcopy(manifest)
        invalid['actual']['scroll']=invalid['reference']['scroll']=invalid_scroll
        try:compare(invalid,root);raise AssertionError('missing or invalid scroll positions must be refused')
        except ValueError:pass
    valid=deepcopy(manifest);valid['reference']['scroll']=valid['actual']['scroll']={'conversation':0,'workspace':12.5}
    compare(valid,root)
    for invalid_expanded in (None,'unknown',['未知'],['same','same']):
        invalid=deepcopy(manifest)
        invalid['actual']['expanded']=invalid['reference']['expanded']=invalid_expanded
        try:compare(invalid,root);raise AssertionError('missing or ambiguous expansion state must be refused')
        except ValueError:pass
    for field,value in [('dpr',True),('scroll',False)]:
        invalid=deepcopy(manifest);invalid['actual'][field]=value
        try:compare(invalid,root);raise AssertionError('boolean '+field+' must not compare equal to a numeric value')
        except ValueError:pass
    invalid=deepcopy(manifest);invalid['actual']['environment']={**invalid['actual']['environment'],'zoom':True}
    try:compare(invalid,root);raise AssertionError('boolean zoom must not compare equal to 1')
    except ValueError:pass
    invalid=deepcopy(manifest);invalid.pop('simulation_regions')
    try:compare(invalid,root);raise AssertionError('the simulation marker must be declared')
    except ValueError:pass
    invalid=deepcopy(manifest);invalid['simulation_regions']=[[0,0,1,1]]
    try:compare(invalid,root);raise AssertionError('the simulation marker must be inside the protected area')
    except ValueError:pass
    invalid=deepcopy(manifest);invalid['protected']=[[0,0,10,10]];invalid['exclusions']=[{'reason':'brand','description':'marker','rect':[8,8,1,1]}]
    try:compare(invalid,root);raise AssertionError('the simulation marker must not be excluded')
    except ValueError:pass
    marker=deepcopy(manifest);marker['exclusions']=[];marker['actual']['sha256']=screenshot('actual.png',[(8,8)])
    assert compare(marker,root)['regions'][0]['different_pixels']==1, 'the simulation marker remains in the pixel comparison'
    manifest['actual']['sha256']=screenshot('actual.png',[(0,0)])
    manifest['reference']['dpr']=manifest['actual']['dpr']=float('nan')
    try:compare(manifest,root);raise AssertionError('non-finite DPR must be refused')
    except ValueError:pass
    manifest['reference']['dpr']=manifest['actual']['dpr']=1
    manifest['regions']['conversation']=None
    try:compare(manifest,root);raise AssertionError('required conversation region must not be omitted')
    except ValueError:pass
    manifest['regions']['conversation']=[0,0,10,10]
    saved=manifest['key_regions'].pop('question_options')
    try:compare(manifest,root);raise AssertionError('a required component region must not be omitted')
    except ValueError:pass
    manifest['key_regions']['question_options']=saved
    manifest['key_regions']['question_options']=[0,0,1,1]
    try:compare(manifest,root);raise AssertionError('a key component must be protected')
    except ValueError:pass
    manifest['key_regions']['question_options']=saved
    manifest['exclusions']=[]
    manifest['actual']['sha256']=screenshot('actual.png',[(2,2)])
    result=compare(manifest,root)
    assert not result['pass'] and result['result_scope']=='pixel_comparison_only' and result['visual_review']=='pending', 'a small key component must fail even when the whole image is within 1%'
    manifest['exclusions']=[{'reason':'brand','description':'header mark','rect':[0,0,2,2]}]
    manifest['exclusions'][0]['rect']=[2,2,2,2]
    try:compare(manifest,root);raise AssertionError('body or status must not be masked')
    except ValueError:pass
    manifest['exclusions']=[]
    invalid=deepcopy(manifest)
    invalid['reference']['state']=invalid['actual']['state']='unknown-state'
    try:compare(invalid,root);raise AssertionError('unknown states cannot pass without a state specification')
    except ValueError:pass
    invalid=deepcopy(manifest)
    invalid['client']='unknown-client'
    try:compare(invalid,root);raise AssertionError('unknown clients cannot bypass required areas')
    except ValueError:pass
    for name,(components,desktop_extra) in VISUAL_STATES.items():
        for client in ('desktop','mobile'):
            candidate=deepcopy(manifest)
            candidate['client']=client
            candidate['reference']['state']=candidate['actual']['state']=name
            candidate['regions']={region:[0,0,10,10] for region in ('conversation','tools','workspace')}
            candidate['key_regions']={key:[2,2,1,1] for key in components}
            compare(candidate,root)
            required=set(components.values())
            if client=='desktop' and desktop_extra:required.add(desktop_extra)
            for region in required:
                missing=deepcopy(candidate)
                missing['regions'][region]=None
                try:compare(missing,root);raise AssertionError(name+' requires '+region+' on '+client)
                except ValueError:pass
    overlay=root/'overlay.png'
    compare(manifest,root)
    write_overlay(manifest,root,overlay)
    assert read_png(overlay)[:2]==(20,10), 'overlay must show both captures at their original pixel size'
    diff_manifest=deepcopy(manifest)
    diff_manifest['exclusions']=[{'reason':'brand','description':'header mark','rect':[0,0,2,2]}]
    difference=root/'difference.png'
    compare(diff_manifest,root)
    write_difference(diff_manifest,root,difference)
    width,height,channels,rows=read_png(difference)
    assert (width,height)==(10,10) and tuple(rows[0][:3])==(0,80,180) and tuple(rows[2][2*channels:2*channels+3])==(255,0,0), 'difference image distinguishes excluded and above-threshold pixels'
    manifest_path=root/'manifest.json';manifest_path.write_text(json.dumps(diff_manifest))
    report=root/'comparison.json'
    cmd=[sys.executable,str(Path(__file__).with_name('verify_manus_conversation.py')),str(manifest_path),'--report',str(report)]
    first=subprocess.run(cmd,capture_output=True,text=True)
    assert first.returncode==1 and report.is_file(), 'a failing pixel comparison still produces review evidence'
    artifacts=[report,report.with_suffix('.overlay.png'),report.with_suffix('.diff.png')]
    digests=[hashlib.sha256(path.read_bytes()).hexdigest() for path in artifacts]
    second=subprocess.run(cmd,capture_output=True,text=True)
    assert second.returncode and [hashlib.sha256(path.read_bytes()).hexdigest() for path in artifacts]==digests, 'an existing report or image must never be overwritten'
    concurrent=root/'concurrent.json'
    race_cmd=[*cmd[:-1],str(concurrent)]
    workers=[subprocess.Popen(race_cmd,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True) for _ in range(2)]
    results=[worker.communicate(timeout=10) for worker in workers]
    assert sum('pixel comparison only' in stdout for stdout,_ in results)==1, 'only one concurrent writer may publish comparison artifacts'
    assert all(path.is_file() for path in (concurrent,concurrent.with_suffix('.overlay.png'),concurrent.with_suffix('.diff.png')))
print('PASS Manus comparison: matched capture metadata, per-region 1% threshold, explicit exclusions and protected content')
