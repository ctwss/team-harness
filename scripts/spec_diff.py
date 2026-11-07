#!/usr/bin/env python3
"""Numeric spec comparison between a reference state and a delivery state.

Pixels say "different"; this says "line-height 20 vs 21, colour #34322d vs #1a1a1a, padding 16 vs
20". Nodes are aligned on (tag, leading text) with a sequence matcher, paired nodes are compared
property by property, and the result is written as JSON plus a markdown table sorted by offender.

    python3 scripts/spec_diff.py --reference reports/reference-oracle/task --delivery reports/delivery-snapshot/task
"""
from __future__ import annotations

import argparse
import difflib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'reports/spec-diff'
PADDING = 1.0
HEX = re.compile(r'#([0-9a-f]{3,8})')


def rgba(value: str) -> tuple:
    text = str(value).strip().lower()
    if text in ('transparent', 'rgba(0,0,0,0)'):
        return (0, 0, 0, 0)
    match = re.fullmatch(r'rgba?\(([^)]+)\)', text)
    if match:
        parts = [part.strip() for part in match.group(1).replace('/', ',').split(',')]
        numbers = []
        for index, part in enumerate(parts[:4]):
            numbers.append(round(float(part[:-1]) / 100 * 255) if part.endswith('%') else round(float(part)) if index < 3 else float(part))
        while len(numbers) < 4:
            numbers.append(1.0 if len(numbers) == 3 else 255)
        return tuple(numbers[:3]) + (numbers[3] if len(numbers) > 3 else 1.0,)
    match = HEX.fullmatch(text)
    if match:
        digits = match.group(1)
        if len(digits) == 3:
            digits = ''.join(char * 2 for char in digits)
        if len(digits) == 6:
            digits += 'ff'
        return tuple(int(digits[index:index + 2], 16) for index in range(0, 8, 2))
    return (0, 0, 0, 0)


def colour_delta(left: str, right: str) -> float:
    a, b = rgba(left), rgba(right)
    if a[3] != b[3]:
        return 1.0
    return max(abs(a[index] - b[index]) / 255 for index in range(3))


def pixels(value: str) -> float | None:
    match = re.fullmatch(r'(-?\d+(?:\.\d+)?)px', str(value).strip())
    return float(match.group(1)) if match else None


def key(node: dict) -> str:
    text = re.sub(r'\s+', ' ', node.get('text') or '').strip()[:24]
    return node['tag'] + '|' + text


def compare(left: list, right: list) -> dict:
    left_keys = [key(node) for node in left]
    right_keys = [key(node) for node in right]
    matcher = difflib.SequenceMatcher(a=left_keys, b=right_keys, autojunk=False)
    pairs, only_left, only_right = [], [], []
    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag == 'equal':
            pairs.extend(zip(range(i1, i2), range(j1, j2)))
        elif tag == 'replace':
            shared = min(i2 - i1, j2 - j1)
            pairs.extend((i1 + offset, j1 + offset) for offset in range(shared))
            only_left.extend(left_keys[i1 + shared:i2])
            only_right.extend(right_keys[j1 + shared:j2])
        elif tag == 'delete':
            only_left.extend(left_keys[i1:i2])
        else:
            only_right.extend(right_keys[j1:j2])
    deltas: dict = {}
    offenders = []
    for li, ri in pairs:
        a, b = left[li], right[ri]
        changed = {}
        for index, name in enumerate(('fontSize', 'lineHeight', 'fontWeight', 'fontFamily')):
            if a['font'][index] != b['font'][index]:
                changed[name] = [a['font'][index], b['font'][index]]
        for index, name in enumerate(('paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginLeft', 'radius', 'gap', 'borderTop', 'shadow')):
            if a['box'][index] != b['box'][index]:
                if name in ('shadow',):
                    changed[name] = [a['box'][index], b['box'][index]]
                    continue
                first, second = pixels(a['box'][index]), pixels(b['box'][index])
                if first is not None and second is not None and abs(first - second) <= PADDING:
                    continue
                changed[name] = [a['box'][index], b['box'][index]]
        if colour_delta(a['color'], b['color']) > 0.02:
            changed['color'] = [a['color'], b['color']]
        if colour_delta(a['bg'], b['bg']) > 0.02:
            changed['background'] = [a['bg'], b['bg']]
        for axis, name in enumerate(('x', 'y', 'width', 'height')):
            if abs(a['rect'][axis] - b['rect'][axis]) > 2 and name != 'x':
                changed.setdefault('box', {})[name] = [a['rect'][axis], b['rect'][axis]]
        if changed:
            offenders.append({'key': key(a), 'text': (a.get('text') or b.get('text') or '')[:40], 'changed': changed})
            for name in changed:
                deltas[name] = deltas.get(name, 0) + 1
    return {
        'matched': len(pairs),
        'onlyReference': only_left[:40],
        'onlyDelivery': only_right[:40],
        'onlyReferenceCount': len(only_left),
        'onlyDeliveryCount': len(only_right),
        'deltaHistogram': dict(sorted(deltas.items(), key=lambda item: -item[1])),
        'offenders': offenders[:60],
        'offenderCount': len(offenders),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--reference', type=Path, required=True)
    parser.add_argument('--delivery', type=Path, required=True)
    parser.add_argument('--out', type=Path, default=OUT)
    args = parser.parse_args()
    reference = json.loads((args.reference / 'spec.json').read_text())
    delivery = json.loads((args.delivery / 'spec.json').read_text())
    result = compare(reference['nodes'], delivery['nodes'])
    result.update({'reference': str(args.reference), 'delivery': str(args.delivery),
                   'referenceNodes': len(reference['nodes']), 'deliveryNodes': len(delivery['nodes'])})
    name = args.delivery.name
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / (name + '.json')).write_text(json.dumps(result, ensure_ascii=False, indent=1) + '\n')
    lines = ['# Spec diff · ' + name, '',
             'reference `' + str(args.reference) + '` (' + str(result['referenceNodes']) + ' nodes) → delivery `'
             + str(args.delivery) + '` (' + str(result['deliveryNodes']) + ' nodes)', '',
             '| 指标 | 数值 |', '| --- | ---: |',
             '| 对齐节点 | ' + str(result['matched']) + ' |',
             '| 仅参考侧 | ' + str(result['onlyReferenceCount']) + ' |',
             '| 仅交付侧 | ' + str(result['onlyDeliveryCount']) + ' |',
             '| 有差异节点 | ' + str(result['offenderCount']) + ' |',
             '', '| 属性 | 差异次数 |', '| --- | ---: |']
    for name_, total in result['deltaHistogram'].items():
        lines.append('| ' + name_ + ' | ' + str(total) + ' |')
    lines += ['', '## 前 12 个节点差异', '', '| 文本 | 变化 |', '| --- | --- |']
    for offender in result['offenders'][:12]:
        summary = '; '.join(key + ': ' + str(value) for key, value in offender['changed'].items())
        lines.append('| ' + (offender['text'] or offender['key']) + ' | ' + summary[:220] + ' |')
    (args.out / (name + '.md')).write_text('\n'.join(lines) + '\n')
    print('spec diff ' + name + ': matched ' + str(result['matched']) + ' · offenders ' + str(result['offenderCount'])
          + ' · only-ref ' + str(result['onlyReferenceCount']) + ' · only-delivery ' + str(result['onlyDeliveryCount']))
    for name_, total in list(result['deltaHistogram'].items())[:8]:
        print('  ' + name_ + ' ' + str(total))
    return 0


if __name__ == '__main__':
    sys.exit(main())
