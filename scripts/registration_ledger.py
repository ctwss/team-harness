#!/usr/bin/env python3
"""Register every catalogued symbol with one disposition and a reason.

The ledger is the single answer to "how much is left". Manual entries (verified by hand) are kept
as-is; the rest are classified from machine evidence:

* `insufficient` – the contract gives several values for the same property (a component with two
  visual variants), so a single port would be wrong;
* `unpaired`      – the family has no local renderer, so there is nothing to compare against;
* `pending`      – a single-value contract exists and the family is rendered; the entry carries the
  exact target values that a port must hit.

Symbols dropped by the scope rule (no style evidence in the recovered source) are registered as
`dropped` so the ledger covers all 260 business symbols.

    python3 scripts/registration_ledger.py [--write] [--check]
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / 'reports/summary/manus-component-catalog.json'
CONTRACTS = ROOT / 'reports/summary/reference-contracts.json'
SCOPE = ROOT / 'scripts/fixtures/replication-scope.json'
LEDGER = ROOT / 'scripts/fixtures/replication-decisions.json'
OUT = ROOT / 'reports/summary/replication-decisions.json'
STATUSES = ('ported', 'aligned', 'unpaired', 'unmapped', 'insufficient', 'pending', 'dropped')
# A contract that only states generic layout (display/flex/align) cannot drive a port: it says the
# element is a box, not how it looks. Those symbols are registered as `unmapped` instead of pending.
DISTINCTIVE = ('border-radius', 'font-size', 'line-height', 'height', 'min-height', 'width', 'max-width',
               'padding', 'padding-top', 'padding-left', 'padding-bottom', 'padding-right',
               'background-color', 'border-width', 'border-color')


def uniform(declarations: dict) -> dict:
    """Return {property: value} for properties with exactly one value, and mark the rest mixed."""
    single, mixed = {}, []
    for prop, values in declarations.items():
        distinct = sorted({str(value) for value in values})
        if len(distinct) == 1:
            single[prop] = distinct[0]
        elif len(distinct) > 1:
            mixed.append(prop)
    return {'single': single, 'mixed': mixed}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    catalog = json.loads(CATALOG.read_text())
    business = {row['symbol']: row for row in catalog['components'] if row.get('role') == 'business'}
    contracts = {row['symbol']: row for row in json.loads(CONTRACTS.read_text())['rows']}
    scope = json.loads(SCOPE.read_text())['decision']
    stored = json.loads(LEDGER.read_text())['entries'] if LEDGER.exists() else {}
    # Only hand-verified entries are authoritative; auto-classified ones are recomputed each run so
    # a contract change is reflected instead of being frozen as if a reviewer had confirmed it.
    manual = {symbol: entry for symbol, entry in stored.items() if entry.get('source') == 'manual'}
    ledger: dict = {}
    for symbol, row in business.items():
        family = row['family']
        if symbol in manual:
            ledger[symbol] = {**manual[symbol], 'family': family, 'source': 'manual'}
            continue
        decision = scope.get(symbol)
        if decision in ('drop-no-style', 'drop-no-source', 'drop-no-locator'):
            ledger[symbol] = {'status': 'dropped', 'family': family, 'source': 'scope', 'note': decision}
            continue
        contract = contracts.get(symbol) or {}
        declarations = contract.get('declarations') or {}
        if not declarations:
            ledger[symbol] = {'status': 'insufficient', 'family': family, 'source': 'auto',
                              'note': 'no style declarations recovered in the function body'}
            continue
        split = uniform(declarations)
        distinctive = {prop: value for prop, value in split['single'].items() if prop in DISTINCTIVE}
        if not distinctive and not split['mixed']:
            ledger[symbol] = {'status': 'unmapped', 'family': family, 'source': 'auto',
                              'note': 'contract only describes generic layout'}
            continue
        if split['mixed']:
            ledger[symbol] = {'status': 'insufficient', 'family': family, 'source': 'auto',
                              'note': 'multiple values for ' + ', '.join(split['mixed'])}
        elif not row.get('localRenderer'):
            ledger[symbol] = {'status': 'unpaired', 'family': family, 'source': 'auto',
                              'note': 'family has no local renderer'}
        else:
            ledger[symbol] = {'status': 'pending', 'family': family, 'source': 'auto',
                              'target': distinctive, 'renderer': row.get('localRenderer')}
    totals: dict = {}
    for entry in ledger.values():
        totals[entry['status']] = totals.get(entry['status'], 0) + 1
    report = {'schema': 1, 'symbols': len(ledger), 'totals': dict(sorted(totals.items(), key=lambda item: -item[1])),
              'pending': {symbol: entry for symbol, entry in ledger.items() if entry['status'] == 'pending'},
              'entries': ledger}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(report, ensure_ascii=False, indent=1) + '\n')
    if args.write:
        LEDGER.write_text(json.dumps({'schema': 1,
                                      'note': '逐符号处置台账：manual=人工核对；auto=按契约与渲染器自动分类。pending 携带目标值。',
                                      'entries': ledger}, ensure_ascii=False, indent=1) + '\n')
        print('wrote ' + str(LEDGER.relative_to(ROOT)) + ' with ' + str(len(ledger)) + ' entries')
    if args.check:
        missing = [symbol for symbol in business if symbol not in ledger]
        invalid = [symbol for symbol, entry in ledger.items() if entry['status'] not in STATUSES]
        pending_without_target = [symbol for symbol, entry in ledger.items()
                                  if entry['status'] == 'pending' and not entry.get('target')]
        if missing or invalid or pending_without_target:
            if missing:
                print('symbols without a disposition: ' + ', '.join(missing[:8]), file=sys.stderr)
            if invalid:
                print('invalid dispositions: ' + ', '.join(invalid[:8]), file=sys.stderr)
            if pending_without_target:
                print('pending entries without target: ' + ', '.join(pending_without_target[:8]), file=sys.stderr)
            return 1
        print('PASS registration ledger: ' + str(len(ledger)) + ' symbols · '
              + ' · '.join(name + ' ' + str(total) for name, total in report['totals'].items()))
        return 0
    print('ledger: ' + str(len(ledger)) + ' symbols · '
          + ' · '.join(name + ' ' + str(total) for name, total in report['totals'].items()))
    return 0


if __name__ == '__main__':
    sys.exit(main())
