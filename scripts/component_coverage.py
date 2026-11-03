#!/usr/bin/env python3
"""Mechanical completeness baseline for the recovered Manus conversation inventory.

Reads the reviewed symbol index and reports how many of its symbols are evidenced as
implemented, partial, missing, icon-only or review-only. Counts are symbols, not business
components: wrappers, providers and icons are included and the index itself warns that
"reviewed" does not mean implemented.
"""
import argparse
import collections
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / 'reports/ui-iteration/manus-component-inventory-20261030/component-index.md'

BUCKETS = ('implemented', 'partial', 'missing', 'iconOnly', 'reviewedOnly', 'outOfScope', 'unknown')


def classify(status: str) -> str:
    if '范围外' in status:
        return 'outOfScope'
    if '图标' in status:
        return 'iconOnly'
    if '已双端实现' in status or '已实现' in status:
        return 'implemented'
    if '部分实现' in status:
        return 'partial'
    if '未实现' in status or '尚无等价' in status:
        return 'missing'
    if '已核查' in status:
        return 'reviewedOnly'
    return 'unknown'


def load_rows(path: Path):
    rows = []
    for line in path.read_text().splitlines():
        if not line.startswith('| ['):
            continue
        cells = [cell.strip() for cell in line.strip('|').split('|')]
        if len(cells) < 7:
            continue
        rows.append({'symbol': cells[0], 'family': cells[1], 'shape': cells[2], 'status': cells[6]})
    return rows


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', type=Path, default=ROOT / 'reports/summary/2026-11-02-component-coverage.json')
    args = parser.parse_args()
    rows = load_rows(INDEX)
    if not rows:
        raise SystemExit('component index not found or empty')
    families = collections.defaultdict(lambda: collections.Counter())
    totals = collections.Counter()
    for row in rows:
        bucket = classify(row['status'])
        totals[bucket] += 1
        families[row['family']][bucket] += 1
        families[row['family']]['symbols'] += 1
    business = totals['implemented'] + totals['partial'] + totals['missing'] + totals['reviewedOnly'] + totals['unknown']
    report = {
        'source': str(INDEX.relative_to(ROOT)),
        'method': 'Status keyword classification of the reviewed symbol index; symbols are not business components.',
        'totals': {bucket: totals[bucket] for bucket in BUCKETS} | {'symbols': len(rows), 'businessSymbols': business},
        'ratios': {
            'implementedOfBusiness': round(totals['implemented'] / business, 4) if business else 0,
            'iconShare': round(totals['iconOnly'] / len(rows), 4) if rows else 0,
        },
        'families': {
            name: {
                'symbols': counts['symbols'],
                'implemented': counts['implemented'],
                'partial': counts['partial'],
                'missing': counts['missing'],
                'iconOnly': counts['iconOnly'],
                'reviewedOnly': counts['reviewedOnly'],
                'outOfScope': counts['outOfScope'],
            }
            for name, counts in sorted(families.items(), key=lambda item: (-item[1]['symbols'], item[0]))
        },
        'caveats': [
            'The index warns that a reviewed symbol is not a completed component; wrappers, providers and icons are included.',
            'Classification is mechanical keyword matching and needs per-family verification before it is quoted as progress.',
            'External exports, canvas symbols and video-editor symbols live in separate indexes and are not part of these totals.',
        ],
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(report, ensure_ascii=False, indent=1) + '\n')
    print(json.dumps({k: report['totals'][k] for k in BUCKETS} | {'symbols': len(rows)}, ensure_ascii=False))
    worst = [(name, c['symbols'], c['implemented'], c['partial'], c['reviewedOnly']) for name, c in report['families'].items()][:8]
    for name, symbols, implemented, partial, reviewed in worst:
        print(f'  {symbols:3d} sym  impl={implemented:2d} partial={partial:2d} reviewed={reviewed:3d}  {name[:48]}')


if __name__ == '__main__':
    main()
