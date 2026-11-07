#!/usr/bin/env python3
"""Derive a style contract for every catalogued symbol from the recovered source.

The recovered modules keep their Tailwind class strings intact, and the reference build ships the
compiled `tailwind.css` (5112 rules) plus `tokens.css` (500 variables). A symbol's classes can
therefore be resolved to concrete declarations without running the reference:
`flex h-[48px] rounded-[10px] bg-[var(--menu)]` → `height:48px; border-radius:10px; background:var(--menu)`.

This is the scalable half of the parity story: the gallery gives exact rendering for 24 curated
components, while this contract covers every symbol that has a source line in the recovered tree.

    python3 scripts/reference_contracts.py [--limit N] [--json]
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from replication_scope import body_slice  # shared, brace-accurate body extraction

ROOT = Path(__file__).resolve().parents[1]
RECOVERY = Path('/data/code/references/legacy/manus-source-recovery/recovered')
TAILWIND = RECOVERY / 'app/dist/tailwind.css'
CATALOG = ROOT / 'reports/summary/manus-component-catalog.json'
INDEX = ROOT / 'reports/ui-iteration/manus-component-inventory-20261030/component-index.md'
OUT = ROOT / 'reports/summary/reference-contracts.json'
UTILITY = re.compile(r'\.((?:[a-zA-Z0-9_-]|\\.)+?)\{([^{}]*)\}')
CLASS_CALL = re.compile(r'(?:cn|clsx|classNames)\(\s*["\']([^"\']+)["\']')
CLASS_ATTR = re.compile(r'className\s*:\s*["\']([^"\']+)["\']')
# Variant/descendant selectors cannot be attributed to a single element, so they are skipped
# instead of being silently flattened into the element's own declarations.
SKIP_SELECTOR = re.compile(r'[ :>+~]')


def load_utilities() -> dict:
    css = TAILWIND.read_text(encoding='utf-8', errors='replace')
    table = {}
    for selector, body in UTILITY.findall(css):
        name = selector.replace('\\', '')
        if SKIP_SELECTOR.search(name):
            continue
        table[name] = [declaration.strip() for declaration in body.split(';') if declaration.strip()]
    return table


def read_symbols() -> list:
    rows = []
    for line in INDEX.read_text().splitlines():
        if not line.startswith('| ['):
            continue
        cells = [cell.strip() for cell in line.strip().strip('|').split('|')]
        if len(cells) < 7:
            continue
        match = re.match(r'\[([^\]]+)\]\(([^)]+)\)', cells[0])
        if not match:
            continue
        symbol, link = match.group(1), match.group(2)
        module, _, number = link.rpartition(':')
        module = module.rsplit('/', 1)[-1].removesuffix('.tsx')
        rows.append({'symbol': symbol, 'family': cells[1], 'status': cells[6],
                     'module': module.rsplit('/', 1)[-1], 'line': int(number) if number.isdigit() else None})
    return rows


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--limit', type=int, default=0)
    parser.add_argument('--json', action='store_true')
    args = parser.parse_args()
    if not TAILWIND.is_file():
        print('recovered tailwind.css not found at ' + str(TAILWIND) + '; contract extraction skipped')
        return 0
    utilities = load_utilities()
    catalog = json.loads(CATALOG.read_text())
    business = {row['symbol'] for row in catalog['components'] if row.get('role') == 'business'}
    symbols = [row for row in read_symbols() if row['symbol'] in business and row['line']]
    by_module: dict = {}
    for row in symbols:
        by_module.setdefault(row['module'], []).append(row)
    results = []
    for module, rows in by_module.items():
        path = RECOVERY / 'modules' / (module + '.tsx')
        if not path.is_file():
            for row in rows:
                results.append({**row, 'classes': [], 'declarations': {}, 'coverage': 0.0, 'note': 'module source missing'})
            continue
        lines = path.read_text(encoding='utf-8', errors='replace').splitlines()
        rows.sort(key=lambda row: row['line'] or 0)
        for index, row in enumerate(rows):
            start = row['line'] - 1
            region = body_slice(lines, start)
            classes = []
            for pattern in (CLASS_CALL, CLASS_ATTR):
                for body in pattern.findall(region):
                    classes.extend(part for part in body.split() if part)
            declarations: dict = {}
            resolved = 0
            for token in classes:
                value = utilities.get(token)
                if not value:
                    continue
                resolved += 1
                for declaration in value:
                    name, _, content = declaration.partition(':')
                    if not name or name.startswith('--'):
                        continue
                    declarations.setdefault(name.strip(), []).append(content.strip())
            results.append({**row, 'classes': sorted(set(classes))[:40], 'declarations': declarations,
                            'coverage': round(resolved / len(set(classes)), 3) if classes else 0.0})
    total = len(results)
    with_contracts = [row for row in results if row['declarations']]
    families: dict = {}
    for row in results:
        family = families.setdefault(row['family'], {'symbols': 0, 'withContracts': 0, 'properties': 0})
        family['symbols'] += 1
        if row['declarations']:
            family['withContracts'] += 1
            family['properties'] += len(row['declarations'])
    report = {
        'schema': 1,
        'method': 'Static resolution of recovered Tailwind classes against the reference tailwind.css; a contract lists the declarations a symbol owns. Variant/descendant selectors are skipped, so coverage below 1 marks tokens that need the running oracle.',
        'tailwindRules': len(utilities),
        'symbols': total,
        'withContracts': len(with_contracts),
        'families': dict(sorted(families.items(), key=lambda item: -item[1]['withContracts'])),
        'rows': results,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(report, ensure_ascii=False, indent=1) + '\n')
    print('contracts: ' + str(len(with_contracts)) + '/' + str(total) + ' symbols from '
          + str(report['tailwindRules']) + ' reference utilities')
    for name, stat in list(report['families'].items())[:10]:
        print('  %-46s %2d/%-2d symbols · %d properties' % (name[:46], stat['withContracts'], stat['symbols'], stat['properties']))
    if args.json:
        print(json.dumps({'symbols': total, 'withContracts': len(with_contracts)}))
    return 0


if __name__ == '__main__':
    sys.exit(main())
