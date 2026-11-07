#!/usr/bin/env python3
"""Vendor the reference token palette so parity can be checked without the recovery tree.

The reference demo ships 500 CSS variables in `recovered/app/dist/tokens.css`. The delivery
cannot read that read-only tree at build or review time, so the palette is copied into
`packages/demo/visual/reference-tokens.json` with its source path, checksum and every
`var()` chain resolved. `--check` fails when the copy drifts from the source.

    python3 scripts/import_reference_tokens.py [--source PATH] [--check]
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SOURCE = Path('/data/code/references/legacy/manus-source-recovery/recovered/app/dist/tokens.css')
TARGET = ROOT / 'packages/demo/visual/reference-tokens.json'
DECLARATION = re.compile(r'^\s*(--[a-z0-9-]+):\s*([^;]+);', re.M)
CHAIN = re.compile(r'var\((--[a-z0-9-]+)(?:,\s*([^)]*))?\)')


def parse(source: Path) -> dict:
    text = source.read_text(encoding='utf-8', errors='replace')
    raw = dict(DECLARATION.findall(text))
    if not raw:
        raise SystemExit('no CSS variables found in ' + str(source))
    resolved: dict = {}
    unresolved: list = []

    def resolve(name: str, seen: tuple = ()) -> str | None:
        if name in resolved:
            return resolved[name]
        value = raw.get(name)
        if value is None:
            return None
        value = value.strip()
        match = CHAIN.fullmatch(value)
        if match and len(seen) < 12:
            inner = resolve(match.group(1), seen + (name,))
            value = inner if inner else (match.group(2) or value).strip()
        resolved[name] = value
        return value

    for name in raw:
        if resolve(name) is None:
            unresolved.append(name)
    return {
        'schema': 1,
        'source': str(source),
        'sha256': hashlib.sha256(source.read_bytes()).hexdigest(),
        'method': 'Verbatim copy of the reference :root block with var() chains resolved; a parity input, not a design claim.',
        'count': len(raw),
        'tokens': {name: {'raw': raw[name].strip(), 'value': resolved.get(name, raw[name].strip())} for name in sorted(raw)},
        'unresolved': sorted(unresolved),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=DEFAULT_SOURCE)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    if not args.source.is_file():
        if args.check:
            print('reference tokens unavailable at ' + str(args.source) + '; keeping the vendored copy')
            return 0
        raise SystemExit('reference token source not found: ' + str(args.source))
    data = parse(args.source)
    if args.check:
        if not TARGET.is_file():
            raise SystemExit('vendored reference tokens are missing: ' + str(TARGET.relative_to(ROOT)))
        current = json.loads(TARGET.read_text())
        if current.get('sha256') != data['sha256'] or current.get('tokens') != data['tokens']:
            changed = sorted(set(data['tokens']) ^ set(current.get('tokens', {})))
            print('reference tokens changed against the vendored copy' + (' (names: ' + ', '.join(changed[:8]) + ')' if changed else ''))
            print('rerun python3 scripts/import_reference_tokens.py after reviewing the change')
            return 1
        print('PASS reference tokens match the vendored copy (' + str(data['count']) + ' variables)')
        return 0
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    TARGET.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
    print('wrote ' + str(TARGET.relative_to(ROOT)) + ' with ' + str(data['count']) + ' variables'
          + (' (' + str(len(data['unresolved'])) + ' unresolved)' if data['unresolved'] else ''))
    return 0


if __name__ == '__main__':
    sys.exit(main())
