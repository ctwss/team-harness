#!/usr/bin/env python3
"""Read-only comparison of reviewed Team Harness screenshots. Never updates baselines."""
import hashlib,json
from pathlib import Path
from verify_manus_reference import read_png
ROOT=Path(__file__).resolve().parents[1]

class VisualBaselineMismatch(AssertionError):
    """All selected screenshots were compared, but at least one exceeded tolerance."""

def run(files=None,output=None,actual_dir=None):
    directory=ROOT/'tests/visual/baseline'
    manifest=json.loads((directory/'manifest.json').read_text())
    names=[item['file'] for item in manifest['screenshots']]
    assert len(names)==len(set(names)),'Duplicate visual baseline names'
    if files is None: assert len(names)==24,'Full visual baseline manifest must contain exactly 24 screenshots'
    if files is not None: assert len(files)==len(set(files)),'Duplicate visual baseline selection'
    requested=set(names) if files is None else set(files)
    missing=requested-set(names)
    assert not missing,'Requested visual baselines missing from manifest: '+', '.join(sorted(missing))
    selected=[item for item in manifest['screenshots'] if item['file'] in requested]
    assert len(selected)==len(requested),'Visual baseline selection did not resolve every requested file'
    actual_root=Path(actual_dir) if actual_dir else ROOT/'reports/manus-ui'
    results=[]
    for item in selected:
        name=item['file'];reference=directory/name;actual=actual_root/name
        assert actual.is_file(),'Missing actual screenshot: '+str(actual)
        assert hashlib.sha256(reference.read_bytes()).hexdigest()==item['sha256'],'Reviewed baseline changed: '+name
        if reference.read_bytes()==actual.read_bytes():ratio=0
        else:
            rw,rh,rc,reference_rows=read_png(reference);aw,ah,ac,actual_rows=read_png(actual)
            assert (rw,rh)==(aw,ah),'Screenshot dimensions changed: '+name
            difference=0
            for y in range(rh):
                before,after=reference_rows[y],actual_rows[y]
                for x in range(rw):
                    if max(abs(before[x*rc+c]-after[x*ac+c]) for c in range(3))>16:difference+=1
            ratio=difference/(rw*rh)
        results.append({'file':name,'difference_ratio':ratio,'pass':ratio<=.01})
    target=Path(output) if output else ROOT/'reports/manus-ui/baseline-comparison.json'
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(json.dumps(results,indent=2)+'\n')
    if not all(row['pass'] for row in results):raise VisualBaselineMismatch('Product screenshot regression; baseline must not be updated automatically')
    print('PASS '+str(len(selected))+' reviewed product screenshots; no masks; baseline files unchanged')
if __name__=='__main__':run()
