#!/usr/bin/env python3
"""A grouped default must be resolved by its original registration, never its first sibling."""
import json
import os
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RECOVERY = Path(os.environ.get('MANUS_RECOVERY_ROOT', '/data/code/personal/research/forma/working/manus-source-recovery'))

def run(*args, check=True):
    return subprocess.run(args, cwd=ROOT, capture_output=True, text=True, check=check)

def write(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')

with tempfile.TemporaryDirectory(prefix='manus-export-owner-test-') as temp:
    base = Path(temp)
    for part in ['index6', 'recovered/modules', 'decompiled/chunks', 'tools']:
        (base / part).mkdir(parents=True)
    (base / 'tools/node_modules').symlink_to(RECOVERY / 'tools/node_modules', target_is_directory=True)
    target = base / 'recovered/modules/module-1.tsx'
    target.write_text('// Recovered module (chunk: mini.js)\nlet first = () => null;\nlet second = () => null;\nexport default first;\n')
    source = base / 'recovered/modules/module-10.tsx'
    source.write_text('// Recovered module (chunk: mini.js)\nvar x = __lazy(2);\nfunction T(){return <x.default/>}\n')
    chunk = base / 'decompiled/chunks/mini.js'
    chunk.write_text('(function(e){let first=()=>null;let second=()=>null;e.s(["default",0,first],1);e.s(["default",0,second],2)})\n')
    write(base / 'index6/mini.js.json', {'chunk': 'mini.js', 'modules': [
        {'id': 1, 'group': 1, 'canonical': True, 'exports': [{'name': 'default'}, {'name': 'default'}]},
        {'id': 2, 'group': 1, 'canonical': False, 'exports': []},
    ]})
    first = base / 'first.json'
    write(first, {'results': [{'key': '10:T', 'file': str(source), 'nodes': [{'symbol': 'T', 'line': 3, 'tags': ['x.default']}]}]})
    graph, table, exports = base / 'graph.json', base / 'graph.md', base / 'exports.json'
    scanner = ['python3', 'scripts/inventory_manus_second_hop.py', str(base), str(first), str(graph), str(table), '--exports', str(exports)]
    run(*scanner)
    result = json.loads(graph.read_text())
    assert result['references'][0]['resolution'] == 'ambiguous-grouped-export'
    assert result['new_direct_export_candidates'] == 0
    owner, owner_table = base / 'owners.json', base / 'owners.md'
    run('node', 'scripts/inventory_manus_export_owners.cjs', str(base), str(owner), str(owner_table), str(graph))
    record = json.loads(owner.read_text())['records'][0]
    assert record['resolution'] == 'explicit-registration' and record['recovered_symbol'] == 'second'
    assert record['declaration_lines'] == [3]
    run(*scanner, '--owner-evidence', str(owner))
    result = json.loads(graph.read_text())
    assert result['references'][0]['target_symbol'] == 'second'
    assert result['references'][0]['target_line'] == 3
    assert json.loads(exports.read_text())['references'][0]['export_name'] == 'second'
    chunk.write_text(chunk.read_text() + '// changed\n')
    stale = run(*scanner, '--owner-evidence', str(owner), check=False)
    assert stale.returncode != 0 and 'stale or mismatched grouped export evidence' in stale.stderr

print('PASS recovered grouped exports: distinguish module owners, preserve declaration line, and reject stale evidence')
