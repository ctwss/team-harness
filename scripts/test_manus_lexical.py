#!/usr/bin/env python3
"""Regression for lexical shadowing and source-hash guards in the Manus index."""
import hashlib
import json
import os
import subprocess
import tempfile
from pathlib import Path


def main():
    recovery = Path(os.environ.get('MANUS_RECOVERY_ROOT', '/data/code/personal/research/forma/working/manus-source-recovery'))
    source = 'var x = __lazy(42);\nfunction Good(){const f=(x)=><div/>;return <x.Widget/>}\nfunction Mixed(){return <><x.Widget/>{[1].map((x)=><x.Widget/>)}</>}\n'
    with tempfile.TemporaryDirectory(prefix='manus-lexical-test-') as tmp:
        directory = Path(tmp)
        file, graph, output = directory / 'source.tsx', directory / 'graph.json', directory / 'result.json'
        file.write_text(source)
        digest = hashlib.sha256(source.encode()).hexdigest()
        graph.write_text(json.dumps({'references': [{'source_node': '9:' + name, 'source_file': str(file), 'source_line': line, 'source_sha256': digest, 'tag': 'x.Widget', 'alias': 'x', 'alias_candidates': ['42'], 'export': 'Widget', 'resolution': 'ambiguous-lexical-binding'} for name, line in [('Good', 2), ('Mixed', 3)]]}))
        command = ['node', 'scripts/inventory_manus_lexical.cjs', str(recovery), str(output), str(graph)]
        subprocess.run(command, check=True, capture_output=True, text=True)
        result = {item['source_node']: item for item in json.loads(output.read_text())['results']}
        assert result['9:Good']['resolution'] == 'verified-outer-lazy' and result['9:Good']['module'] == '42'
        assert result['9:Mixed']['resolution'] == 'unresolved-lexical' and len(result['9:Mixed']['uses']) == 2
        file.write_text(source + '\n')
        assert subprocess.run(command, capture_output=True).returncode != 0, 'stale source must be rejected'
    print('PASS lexical scope disambiguation, mixed bindings and source digest')


if __name__ == '__main__':
    main()
