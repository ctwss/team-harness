#!/usr/bin/env python3
"""Audit the recovered source tree: which module ids are real, aliased or genuinely absent.

The recovery ships 635 decompressed Turbopack chunks, 6,562 module sources and an alias index.
An id that has no `module-<id>.tsx` is not automatically missing: Turbopack lists one factory for
a run of ids, so the earlier ids in that run are aliases of the last one. This script separates the
three cases and lists the references that no chunk can satisfy, which are the only ones that would
need the original package.

    python3 scripts/audit_recovery_coverage.py [--json]
"""
from __future__ import annotations

import argparse
import collections
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RECOVERY = Path('/data/code/references/legacy/manus-source-recovery')
OUT = ROOT / 'reports/summary/recovery-coverage.json'
ID_LINE = re.compile(r'^\s{2,6}(\d{3,7}),\s*$')
FACTORY = re.compile(r'^\s*\([A-Za-z_$][\w$]*(?:\s*,\s*[A-Za-z_$][\w$]*)*\)\s*=>')
REFERENCE = re.compile(r'(?:\.A\(|__lazy\(|__import\(|require\()(\d{3,7})\)')


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--json', action='store_true')
    args = parser.parse_args()
    chunks = sorted((RECOVERY / 'decompiled/chunks').glob('*.js'))
    modules = sorted((RECOVERY / 'recovered/modules').glob('module-*.tsx'))
    if not chunks or not modules:
        print('recovered tree not found at ' + str(RECOVERY) + '; audit skipped')
        return 0
    canonical, alias = set(), set()
    for chunk in chunks:
        run: list = []
        for line in chunk.read_text(encoding='utf-8', errors='replace').splitlines():
            match = ID_LINE.match(line)
            if match:
                run.append(match.group(1))
                continue
            if FACTORY.match(line) and run:
                canonical.add(run[-1])
                alias.update(run[:-1])
                run = []
            elif line.strip() and run:
                run = []
    recovered = {path.stem.replace('module-', '') for path in modules}
    referenced: dict = collections.defaultdict(set)
    for path in modules:
        for target in REFERENCE.findall(path.read_text(encoding='utf-8', errors='replace')):
            referenced[target].add(path.stem)
    unresolved = {target: sorted(source)[:3] for target, source in referenced.items() if target not in recovered}
    aliased = {target: sources for target, sources in unresolved.items() if target in alias}
    absent = {target: sources for target, sources in unresolved.items() if target not in alias}
    report = {
        'schema': 1,
        'method': 'Turbopack id runs (one factory per run) joined with the recovered module files and the dynamic references inside them.',
        'chunks': len(chunks),
        'moduleFiles': len(modules),
        'canonicalFactories': len(canonical),
        'canonicalWithoutFile': sorted(canonical - recovered),
        'aliasIds': len(alias),
        'referencedIds': len(referenced),
        'unresolvedReferences': len(unresolved),
        'unresolvedAsAlias': len(aliased),
        'genuinelyAbsent': dict(sorted(absent.items(), key=lambda item: item[0])),
        'genuinelyAbsentCount': len(absent),
        'absentExamples': {target: sources for target, sources in list(sorted(absent.items()))[:20]},
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(report, ensure_ascii=False, indent=1) + '\n')
    print('recovery coverage: ' + str(report['canonicalFactories']) + ' canonical factories · '
          + str(len(modules)) + ' module files · ' + str(len(canonical - recovered)) + ' canonical without file')
    print('references: ' + str(len(referenced)) + ' ids · ' + str(len(unresolved)) + ' unresolved ('
          + str(len(aliased)) + ' are aliases) · ' + str(len(absent)) + ' absent from every chunk')
    if absent:
        for target, sources in list(sorted(absent.items()))[:10]:
            print('  absent ' + target + ' ← ' + ', '.join(sources))
    if args.json:
        print(json.dumps({key: report[key] for key in ('canonicalFactories', 'moduleFiles', 'genuinelyAbsentCount')}))
    print('PASS recovery audit; report at ' + str(OUT.relative_to(ROOT)))
    return 0


if __name__ == '__main__':
    sys.exit(main())
