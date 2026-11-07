#!/usr/bin/env python3
"""Freeze and verify delivery rendering specs so component metrics cannot drift silently.

The oracle answers "what does the reference do"; this gate answers "did our numbers move since
the last reviewed freeze". Snapshots live in `tests/spec/<state>.json` with a manifest carrying
the sha256 of each file; `--verify` re-captures the state through `delivery_snapshot.py` and diffs
it against the frozen copy with the same property rules as `spec_diff.py`.

    python3 scripts/spec_freeze.py --write           # freeze current rendering
    python3 scripts/spec_freeze.py --verify          # compare current rendering with the freeze
"""
from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STATES = ROOT / 'scripts/fixtures/delivery-states.json'
SPECS = ROOT / 'tests/spec'
MANIFEST = SPECS / 'manifest.json'
SNAPSHOT = ROOT / 'reports/delivery-snapshot'
sys.path.insert(0, str(ROOT / 'scripts'))

from spec_diff import compare  # noqa: E402


def capture(names: list) -> dict:
    command = [sys.executable, str(ROOT / 'scripts/delivery_snapshot.py'), '--all']
    subprocess.run(command, cwd=str(ROOT), check=True, capture_output=True, text=True)
    specs = {}
    for name in names:
        path = SNAPSHOT / name / 'spec.json'
        if not path.is_file():
            raise SystemExit('snapshot missing for state ' + name)
        specs[name] = json.loads(path.read_text())
    return specs


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--verify', action='store_true')
    parser.add_argument('--state', action='append', default=[])
    args = parser.parse_args()
    states = json.loads(STATES.read_text())['states']
    names = [state['name'] for state in states]
    if args.state:
        names = [name for name in names if name in set(args.state)]
        if not names:
            raise SystemExit('unknown state filter')
    if not args.write and not args.verify:
        parser.error('pass --write or --verify')
    SPECS.mkdir(parents=True, exist_ok=True)
    if args.write:
        specs = capture(names)
        manifest = {'schema': 1, 'note': 'Frozen delivery specs; regenerate only after reviewing the diff.',
                    'states': {}}
        for name in names:
            path = SPECS / (name + '.json')
            path.write_text(json.dumps(specs[name], ensure_ascii=False, indent=1) + '\n')
            manifest['states'][name] = {'sha256': hashlib.sha256(path.read_bytes()).hexdigest(),
                                        'nodes': len(specs[name]['nodes']),
                                        'viewport': specs[name]['viewport']}
        MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n')
        print('froze ' + str(len(names)) + ' delivery spec(s) in ' + str(SPECS.relative_to(ROOT)))
        return 0
    manifest = json.loads(MANIFEST.read_text())
    specs = capture(names)
    failures = 0
    for name in names:
        frozen_path = SPECS / (name + '.json')
        entry = manifest['states'].get(name)
        if not entry or not frozen_path.is_file():
            print(name + ': missing freeze; run --write', file=sys.stderr)
            failures += 1
            continue
        if hashlib.sha256(frozen_path.read_bytes()).hexdigest() != entry['sha256']:
            print(name + ': frozen spec changed on disk; regenerate with --write', file=sys.stderr)
            failures += 1
            continue
        frozen = json.loads(frozen_path.read_text())
        result = compare(frozen['nodes'], specs[name]['nodes'])
        drift = result['offenderCount'] + result['onlyReferenceCount'] + result['onlyDeliveryCount']
        status = 'PASS' if drift == 0 else 'DRIFT'
        print(name + ': ' + status + ' · nodes ' + str(len(specs[name]['nodes']))
              + ' · offenders ' + str(result['offenderCount'])
              + ' · only-frozen ' + str(result['onlyReferenceCount'])
              + ' · only-live ' + str(result['onlyDeliveryCount']))
        if drift:
            failures += 1
            for offender in result['offenders'][:5]:
                print('    ' + (offender['text'] or offender['key'])[:32] + ' → ' + ', '.join(offender['changed']))
    if failures:
        print('spec drift in ' + str(failures) + ' state(s); review with scripts/spec_diff.py before re-freezing', file=sys.stderr)
        return 1
    print('PASS frozen specs: ' + str(len(names)) + ' state(s) unchanged')
    return 0


if __name__ == '__main__':
    sys.exit(main())
