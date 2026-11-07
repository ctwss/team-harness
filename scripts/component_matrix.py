#!/usr/bin/env python3
"""Family matrix: symbol status counts joined with local state coverage.

Symbol counts come from the reviewed component index; state coverage comes from the
maintained fixture `scripts/fixtures/component-family-states.json` and only claims a
state when a named local suite asserts it. Everything else stays a gap.
"""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INVENTORY = ROOT / 'reports/ui-iteration/manus-component-inventory-20261030/component-index.md'
STATES = ROOT / 'scripts/fixtures/component-family-states.json'
CATALOG = ROOT / 'reports/summary/manus-component-catalog.json'


def catalog_counts() -> dict:
    """Symbol buckets come from the generated catalog so the matrix cannot drift.

    The previous source was a dated snapshot that stopped matching the reviewed index;
    keeping one generated authority means a family cannot look complete here while the
    catalog says otherwise.
    """
    catalog = json.loads(CATALOG.read_text())
    families = {}
    for row in catalog['components']:
        entry = families.setdefault(row['family'], {'symbols': 0, 'implemented': 0, 'partial': 0,
                                                    'missing': 0, 'iconOnly': 0, 'reviewedOnly': 0,
                                                    'outOfScope': 0})
        entry['symbols'] += 1
        bucket = row.get('bucket')
        if bucket in ('implemented', 'partial', 'missing', 'reviewedOnly', 'outOfScope'):
            entry[bucket] += 1
        if row.get('role') == 'icon':
            entry['iconOnly'] += 1
    return families


def family_status(counts: dict, business: int, total: int, covered: int) -> str:
    """Reviewed-only and icon-only rows are accounted, not unfinished.

    A family is complete when every symbol that needs a local renderer has one and every
    audited state is covered. Rows that exist only as icons or as reviewed duplicates are
    reported as such instead of inflating the gap count.
    """
    if business == 0:
        return 'icons-only'
    if counts['reviewedOnly'] >= business:
        return 'reviewed-only'
    needing = business - counts['reviewedOnly']
    if counts['implemented'] < needing:
        return 'partial' if counts['implemented'] else 'gap'
    if not total:
        return 'no-state-list'
    return 'complete' if covered == total else 'partial'


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', type=Path, default=ROOT / 'reports/summary/2026-11-02-family-matrix.json')
    args = parser.parse_args()
    counts_by_family = catalog_counts()
    coverage = {'families': counts_by_family}
    states = json.loads(STATES.read_text())['families']
    rows = []
    for family, counts in coverage['families'].items():
        business = counts['symbols'] - counts['iconOnly'] - counts.get('outOfScope', 0)
        state = states.get(family)
        covered = sum(1 for item in state['states'] if item['status'] == 'covered') if state else 0
        excluded = sum(1 for item in state['states'] if item['status'] == 'outOfScope') if state else 0
        total = len(state['states']) - excluded if state else 0
        rows.append({
            'family': family,
            'symbols': counts['symbols'],
            'businessSymbols': business,
            'iconOnly': counts['iconOnly'],
            'implemented': counts['implemented'],
            'partial': counts['partial'],
            'missing': counts['missing'],
            'reviewedOnly': counts['reviewedOnly'],
            'outOfScope': counts.get('outOfScope', 0),
            'implementedRatio': round(counts['implemented'] / business, 4) if business else 0,
            'statesCovered': covered,
            'statesTotal': total,
            'statesOutOfScope': excluded,
            'stateRatio': round(covered / total, 4) if total else None,
            'suite': state['suite'] if state else None,
            'familyStatus': family_status(counts, business, total, covered),
        })
    rows.sort(key=lambda row: (-(row['implementedRatio']), -row['statesCovered']))
    result = {
        'schema': 1,
        'method': 'Symbol buckets from the reviewed index; state coverage from the maintained family-state fixture. Only suite-asserted states count as covered.',
        'totals': {
            'families': len(rows),
            'completeFamilies': sum(1 for row in rows if row['familyStatus'] == 'complete'),
            'auditedFamilies': sum(1 for row in rows if row['statesTotal']),
            'statesCovered': sum(row['statesCovered'] for row in rows),
            'statesAudited': sum(row['statesTotal'] for row in rows),
        },
        'families': rows,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(result, ensure_ascii=False, indent=1) + '\n')
    print(json.dumps(result['totals'], ensure_ascii=False))
    for row in rows[:8]:
        print(f"  {row['implementedRatio']*100:5.1f}% impl  states {row['statesCovered']}/{row['statesTotal']}  {row['familyStatus']:8s} {row['family'][:44]}")


if __name__ == '__main__':
    main()
