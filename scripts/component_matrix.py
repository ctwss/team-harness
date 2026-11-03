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
COVERAGE = ROOT / 'reports/summary/2026-11-02-component-coverage.json'


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', type=Path, default=ROOT / 'reports/summary/2026-11-02-family-matrix.json')
    args = parser.parse_args()
    coverage = json.loads(COVERAGE.read_text())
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
            'familyStatus': 'complete' if business and counts['implemented'] == business and total and covered == total else 'partial' if counts['implemented'] else 'gap',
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
