#!/usr/bin/env python3
"""Build a per-family specification pack from the reviewed Manus inventory.

The pack is a working artifact: it joins the reviewed symbol index with the static
structure index (tags, handlers, hooks, copy, line ranges) so an implementation can be
written against a concrete checklist instead of re-reading whole recovered modules.
The recovered source stays in its own read-only checkout; the pack only references it.
"""
import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INVENTORY = ROOT / 'reports/ui-iteration/manus-component-inventory-20261030'


def slug(name: str) -> str:
    return re.sub(r'[^\w\u4e00-\u9fff]+', '-', name).strip('-')[:80]


def classify(status: str) -> str:
    if '图标' in status:
        return 'iconOnly'
    if '已双端实现' in status or '已实现' in status:
        return 'implemented'
    if '部分实现' in status:
        return 'partial'
    if '未实现' in status or '尚无等价' in status:
        return 'missing'
    return 'reviewedOnly'


def load_index():
    rows = {}
    for line in (INVENTORY / 'component-index.md').read_text().splitlines():
        if not line.startswith('| ['):
            continue
        cells = [cell.strip() for cell in line.strip('|').split('|')]
        if len(cells) < 7:
            continue
        match = re.search(r'\]\(([^)]+)\)', cells[0])
        rows[cells[0].split(']')[0].lstrip('[')] = {
            'family': cells[1], 'shape': cells[2], 'status': cells[6],
            'source': match.group(1) if match else None,
        }
    return rows


def build_pack(family: str):
    index = load_index()
    structure = json.loads((INVENTORY / 'nested-structure.json').read_text())
    symbols = []
    for component in structure['components']:
        families = component.get('nearest_families') or []
        if family not in families:
            continue
        symbol = component['symbol']
        meta = index.get(symbol, {})
        symbols.append({
            'symbol': symbol,
            'bucket': classify(meta.get('status', '')),
            'line': component.get('line'),
            'endLine': component.get('end_line'),
            'staticShape': component.get('static_shape'),
            'tags': component['structure'].get('tags', []),
            'handlers': component['structure'].get('handlers', []),
            'hooks': component['structure'].get('hooks', []),
            'messages': component['structure'].get('messages', []),
            'conditionalNodes': component['structure'].get('conditional_nodes', 0),
            'dynamicLoads': component['structure'].get('dynamic_loads', []),
            'review': (component.get('review') or {}).get('status'),
            'source': meta.get('source'),
        })
    counts = {}
    for row in symbols:
        counts[row['bucket']] = counts.get(row['bucket'], 0) + 1
    return {
        'family': family,
        'source': structure['source'],
        'sourceSha256': structure['source_sha256'],
        'method': 'Joined reviewed symbol status with the static structure index; line ranges point into the read-only recovered module.',
        'counts': {'symbols': len(symbols), **counts},
        'symbols': symbols,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('family')
    parser.add_argument('--out-dir', type=Path, default=ROOT / 'reports/manus-specs')
    args = parser.parse_args()
    pack = build_pack(args.family)
    if not pack['symbols']:
        raise SystemExit('family not found in nested structure index')
    target = args.out_dir / (slug(args.family) + '.json')
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(pack, ensure_ascii=False, indent=1) + '\n')
    print(target, pack['counts'])


if __name__ == '__main__':
    main()
