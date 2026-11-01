from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib
from verify_manus_reference import write_png
from verify_manus_conversation import compare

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
    state={'viewport':[10,10],'dpr':1,'theme':'light','scroll':0,'content_sha256':'a'*64,'state':'complete','expanded':[]}
    manifest={'reference':{**state,'file':'reference.png','sha256':reference},'actual':{**state,'file':'actual.png','sha256':actual},'regions':{'conversation':[0,0,10,10],'tools':None,'workspace':None},'protected':[[2,2,8,8]],'exclusions':[{'reason':'brand','description':'header mark','rect':[0,0,2,2]}]}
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
    manifest['exclusions'][0]['rect']=[2,2,2,2]
    try:compare(manifest,root);raise AssertionError('body or status must not be masked')
    except ValueError:pass
print('PASS Manus comparison: matched capture metadata, per-region 1% threshold, explicit exclusions and protected content')
