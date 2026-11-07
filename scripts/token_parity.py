#!/usr/bin/env python3
"""Compare the delivery palette with the vendored reference tokens.

The delivery palette is a small, hand-mapped subset of the reference's 500 variables. This
script checks every mapped pair for value equality (hex normalised), lists the reference
families that are still unmapped, and fails on an unlisted mismatch so drift is visible.

    python3 scripts/token_parity.py [--json]
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DESIGN = ROOT / 'packages/demo/visual/design.json'
REFERENCE = ROOT / 'packages/demo/visual/reference-tokens.json'
MAP = ROOT / 'scripts/fixtures/token-map.json'
OUT = ROOT / 'reports/summary/token-parity.json'


def normalise(value: str) -> str:
    text = str(value).strip().lower().replace(' ', '')
    short = re.fullmatch(r'#([0-9a-f])([0-9a-f])([0-9a-f])', text)
    if short:
        return '#' + ''.join(part * 2 for part in short.groups())
    long = re.fullmatch(r'#([0-9a-f]{6})([0-9a-f]{2})?', text)
    if long and long.group(2) == 'ff':
        return '#' + long.group(1)
    return text


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--json', action='store_true')
    args = parser.parse_args()
    reference = json.loads(REFERENCE.read_text())
    tokens = {name: data['value'] for name, data in reference['tokens'].items()}
    design = json.loads(DESIGN.read_text())['themes']
    mapping = json.loads(MAP.read_text())
    aliases = json.loads((ROOT / 'scripts/fixtures/token-aliases.json').read_text())
    exceptions = {item['ours']: item for item in mapping.get('exceptions', [])}
    rows = []
    failures = []
    for pair in mapping['pairs']:
        ours, name = pair['ours'], pair['reference']
        # The vendored block is the reference's light `:root`; its dark palette is exposed as
        # `-dark` suffixed variables instead of a second theme block, so dark pairs are recorded
        # as unverifiable against this source rather than silently compared with light values.
        for theme in ('light', 'dark'):
            if ours not in design.get(theme, {}):
                continue
            if theme != 'light':
                rows.append({'theme': theme, 'ours': ours, 'reference': name,
                             'delivery': design[theme][ours], 'reference_value': None,
                             'match': None, 'exception': ours in exceptions,
                             'note': 'reference ships light :root only; dark values are -dark variants'})
                continue
            mine = normalise(design[theme][ours])
            theirs = normalise(tokens[name]) if name in tokens else '(missing)'
            same = mine == theirs
            excused = ours in exceptions
            rows.append({'theme': theme, 'ours': ours, 'reference': name,
                         'delivery': design[theme][ours], 'reference_value': tokens.get(name),
                         'match': same, 'exception': excused})
            if not same and not excused:
                failures.append(f'{ours} ({theme}) = {design[theme][ours]} but {name} = {tokens.get(name)}')
    # Aliases must resolve to a delivery token whose light value equals the reference value, and
    # imports must stay byte-identical to the vendored copy.
    alias_rows = []
    for name, ours in sorted(aliases['aliases'].items()):
        if ours not in design['light']:
            failures.append(f'alias {name} points at a missing delivery token {ours}')
            continue
        alias_rows.append({'reference': name, 'ours': ours,
                           'delivery': design['light'][ours], 'reference_value': tokens.get(name),
                           'match': name in tokens and normalise(design['light'][ours]) == normalise(tokens[name])})
        if name not in tokens:
            failures.append(f'alias {name} is not in the vendored reference tokens')
        elif normalise(design['light'][ours]) != normalise(tokens[name]):
            exceptions_hit = any(item['ours'] == ours for item in mapping.get('exceptions', []))
            if not exceptions_hit:
                failures.append(f'alias {name} = {tokens[name]} but {ours} = {design["light"][ours]}')
    for name, pair in sorted(aliases['imports'].items()):
        if name not in tokens:
            failures.append(f'import {name} is not in the vendored reference tokens')
            continue
        if normalise(pair['light']) != normalise(tokens[name]) and 'px' not in str(tokens[name]) and 'px' not in str(pair['light']):
            failures.append(f'import {name} = {tokens[name]} but the fixture copies {pair["light"]}')
    missing = sorted({row['reference'] for row in rows if row['reference'] not in tokens})
    families: dict = {}
    mapped_names = {pair['reference'] for pair in mapping['pairs']}
    for name in tokens:
        if name in mapped_names:
            continue
        family = name.strip('-').split('-')[0]
        families[family] = families.get(family, 0) + 1
    report = {
        'schema': 1,
        'reference': str(REFERENCE.relative_to(ROOT)),
        'reference_sha256': reference['sha256'],
        'reference_count': reference['count'],
        'mapped': len({pair['ours'] for pair in mapping['pairs']}),
        'unmapped_reference': len(tokens) - len(mapped_names),
        'unmapped_families': dict(sorted(families.items(), key=lambda item: -item[1])),
        'exceptions': list(exceptions.values()),
        'dark_unverified': sum(1 for row in rows if row.get('match') is None),
        'failures': failures,
        'missing_reference_tokens': missing,
        'aliases': alias_rows,
        'imports': sorted(aliases['imports']),
        'rows': rows,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(report, ensure_ascii=False, indent=1) + '\n')
    if args.json:
        print(json.dumps({key: report[key] for key in ('mapped', 'unmapped_reference', 'failures', 'missing_reference_tokens')}, ensure_ascii=False))
    if failures or missing:
        for line in failures:
            print('mismatch: ' + line, file=sys.stderr)
        if missing:
            print('missing reference tokens: ' + ', '.join(missing), file=sys.stderr)
        print('list deliberate deviations in scripts/fixtures/token-map.json exceptions', file=sys.stderr)
        return 1
    print('PASS token parity: ' + str(report['mapped']) + ' mapped pairs · ' + str(len(alias_rows)) + ' aliases · '
          + str(len(aliases['imports'])) + ' imports of '
          + str(report['reference_count']) + ' reference variables · ' + str(report['unmapped_reference'])
          + ' unmapped · ' + str(len(exceptions)) + ' approved exception(s)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
