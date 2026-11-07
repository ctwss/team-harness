#!/usr/bin/env python3
"""Structured ledger for the local mock boundaries declared in the component table.

Every row of the component table that says a capability is not wired must also say what is
local, so a reader can tell "not replicated" from "replicated with simulation". This script
parses those rows, classifies the boundary, and compares the result with the reviewed
fixture so a new or removed boundary cannot slip in silently.

    python3 scripts/boundary_ledger.py [--check]
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOC = ROOT / 'docs/conversation-ui-design.md'
OUT = ROOT / 'reports/summary/mock-boundaries.json'
FIXTURE = ROOT / 'scripts/fixtures/mock-boundaries.json'
BOUNDARY = re.compile(r'未接入|仍缺|待接入|仍未接入|尚缺')
KINDS = (
    ('remote-service', ('远端', '服务器', '服务端', '异步回执', '真实连接器', '真实连接')),
    ('sdk', ('SDK', '编辑器', '渲染', '编码', '导出', '时间线宿主')),
    ('commerce', ('支付', '商店', '订单', '商家', 'Shopify')),
    ('platform', ('平台', 'Instagram', '社媒', '发布', '账号')),
    ('auth', ('授权', '权限', '密钥', 'BYOK', '登录')),
    ('scheduler', ('调度', '定时', '并发')),
    ('model', ('模型', '生成', '识别', '转写', '麦克风')),
)


def classify(text: str) -> str:
    for name, needles in KINDS:
        if any(needle in text for needle in needles):
            return name
    return 'other'


def strip_links(cell: str) -> str:
    text = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', cell)
    return re.sub(r'\s+', ' ', text.replace('`', '')).strip()[:120]


def sentences(text: str) -> list:
    return [part.strip() for part in re.split(r'[；;。]', text) if part.strip()]


def read_rows() -> list:
    rows = []
    for line in DOC.read_text().splitlines():
        if not line.startswith('| ') or '未接入' in line and False:
            continue
        if not line.startswith('| '):
            continue
        cells = [cell.strip() for cell in line.strip().strip('|').split('|')]
        if len(cells) < 2 or set(cells[0]) <= set('-: '):
            continue
        text = ' '.join(cells[1:])
        if not BOUNDARY.search(text):
            continue
        parts = sentences(text)
        boundary = '；'.join(part for part in parts if BOUNDARY.search(part))
        local = '；'.join(part for part in parts if not BOUNDARY.search(part))
        rows.append({
            'label': strip_links(cells[0]),
            'kind': classify(boundary),
            'boundary': boundary[:400],
            'local': local[:400],
            'has_local_side': bool(local.strip()),
        })
    rows.sort(key=lambda row: (row['kind'], row['label']))
    return rows


def fingerprint(rows: list) -> str:
    return hashlib.sha256('\n'.join(row['label'] + '|' + row['kind'] for row in rows).encode()).hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='compare with the reviewed fixture and fail on drift')
    args = parser.parse_args()
    rows = read_rows()
    if not rows:
        raise SystemExit('no declared boundaries found in ' + str(DOC.relative_to(ROOT)))
    incomplete = [row['label'] for row in rows if not row['has_local_side']]
    if incomplete:
        raise SystemExit('rows that only state a gap without the local side: ' + ', '.join(incomplete[:8]))
    totals = {}
    for row in rows:
        totals[row['kind']] = totals.get(row['kind'], 0) + 1
    ledger = {
        'schema': 1,
        'source': str(DOC.relative_to(ROOT)),
        'method': 'Rows of the component table that declare an unwired capability; the local side must be stated in the same row. This is a boundary ledger, not an implementation claim.',
        'count': len(rows),
        'kinds': dict(sorted(totals.items())),
        'fingerprint': fingerprint(rows),
        'rows': rows,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n')
    if not FIXTURE.exists():
        FIXTURE.parent.mkdir(parents=True, exist_ok=True)
        FIXTURE.write_text(json.dumps({'schema': 1, 'note': ledger['method'], 'count': ledger['count'],
                                       'fingerprint': ledger['fingerprint'],
                                       'labels': [row['label'] for row in rows]}, ensure_ascii=False, indent=1) + '\n')
        print('wrote reviewed fixture ' + str(FIXTURE.relative_to(ROOT)))
    elif args.check:
        reviewed = json.loads(FIXTURE.read_text())
        if reviewed['fingerprint'] != ledger['fingerprint']:
            known, actual = set(reviewed.get('labels', [])), set(row['label'] for row in rows)
            added, removed = sorted(actual - known), sorted(known - actual)
            if added:
                print('added boundaries: ' + ', '.join(added[:8]))
            if removed:
                print('removed boundaries: ' + ', '.join(removed[:8]))
            print('mock-boundaries ledger changed against the reviewed fixture; update '
                  + str(FIXTURE.relative_to(ROOT)) + ' after reviewing the rows')
            return 1
    print('PASS mock boundaries: ' + str(ledger['count']) + ' rows · '
          + ' · '.join(name + ' ' + str(total) for name, total in ledger['kinds'].items()))
    return 0


if __name__ == '__main__':
    sys.exit(main())
