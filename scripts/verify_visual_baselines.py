#!/usr/bin/env python3
"""Read-only comparison of reviewed Team Harness screenshots. Never updates baselines."""
import hashlib,json
from pathlib import Path
from verify_manus_reference import read_png
ROOT=Path(__file__).resolve().parents[1]

def run():
    directory=ROOT/'tests/visual/baseline'
    manifest=json.loads((directory/'manifest.json').read_text())
    results=[]
    for item in manifest['screenshots']:
        name=item['file'];reference=directory/name;actual=ROOT/'reports/manus-ui'/name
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
    (ROOT/'reports/manus-ui/baseline-comparison.json').write_text(json.dumps(results,indent=2)+'\n')
    assert all(row['pass'] for row in results),'Full product screenshot regression; baseline must not be updated automatically'
    print('PASS 24 reviewed full product screenshots; no masks; baseline files unchanged')
if __name__=='__main__':run()
