#!/usr/bin/env python3
"""Pick the next component family for the fidelity loop and render its prompt.

The loop is stateful on purpose: selection reads the component matrix plus a ledger of
past attempts, so repeated runs walk the remaining families instead of revisiting the
same gaps. This script only reads the repository and writes under reports/fidelity-loop.
"""
import argparse
import json
import os
import re
from pathlib import Path as _Path
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TEMPLATE = ROOT / 'scripts/loop/prompt.md.tmpl'
SUMMARY = ROOT / 'reports/summary'
LOOP = ROOT / 'reports/fidelity-loop'
TEMPLATE_VERSION = '1'
LEDGER_SCHEMA = 1


def newest_matrix():
    candidates = sorted(SUMMARY.glob('*family-matrix*.json'))
    if not candidates:
        raise SystemExit('family matrix missing: run python3 scripts/component_matrix.py first')
    return candidates[-1]


def load_json(path, default):
    try:
        return json.loads(Path(path).read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return default


def families(path):
    data = load_json(path, {})
    rows = data.get('families') or []
    if not rows:
        raise SystemExit(f'family matrix has no families: {path}')
    return rows


def score(row, entry, now):
    """Higher wins. Prefer units that are small, verifiable and still uncovered."""
    symbol_gap = 1 - float(row.get('implementedRatio') or 0)
    total_states = int(row.get('statesTotal') or 0)
    state_gap = 1 - float(row.get('stateRatio') or 0) if total_states else 0.45
    weight = min(int(row.get('businessSymbols') or 0), 20) / 20
    verifiable = 0.25 if row.get('suite') else 0.0
    stale = 1.0
    last = entry.get('lastSelectedAt') if isinstance(entry, dict) else None
    if last:
        try:
            age = (now - datetime.fromisoformat(last)).days
        except ValueError:
            age = 0
        stale = min(age, 30) / 30
    # Bucket names joined by ideographic commas are catch-all rows, not one family.
    bucket = 0.20 if str(row.get('family', '')).count('\u3001') >= 3 else 0.0
    oversized = 0.10 if int(row.get('businessSymbols') or 0) > 25 else 0.0
    status_penalty = {'blocked': 0.35, 'partial': 0.15, 'done': 0.5}.get(
        (entry or {}).get('lastStatus'), 0.0)
    return round(symbol_gap * 0.35 + state_gap * 0.25 + weight * 0.10 + stale * 0.10
                 + verifiable - bucket - oversized - status_penalty, 6)


def gaps(row):
    parts = []
    for key, label in (('partial', '部分实现'), ('reviewedOnly', '仅核查'), ('missing', '未实现')):
        if int(row.get(key) or 0):
            parts.append(f'{label} {int(row[key])}')
    if int(row.get('statesTotal') or 0) and float(row.get('stateRatio') or 0) < 1:
        parts.append(f"状态 {int(row.get('statesCovered') or 0)}/{int(row['statesTotal'])}")
    return '；'.join(parts) or '符号已齐，待状态与官方证据复核'


def recent(entry, now, days=2):
    last = (entry or {}).get('lastSelectedAt')
    if not last:
        return False
    try:
        return (now - datetime.fromisoformat(last)) < timedelta(days=days)
    except ValueError:
        return False


def pick(rows, ledger, now, force):
    entries = ledger.setdefault('families', {})
    if force:
        for row in rows:
            if row['family'] == force:
                return row
        raise SystemExit(f'unknown family: {force}')
    pool = [row for row in rows if row.get('familyStatus') != 'complete']
    if not pool:
        pool = rows
    fresh = [row for row in pool if not recent(entries.get(row['family'], {}), now)]
    ranked = sorted(fresh or pool, key=lambda row: (-score(row, entries.get(row['family'], {}), now), row['family']))
    return ranked[0]



CATALOG = ROOT / 'reports/summary/manus-component-catalog.json'
SEARCH_ROOTS = ('apps', 'packages')
SKIP = {'node_modules', 'dist', 'reports', '.git', '__pycache__'}
EXT = {'.ts', '.tsx', '.vue', '.uvue', '.css', '.mjs'}


def family_components(family):
    data = load_json(CATALOG, {})
    return [row for row in data.get('components', []) if row.get('family') == family]


def renderer_files(names, limit=24):
    """Cheap grep for the local renderers so the unit does not start with a hunt."""
    tokens = []
    for name in names:
        tokens.extend(part.strip() for part in re.split(r'[/,、]', str(name or '')))
    wanted = [token for token in dict.fromkeys(tokens) if token and token != '—']
    if not wanted:
        return []
    hits = []
    for base in SEARCH_ROOTS:
        for directory, subdirs, files in os.walk(ROOT / base):
            subdirs[:] = [d for d in subdirs if d not in SKIP]
            for name in files:
                if _Path(name).suffix not in EXT:
                    continue
                path = _Path(directory) / name
                try:
                    text = path.read_text(encoding='utf-8', errors='ignore')
                except OSError:
                    continue
                if any(token in text for token in wanted):
                    hits.append(str(path.relative_to(ROOT)))
                    if len(hits) >= limit:
                        return sorted(hits)
    return sorted(hits)


def spec_rows(spec_dir, family):
    if not spec_dir:
        return []
    for path in sorted(Path(spec_dir).glob('*.json')):
        data = load_json(path, {})
        if data.get('family') == family:
            return data.get('symbols') or []
    return []


def write_source_excerpt(out_dir, focus, spec_dir, family, limit=90):
    rows = {row['symbol']: row for row in spec_rows(spec_dir, family)}
    row = rows.get(focus.get('symbol')) if focus else None
    if not row or not row.get('source'):
        return ''
    path, _, line = str(row['source']).rpartition(':')
    try:
        start = int(line)
    except ValueError:
        return ''
    end = min(int(row.get('endLine') or start + limit), start + limit)
    # The recorded recovery checkout moves between machines; fall back to a copy with
    # the same basename rather than skipping the excerpt.
    candidates = [Path(path)]
    if not Path(path).exists():
        for root in (Path('/data/code/references'), Path('/data/code/personal/repos')):
            candidates.extend(sorted(root.glob(f'**/recovered/modules/{Path(path).name}'))[:1])
    source = next((candidate for candidate in candidates if candidate.exists()), None)
    if source is None:
        return ''
    try:
        lines = source.read_text(encoding='utf-8', errors='ignore').splitlines()
    except OSError:
        return ''
    excerpt = '\n'.join(lines[start - 1:end])
    target = out_dir / 'focus-source.md'
    header = (f"# {focus.get('symbol')} 的恢复源码摘录（只读参考，{source}:{start}-{end}）\n\n"
              "以下片段来自本地只读恢复模块，只用于理解结构与文案；不要复制其实现，按本项目抽象重写。\n\n"
              "```tsx\n")
    target.write_text(header + excerpt + "\n```\n", encoding='utf-8')
    return str(target)


def focus_of(row):
    components = family_components(row['family'])
    for bucket in ('partial', 'reviewedOnly', 'missing'):
        for item in components:
            if item.get('bucket') == bucket and item.get('role') != 'icon':
                return item
    return None


def write_brief(out_dir, row):
    components = family_components(row['family'])
    renderers = sorted({c.get('localRenderer') for c in components if c.get('localRenderer') and c.get('localRenderer') != '—'})
    files = renderer_files(renderers)
    lines = [f"# 单元简报：{row['family']}", '',
             f"- 专项：`{row.get('suite')}`" if row.get('suite') else '- 专项：无，需要在专项清单里登记或说明覆盖方式',
             f"- 矩阵状态：{row.get('familyStatus')}；符号 {row.get('implemented')}/{row.get('businessSymbols')} 已实现；状态 {row.get('statesCovered')}/{row.get('statesTotal')}",
             f"- 本地渲染器：{', '.join(renderers) if renderers else '（目录未记录）'}", '',
             '## 符号清单（来自组件目录，机械分类）', '',
             '| 符号 | 角色 | 分类 | 摘要 |', '| --- | --- | --- | --- |']
    for c in components:
        summary = (c.get('review') or c.get('status') or '').replace('|', '/')[:120]
        lines.append(f"| `{c.get('symbol')}` | {c.get('role')} | {c.get('bucket')} | {summary} |")
    lines += ['', '## 可能相关的源码文件（按渲染器名检索）', '']
    lines += [f"- `{path}`" for path in files] or ['- （未检出，需按模块入口自行定位）']
    lines += ['', '## 规格包', '', f"`{out_dir}/spec-pack/`（若为空说明族名未命中，改用组件索引）", '']
    (out_dir / 'brief.md').write_text('\n'.join(lines), encoding='utf-8')
    return out_dir / 'brief.md'

def render(run_id, out_dir, row, worktree, minutes, focus, excerpt=''):
    template = TEMPLATE.read_text(encoding='utf-8')
    suite = row.get('suite') or ''
    evidence = Path(worktree) / 'reports/fidelity-loop' / run_id
    spec_pack = out_dir / 'spec-pack'
    spec_cmd = f"python3 scripts/manus_spec_pack.py '{row['family']}' --out-dir {spec_pack}"
    baseline_path = out_dir / 'baseline-gates.txt'
    baseline = baseline_path.read_text(encoding='utf-8').strip() if baseline_path.exists() else ''
    baseline_note = baseline or '未记录（本次未运行基线门禁）'
    values = {
        'BASELINE_GATES': baseline_note,
        'FOCUS_SYMBOL': str(focus.get('symbol') or '（未指定）'),
        'FOCUS_SUMMARY': str(focus.get('review') or focus.get('status') or '按简报中的第一个未完成符号推进'),
        'FOCUS_BUCKET': str(focus.get('bucket') or ''),
        'FOCUS_SOURCE': excerpt or '（无摘录，按简报检索）',
        'RUN_ID': run_id,
        'FAMILY': row['family'],
        'SYMBOLS': str(row.get('symbols', '')),
        'BUSINESS_SYMBOLS': str(row.get('businessSymbols', '')),
        'SUITE': f'`{suite}`' if suite else '（无独立专项，需新建或说明覆盖方式）',
        'GAPS': gaps(row),
        'SPEC_CMD': spec_cmd,
        'SPEC_PACK': str(spec_pack),
        'BRIEF': str(out_dir / 'brief.md'),
        'EVIDENCE_DIR': str(evidence),
        'WORKTREE': str(worktree),
        'BUDGET_MINUTES': str(minutes),
        'LEDGER': str(LOOP / 'ledger.json'),
        'TEMPLATE_VERSION': TEMPLATE_VERSION,
    }
    for key, value in values.items():
        template = template.replace('{{' + key + '}}', value)
    left = re.findall(r'\{\{[A-Z_]+\}\}', template)
    if left:
        raise SystemExit(f'unrendered placeholders: {sorted(set(left))}')
    (out_dir / 'prompt.md').write_text(template, encoding='utf-8')
    return template, spec_cmd


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--force-family')
    parser.add_argument('--minutes', type=int, default=40)
    parser.add_argument('--worktree', default='')
    parser.add_argument('--run-id')
    parser.add_argument('--spec-pack')
    parser.add_argument('--matrix', help='family matrix JSON to read (default: newest in reports/summary)')
    parser.add_argument('--dry-run', action='store_true')
    args = parser.parse_args()

    now = datetime.now(timezone.utc)
    run_id = args.run_id or now.strftime('%Y%m%dT%H%M%SZ')
    out_dir = LOOP / run_id
    out_dir.mkdir(parents=True, exist_ok=True)
    worktree = args.worktree or str(out_dir / 'worktree')

    ledger_path = LOOP / 'ledger.json'
    ledger = load_json(ledger_path, {'schema': LEDGER_SCHEMA, 'families': {}, 'runs': []})
    ledger.setdefault('schema', LEDGER_SCHEMA)
    ledger.setdefault('families', {})
    ledger.setdefault('runs', [])

    matrix = Path(args.matrix).resolve() if args.matrix else newest_matrix()
    rows = families(matrix)
    row = pick(rows, ledger, now, args.force_family)

    evidence = Path(worktree) / 'reports/fidelity-loop' / run_id
    focus = focus_of(row) or {}
    excerpt = write_source_excerpt(out_dir, focus, args.spec_pack, row['family'])
    prompt, spec_cmd = render(run_id, out_dir, row, worktree, args.minutes, focus, excerpt)
    packet = {
        'schema': 1,
        'runId': run_id,
        'createdAt': now.isoformat(),
        'templateVersion': TEMPLATE_VERSION,
        'matrix': str(matrix.relative_to(ROOT)),
        'focus': {k: focus.get(k) for k in ('symbol', 'bucket', 'role', 'review')},
        'unit': {key: row.get(key) for key in (
            'family', 'symbols', 'businessSymbols', 'implemented', 'partial', 'missing',
            'reviewedOnly', 'iconOnly', 'outOfScope', 'implementedRatio', 'statesCovered',
            'statesTotal', 'stateRatio', 'suite', 'familyStatus')},
        'gaps': gaps(row),
        'specPackCommand': spec_cmd,
        'specPack': str(out_dir / 'spec-pack'),
        'briefPath': str(out_dir / 'brief.md'),
        'evidenceDir': str(evidence),
        'worktree': worktree,
        'budgetMinutes': args.minutes,
        'prompt': str(out_dir / 'prompt.md'),
    }
    brief = write_brief(out_dir, row)
    packet['brief'] = str(brief)
    (out_dir / 'packet.json').write_text(json.dumps(packet, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    entry = ledger['families'].setdefault(row['family'], {})
    entry['lastSelectedAt'] = now.isoformat()
    entry.setdefault('runs', []).append(run_id)
    ledger['runs'].append({'runId': run_id, 'family': row['family'], 'status': 'selected',
                           'selectedAt': now.isoformat()})
    if not args.dry_run:
        ledger_path.parent.mkdir(parents=True, exist_ok=True)
        ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    print(json.dumps({'runId': run_id, 'family': row['family'], 'suite': row.get('suite'),
                      'gaps': packet['gaps'], 'prompt': str(out_dir / 'prompt.md'),
                      'packet': str(out_dir / 'packet.json'), 'dryRun': args.dry_run},
                     ensure_ascii=False))


if __name__ == '__main__':
    main()
