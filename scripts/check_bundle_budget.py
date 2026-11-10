#!/usr/bin/env python3
"""Guard the compiled delivery from regrowing the chunks this project already paid down."""
from __future__ import annotations

import gzip
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
BUDGETS = {
    # Ratchet: current measured size plus a small margin, so the payload cannot creep back.
    'dist/desktop': (24 * 1024 * 1024, int(7.6 * 1024 * 1024)),
    'dist/mobile': (11 * 1024 * 1024, int(3.7 * 1024 * 1024)),
    'dist/desktop/plugins/team.ui.*.js': (7 * 1024 * 1024, int(1.55 * 1024 * 1024)),
}


def measure(directory: Path):
    total = gzip_total = 0
    largest = largest_name, largest_gzip = '', 0
    for file in directory.rglob('*'):
        if not file.is_file():
            continue
        raw = file.stat().st_size
        total += raw
        try:
            compressed = len(gzip.compress(file.read_bytes(), compresslevel=6))
        except OSError:
            compressed = raw
        gzip_total += compressed
        if compressed > largest_gzip:
            largest, largest_gzip = str(file), compressed
    return total, gzip_total, largest, largest_gzip


def main() -> int:
    if not (DIST / 'desktop/index.html').is_file() or not (DIST / 'mobile/index.html').is_file():
        print('SKIP bundle budget: dist is not built')
        return 0
    failures = []
    for name in ('dist/desktop', 'dist/mobile'):
        total, gzip_total, largest, largest_gzip = measure(ROOT / name)
        raw_budget, gzip_budget = BUDGETS[name]
        print(f'{name}: raw {total / 1024 / 1024:.2f} MiB · gzip {gzip_total / 1024 / 1024:.2f} MiB · largest gzip {largest_gzip / 1024:.1f} KiB ({Path(largest).name})')
        if total > raw_budget:
            failures.append(f'{name} raw {total} exceeds {raw_budget}')
        if gzip_total > gzip_budget:
            failures.append(f'{name} gzip {gzip_total} exceeds {gzip_budget}')
    entries = sorted(Path(DIST).glob('desktop/plugins/team.ui.*.js'))
    if len(entries) != 1:
        failures.append(f'expected one team.ui bundle, found {len(entries)}')
    else:
        raw = entries[0].stat().st_size
        compressed = len(gzip.compress(entries[0].read_bytes(), compresslevel=6))
        raw_budget, gzip_budget = BUDGETS['dist/desktop/plugins/team.ui.*.js']
        print(f'team.ui: raw {raw / 1024 / 1024:.2f} MiB · gzip {compressed / 1024 / 1024:.2f} MiB')
        if raw > raw_budget:
            failures.append(f'team.ui raw {raw} exceeds {raw_budget}')
        if compressed > gzip_budget:
            failures.append(f'team.ui gzip {compressed} exceeds {gzip_budget}')
        print(f'team.ui sha256 {hashlib.sha256(entries[0].read_bytes()).hexdigest()[:12]}')
    if failures:
        print('FAIL bundle budget', file=sys.stderr)
        for failure in failures:
            print(' -', failure, file=sys.stderr)
        return 1
    print('PASS bundle budget')
    return 0


if __name__ == '__main__':
    sys.exit(main())
