#!/usr/bin/env python3
"""Pre-refresh diff preview: describe how today's pixels differ from the frozen baseline.

`verify_visual_baselines.py` answers pass/fail with a 1% threshold. Before anyone refreshes
a baseline, the reviewer needs the shape of the difference: which screens moved, how much,
and where. This tool never writes into `tests/visual/baseline`; it writes an annotated
report plus one diff image per screen so an acceptance decision can be made by looking.

    python3 scripts/visual_diff_preview.py [--actual DIR] [--out DIR] [--threshold 0.01]
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from verify_manus_reference import read_png, write_png

ROOT = Path(__file__).resolve().parents[1]
REFERENCE = ROOT / 'tests/visual/baseline'
ACTUAL = ROOT / 'reports/manus-ui'
# The comparator in verify_visual_baselines.py treats a per-channel delta above 16 as a
# changed pixel; keeping the same rule means this preview and the gate agree.
CHANNEL_DELTA = 16
MARK = (220, 38, 38)
# Screens the reviewer may accept without a pixel review of the whole page: a red box is
# drawn around the changed region so small, expected edits stay easy to judge.
BOX = (37, 99, 235)


def diff(name: str, reference: Path, actual: Path, out: Path) -> dict:
    if reference.read_bytes() == actual.read_bytes():
        return {'file': name, 'difference_ratio': 0.0, 'changed_pixels': 0, 'bounding_box': None, 'pass': True}
    rw, rh, rc, reference_rows = read_png(reference)
    aw, ah, ac, actual_rows = read_png(actual)
    if (rw, rh) != (aw, ah):
        return {'file': name, 'difference_ratio': 1.0, 'changed_pixels': rw * rh,
                'bounding_box': [0, 0, rw, rh], 'pass': False, 'note': 'dimensions changed: ' + str((rw, rh)) + ' -> ' + str((aw, ah))}
    changed = 0
    left = top = None
    right = bottom = -1
    marker_rows = [[255] * (rw * 3) for _ in range(rh)]
    for y in range(rh):
        before, after = reference_rows[y], actual_rows[y]
        row_marked = False
        for x in range(rw):
            if max(abs(before[x * rc + c] - after[x * ac + c]) for c in range(3)) > CHANNEL_DELTA:
                changed += 1
                row_marked = True
                left = x if left is None else min(left, x)
                right = max(right, x)
                top = y if top is None else min(top, y)
                bottom = y
                marker_rows[y][x * 3:x * 3 + 3] = list(MARK)
        if not row_marked:
            continue
    if changed and left is not None and top is not None:
        for x in range(max(0, left - 2), min(rw, right + 3)):
            for y in (top - 2, bottom + 2):
                if 0 <= y < rh:
                    marker_rows[y][x * 3:x * 3 + 3] = list(BOX)
        for y in range(max(0, top - 2), min(rh, bottom + 3)):
            for x in (left - 2, right + 2):
                if 0 <= x < rw:
                    marker_rows[y][x * 3:x * 3 + 3] = list(BOX)
    out.mkdir(parents=True, exist_ok=True)
    write_png(out / ('diff-' + name), rw, rh, marker_rows)
    ratio = changed / (rw * rh)
    return {'file': name, 'difference_ratio': ratio, 'changed_pixels': changed,
            'bounding_box': [left, top, right, bottom] if changed else None,
            'pass': ratio <= THRESHOLD}


THRESHOLD = 0.01


def main() -> int:
    global THRESHOLD
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--actual', type=Path, default=ACTUAL)
    parser.add_argument('--reference', type=Path, default=REFERENCE)
    parser.add_argument('--out', type=Path, default=ROOT / 'reports/visual-diff-preview')
    parser.add_argument('--threshold', type=float, default=0.01)
    args = parser.parse_args()
    THRESHOLD = args.threshold
    manifest = json.loads((args.reference / 'manifest.json').read_text())
    names = [item['file'] for item in manifest['screenshots']]
    rows = []
    missing = []
    for name in names:
        reference, actual = args.reference / name, args.actual / name
        if not actual.is_file():
            missing.append(name)
            continue
        rows.append(diff(name, reference, actual, args.out))
    rows.sort(key=lambda row: -row['difference_ratio'])
    report = {
        'schema': 1,
        'method': 'Per-pixel comparison with the same channel rule as the baseline gate; this tool never updates baselines.',
        'reference': str(args.reference.relative_to(ROOT)) if args.reference.is_relative_to(ROOT) else str(args.reference),
        'actual': str(args.actual.relative_to(ROOT)) if args.actual.is_relative_to(ROOT) else str(args.actual),
        'threshold': args.threshold,
        'screens': len(rows),
        'missing': missing,
        'failing': [row['file'] for row in rows if not row['pass']],
        'changed': [row['file'] for row in rows if row['difference_ratio'] > 0],
        'rows': rows,
    }
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / 'preview.json').write_text(json.dumps(report, ensure_ascii=False, indent=1) + '\n')
    lines = ['# Visual diff preview', '',
             'Reference: `' + report['reference'] + '` · actual: `' + report['actual'] + '` · threshold ' + str(args.threshold), '',
             '| 截图 | 差异比 | 变化像素 | 变化区域 | 结论 |', '| --- | ---: | ---: | --- | --- |']
    for row in rows:
        box = row['bounding_box']
        where = '—' if not box else 'x ' + str(box[0]) + '–' + str(box[2]) + ', y ' + str(box[1]) + '–' + str(box[3])
        lines.append('| ' + row['file'] + ' | ' + '{:.4%}'.format(row['difference_ratio']) + ' | ' + str(row['changed_pixels']) + ' | ' + where + ' | ' + ('通过' if row['pass'] else '超阈值') + ' |')
    if missing:
        lines += ['', '缺少实际截图：' + '、'.join(missing)]
    lines += ['', '差异图：`diff-*.png`（红点为变化像素，蓝框为变化区域）。此预览不修改 `tests/visual/baseline`。']
    (args.out / 'preview.md').write_text('\n'.join(lines) + '\n')
    print('preview: ' + str(len(rows)) + ' screens · ' + str(len(report['changed'])) + ' changed · '
          + str(len(report['failing'])) + ' over threshold · ' + str(len(missing)) + ' missing')
    for row in rows[:6]:
        print('  {:.4%}  {}'.format(row['difference_ratio'], row['file']))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
