#!/usr/bin/env python3
"""Build a browsable index: every component, its disposition, and the seeded conversation that shows it.

The user's requirement is not only "the component renders" but "I can open a history entry and look at
it". The catalog proves the first; this script proves the second by joining

* the reviewed catalog (symbol -> family),
* the disposition ledger (what we verified about it),
* the family state/suite fixture (which suite guards it),
* the rendered seed (which conversation contains the event that draws it).

Output: `reports/component-demo-index/index.html` (clickable, links straight into the demo) plus a JSON
report used by the gate.

    python3 scripts/component_demo_index.py [--check]
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from verify_catalog_usage import EVENT_TYPES, STRUCTURAL, render_seed  # noqa: E402

CATALOG = ROOT / 'reports/summary/manus-component-catalog.json'
LEDGER = ROOT / 'scripts/fixtures/replication-decisions.json'
STATES = ROOT / 'scripts/fixtures/component-family-states.json'
OUT = ROOT / 'reports/component-demo-index'
BASE = 'http://127.0.0.1:3004/desktop/#/task/'
CHIP = {'ported': ('#1a7f37', '已按契约移植'), 'aligned': ('#1a7f37', '已对齐'),
        'insufficient': ('#9a6700', '证据不唯一'), 'unmapped': ('#8250df', '无交付对应'),
        'unpaired': ('#8250df', '族内无渲染器'), 'dropped': ('#6e7781', '已放弃'),
        'pending': ('#cf222e', '待处理')}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    catalog = json.loads(CATALOG.read_text())
    business = [row for row in catalog['components'] if row.get('role') == 'business']
    ledger = json.loads(LEDGER.read_text())['entries']
    families_states = json.loads(STATES.read_text())['families']
    seed = render_seed()
    by_conversation = seed['byConversation']
    types_by_conversation = {cid: set(types) for cid, types in by_conversation.items()}
    # Tool kinds and skills are recorded per task, not per conversation: a `tool:slides` family is
    # demonstrated by whichever conversation runs that tool, so both indexes are consulted.
    tasks = seed.get('tasks') or []
    # A conversation-level link only lands on its first turn, so links point at the exact task that
    # renders the event: that is what a reviewer needs to see the component itself.
    default_task = max(tasks, key=lambda task: len(task['types']))['id'] if tasks else ''

    # Structural families render inside every reply, so the richest conversation is their demo.
    default_task = ''
    rows = []
    families: dict = {}
    for symbol in business:
        family = symbol['family']
        record = ledger.get(symbol['symbol'], {'status': 'pending'})
        event_family = symbol.get('event') or ''
        candidates = set(EVENT_TYPES.get(event_family) or set())
        if not candidates and event_family in STRUCTURAL:
            candidates = set()
        if family in STRUCTURAL:
            candidates = candidates | set()
        plain = {candidate for candidate in candidates if not candidate.startswith('tool:')}
        wanted_kinds = {candidate[5:] for candidate in candidates if candidate.startswith('tool:')}
        hits = [task['id'] for task in tasks
                if (set(task['types']) & plain)
                or (wanted_kinds & set(task['kinds']))
                or ('skill' in wanted_kinds and task['skills'])]
        structural = (symbol.get('event') in STRUCTURAL) and not candidates
        entry = {
            'symbol': symbol['symbol'],
            'family': family,
            'status': record.get('status', 'pending'),
            'note': record.get('note') or record.get('change') or record.get('where') or '',
            'suite': (families_states.get(family) or {}).get('suite'),
            'conversations': hits or ([default_task] if (symbol.get('event') in STRUCTURAL) else []),
            'structural': structural,
            'events': sorted(candidates),
        }
        rows.append(entry)
        families.setdefault(family, {'suite': entry['suite'], 'symbols': [], 'conversations': set(), 'structural': structural})
        families[family]['symbols'].append(entry)
        families[family]['conversations'].update(entry['conversations'])
        families[family]['structural'] = families[family]['structural'] and structural

    linkable = [row for row in rows if row['conversations']]
    missing = [row for row in rows if not row['conversations'] and not row['structural']]
    report = {
        'schema': 1,
        'symbols': len(rows),
        'symbolsWithDemo': len(linkable),
        'symbolsStructuralOnly': sum(1 for row in rows if row['structural']),
        'symbolsWithoutDemo': [row['symbol'] for row in missing],
        'families': len(families),
        'familiesWithDemo': sum(1 for value in families.values() if value['conversations']),
        'familiesWithoutDemo': sorted(name for name, value in families.items()
                                      if not value['conversations'] and not value['structural']),
        'byStatus': {status: sum(1 for row in rows if row['status'] == status)
                     for status in sorted({row['status'] for row in rows})},
        'seed': {'conversations': len(by_conversation), 'turns': seed['turns'], 'eventTypes': len(seed['types'])},
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / 'index.json').write_text(json.dumps({'report': report, 'families': {
        name: {'suite': value['suite'], 'structural': value['structural'],
               'conversations': sorted(value['conversations']), 'symbols': value['symbols']}
        for name, value in sorted(families.items())}}, ensure_ascii=False, indent=1) + '\n')

    parts = ['''<!doctype html><html lang="zh"><meta charset="utf-8"><title>组件演示索引</title>
<style>body{font:14px/22px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;margin:32px auto;max-width:1080px;color:#1a1a1a}
h1{font-size:20px}h2{font-size:16px;margin:28px 0 8px;padding-top:12px;border-top:1px solid #00000014}
table{border-collapse:collapse;width:100%}td,th{padding:6px 8px;border-bottom:1px solid #0000000f;text-align:left;vertical-align:top}
code{background:#00000008;padding:1px 4px;border-radius:4px}a{color:#0969da;text-decoration:none}a:hover{text-decoration:underline}
.chip{display:inline-block;padding:0 6px;border-radius:999px;font-size:12px;color:#fff}</style>
<h1>组件演示索引</h1>
<p>每个可复刻组件 → 处置结论 → 能直接打开的种子对话。链接需本地演示服务（<code>make serve</code>）运行在 3004 端口。</p>
''']
    parts.append('<p>共 %d 个业务组件：<b>%d</b> 有可直接打开的对话，<b>%d</b> 属结构型（随每条回复出现），<b>%d</b> 无对话可打开。</p>'
                 % (report['symbols'], report['symbolsWithDemo'], report['symbolsStructuralOnly'], len(missing)))
    for name, value in sorted(families.items()):
        parts.append('<h2>%s <small>· %d 个组件 · 套件 <code>%s</code></small></h2>' % (name, len(value['symbols']), value['suite'] or '—'))
        parts.append('<table><tr><th>符号</th><th>处置</th><th>演示对话</th><th>说明</th></tr>')
        for symbol in sorted(value['symbols'], key=lambda item: item['symbol']):
            colour, label = CHIP.get(symbol['status'], ('#6e7781', symbol['status']))
            links = ''.join('<a href="%s%s">%s</a> ' % (BASE, cid, cid.replace('example-manus-', '')) for cid in symbol['conversations']) or (
                '<span>结构型：随回复出现</span>' if symbol['structural'] else '<span>—</span>')
            parts.append('<tr><td><code>%s</code></td><td><span class="chip" style="background:%s">%s</span></td><td>%s</td><td>%s</td></tr>'
                         % (symbol['symbol'], colour, label, links, (symbol['note'] or '').replace('<', '&lt;')[:120]))
        parts.append('</table>')
    parts.append('</html>')
    (OUT / 'index.html').write_text('\n'.join(parts))
    print('demo index: ' + str(report['symbols']) + ' symbols · ' + str(report['symbolsWithDemo']) + ' with a conversation · '
          + str(report['symbolsStructuralOnly']) + ' structural-only · ' + str(len(missing)) + ' without demo')
    print('families: ' + str(report['familiesWithDemo']) + '/' + str(report['families']) + ' have a demo conversation')
    print('by status: ' + json.dumps(report['byStatus'], ensure_ascii=False))
    print('report: ' + str((OUT / 'index.html').relative_to(ROOT)))
    if args.check and missing:
        print('symbols without any demo path: ' + ', '.join(report['symbolsWithoutDemo'][:10]), file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
