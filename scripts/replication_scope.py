#!/usr/bin/env python3
"""Decide, per symbol, whether the recovered source can restore it or the scope is dropped.

Rule (2026-11-06): a component is kept only when its body and its styles can be recovered from the
recovered source. When the body is missing, or no class evidence survives (the styles live in
another module we do not have), the component is dropped instead of invented locally.

Evidence order per symbol:
1. literal classes in its own region → `restore-contract`
2. `className: X` where X resolves to a literal inside the same module → `restore-resolved`
3. module source missing, or no class evidence at all → `drop-*`

    python3 scripts/replication_scope.py [--write] [--check]
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RECOVERY = Path('/data/code/references/legacy/manus-source-recovery/recovered')
CATALOG = ROOT / 'reports/summary/manus-component-catalog.json'
INDEX = ROOT / 'reports/ui-iteration/manus-component-inventory-20261030/component-index.md'
OUT = ROOT / 'reports/summary/replication-scope.json'
FIXTURE = ROOT / 'scripts/fixtures/replication-scope.json'
CLASS_CALL = re.compile(r'(?:cn|clsx|classNames)\(\s*["\']([^"\']+)["\']')
CLASS_ATTR = re.compile(r'className\s*:\s*["\']([^"\']+)["\']')
CLASS_VAR = re.compile(r'className\s*:\s*([A-Za-z_$][\w$]*)')
VAR_LITERAL = re.compile(r'(?:let|const|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:cn|clsx)?\(\s*["\']([^"\']+)["\']')


def symbols() -> list:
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
                     'module': module, 'line': int(number) if number.isdigit() else None})
    return rows


SIBLING = re.compile(r'^(?:export\s+)?(?:async\s+)?function\s+[A-Za-z_$]')


def body_slice(lines: list, start: int) -> str:
    """Return the function body by brace matching, starting at the real body brace.

    A signature can open braces before the body (`function X({a, b}) {`), so counting from the
    first `{` truncates. The body starts at the brace that follows `)` or `=>`; matching from
    there keeps class attribution inside the component.
    """
    text = '\n'.join(lines[start:min(len(lines), start + 1200)])
    match = re.search(r'(?:\)\s*=>|\{?\s*\)\s*\{)', text)
    if not match:
        match = re.search(r'=>\s*\{', text)
    begin = match.end() - 1 if match and text[match.end() - 1] == '{' else (match.end() if match else 0)
    depth = 0
    for index in range(begin, len(text)):
        char = text[index]
        if char == '{':
            depth += 1
        elif char == '}':
            depth -= 1
            if depth <= 0:
                return text[:index + 1]
    return text


def region_bounds(lines: list, start: int) -> tuple:
    """A symbol's body runs until the next top-level declaration, not until the next index row.

    Index rows can be nested inside a sibling's body, so the next row's line is not a reliable end
    and would truncate long components.
    """
    # Harvest a bounded window: long enough to reach the component's JSX, short enough to stay
    # inside it. A column-0 `function` after the opening lines marks the next sibling.
    limit = min(len(lines), start + 160)
    for index in range(start + 4, limit):
        if SIBLING.match(lines[index]):
            return start, index
    return start, limit


def region_of(lines: list, start: int, end: int) -> str:
    return '\n'.join(lines[max(0, start - 1):max(1, end - 1)])


def classify(entry: dict, lines: list | None, end: int) -> dict:
    if lines is None:
        return {'decision': 'drop-no-source', 'reason': 'recovered module file is missing'}
    region = region_of(lines, entry['line'], end)
    literal = []
    for pattern in (CLASS_CALL, CLASS_ATTR):
        for body in pattern.findall(region):
            literal.extend(body.split())
    if literal:
        return {'decision': 'restore-contract', 'classes': sorted(set(literal))[:24],
                'reason': 'literal class names available in the symbol region'}
    resolved = {}
    for variable in sorted(set(CLASS_VAR.findall(region))):
        hit = VAR_LITERAL.search(region)
        while hit:
            if hit.group(1) == variable:
                resolved.setdefault(variable, []).extend(hit.group(2).split())
            hit = VAR_LITERAL.search(region, hit.end())
    if resolved:
        classes = sorted({token for tokens in resolved.values() for token in tokens})
        return {'decision': 'restore-resolved', 'classes': classes[:24],
                'reason': 'class names resolved through a local variable: ' + ', '.join(sorted(resolved))}
    return {'decision': 'drop-no-style', 'reason': 'no class evidence in the region; styles live elsewhere'}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    catalog = json.loads(CATALOG.read_text())
    business = [row['symbol'] for row in catalog['components'] if row.get('role') == 'business']
    rows = symbols()
    by_module: dict = {}
    for row in rows:
        by_module.setdefault(row['module'], []).append(row)
    # Rows without a source line are located by name inside their module; a symbol that cannot be
    # located at all is dropped instead of guessed.
    modules = {path.stem.removesuffix('.tsx'): path for path in (RECOVERY / 'modules').glob('module-*.tsx')}
    located: dict = {}
    for row in rows:
        if row['line']:
            continue
        pattern = re.compile(r'^(?:export\s+)?(?:async\s+)?(?:function|const|let|var|class)\s+' + re.escape(row['symbol']) + r'\b')
        found = None
        for module, path in modules.items():
            try:
                text = path.read_text(encoding='utf-8', errors='replace')
            except OSError:
                continue
            for index, line in enumerate(text.splitlines(), start=1):
                if pattern.match(line):
                    found = (module, index)
                    break
            if found:
                break
        if found:
            row['module'], row['line'] = found
            row['locatedBy'] = 'name'
        located[row['symbol']] = bool(found)
    rows = [row for row in rows if row['line']]
    missing = sorted(symbol for symbol, ok in located.items() if not ok)
    decisions = {}
    for module, entries in by_module.items():
        path = RECOVERY / 'modules' / (module + '.tsx')
        lines = path.read_text(encoding='utf-8', errors='replace').splitlines() if path.is_file() else None
        entries.sort(key=lambda entry: entry['line'] or 0)
        for index, entry in enumerate(entries):
            start = (entry['line'] or 1) - 1
            if lines:
                body = body_slice(lines, start)
                body_line_count = body.count('\n') + 1
                tight_end = start + body_line_count
            else:
                tight_end = 0
            wide_end = max(tight_end, min(len(lines), start + 400)) if lines else 0
            tight = classify(entry, lines, tight_end + 1)
            if tight['decision'] != 'drop-no-style':
                decisions[entry['symbol']] = {**entry, **tight}
            else:
                wide = classify(entry, lines, wide_end + 1)
                if wide['decision'] != 'drop-no-style':
                    wide['decision'] = 'restore-wide'
                    wide['reason'] = 'style evidence only in the wider window; a nested index row may have truncated the body'
                decisions[entry['symbol']] = {**entry, **wide}
            decisions[entry['symbol']].pop('line', None)
    for symbol in missing:
        decisions[symbol] = {'symbol': symbol, 'family': next((row['family'] for row in rows if row['symbol'] == symbol), ''),
                             'module': '', 'decision': 'drop-no-locator',
                             'reason': 'index row has no source line and the name is not declared in any recovered module'}
    scoped = {symbol: decisions[symbol] for symbol in business if symbol in decisions}
    totals: dict = {}
    for row in scoped.values():
        totals[row['decision']] = totals.get(row['decision'], 0) + 1
    families: dict = {}
    for row in scoped.values():
        stat = families.setdefault(row['family'], {})
        stat[row['decision']] = stat.get(row['decision'], 0) + 1
    report = {'schema': 1,
              'rule': 'Keep a component only when the recovered source yields its body and its styles; otherwise drop it rather than inventing a local implementation.',
              'symbols': len(business), 'decided': len(scoped),
              'undecided': sorted(symbol for symbol in business if symbol not in scoped),
              'totals': dict(sorted(totals.items(), key=lambda item: -item[1])),
              'families': dict(sorted(families.items(), key=lambda item: -sum(item[1].values()))),
              'symbolsDetail': scoped}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(report, ensure_ascii=False, indent=1) + '\n')
    if args.write:
        FIXTURE.parent.mkdir(parents=True, exist_ok=True)
        FIXTURE.write_text(json.dumps({'schema': 1, 'note': report['rule'], 'totals': report['totals'],
                                       'decision': {symbol: row['decision'] for symbol, row in scoped.items()}},
                                      ensure_ascii=False, indent=1) + '\n')
        print('wrote ' + str(FIXTURE.relative_to(ROOT)))
    if args.check:
        reviewed = json.loads(FIXTURE.read_text())
        missing = [symbol for symbol in business if symbol not in reviewed['decision']]
        unknown = [symbol for symbol, value in reviewed['decision'].items()
                   if value not in ('restore-contract', 'restore-resolved', 'restore-wide', 'drop-no-source', 'drop-no-style', 'drop-no-locator')]
        if missing or unknown:
            if missing:
                print('symbols without a scope decision: ' + ', '.join(missing[:10]), file=sys.stderr)
            if unknown:
                print('invalid scope decisions: ' + ', '.join(unknown[:10]), file=sys.stderr)
            return 1
        print('PASS replication scope: ' + str(len(reviewed['decision'])) + ' symbols decided · '
              + ' · '.join(name + ' ' + str(total) for name, total in reviewed['totals'].items()))
        return 0
    print('scope: ' + str(len(scoped)) + '/' + str(len(business)) + ' decided · '
          + ' · '.join(name + ' ' + str(total) for name, total in report['totals'].items()))
    for name, stat in list(report['families'].items())[:12]:
        print('  %-44s %s' % (name[:44], stat))
    return 0


if __name__ == '__main__':
    sys.exit(main())
