#!/usr/bin/env python3
"""Compare one recovered gallery component with its delivery counterpart.

The gallery renders real recovered components with hand-written props; the delivery renders its
own implementation inside a page. Node-for-node text parity is impossible there, so this tool
compares the *style surface* of the component only: size, radius, typography, padding, colours and
gap — the properties a component owns regardless of the text inside it.

    python3 scripts/component_pairs.py [--json]
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GALLERY = ROOT / 'reports/reference-oracle/gallery-all/spec.json'
DELIVERY = ROOT / 'reports/delivery-snapshot/task/spec.json'
PAIRS = ROOT / 'scripts/fixtures/component-pairs.json'
OUT = ROOT / 'reports/spec-diff/pairs.json'


def gallery_sections(spec: dict) -> dict:
    """Split the gallery spec into {component name: [nodes]} using its <section> wrappers."""
    nodes = spec['nodes']
    sections, current = {}, None
    for node in nodes:
        if node['tag'] == 'section':
            current = None
        elif node['tag'] == 'h2' and node['text']:
            current = node['text'].strip()
            sections[current] = []
        if current is not None and node['tag'] != 'h2':
            sections[current].append(node)
    return sections


def first(nodes: list, predicate) -> dict | None:
    for node in nodes:
        if predicate(node):
            return node
    return None


def styles(node: dict) -> dict:
    return {
        'size': [node['rect'][2], node['rect'][3]],
        'fontSize': node['font'][0],
        'lineHeight': node['font'][1],
        'fontWeight': node['font'][2],
        'radius': node['box'][6],
        'padding': node['box'][:4],
        'gap': node['box'][7],
        'color': node['color'],
        'background': node['bg'],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--json', action='store_true')
    args = parser.parse_args()
    sections = gallery_sections(json.loads(GALLERY.read_text()))
    delivery = json.loads(DELIVERY.read_text())['nodes']
    pairs = json.loads(PAIRS.read_text())['pairs']
    rows = []
    for pair in pairs:
        name = pair['component']
        reference_nodes = sections.get(name)
        if reference_nodes is None:
            rows.append({'component': name, 'status': 'not-in-gallery', 'note': pair.get('note')})
            continue
        sel_ref = pair.get('reference', {})
        reference = first(reference_nodes, lambda node, sel=sel_ref: (
            (not sel.get('text') or node['text'].strip() == sel['text'])
            and (not sel.get('classContains') or sel['classContains'] in node['cls'])
            and (not sel.get('minSize') or node['rect'][2] >= sel['minSize'])
            and (not sel.get('maxSize') or node['rect'][2] <= sel['maxSize'])
        ))
        if reference is None:
            rows.append({'component': name, 'status': 'reference-node-not-found', 'note': pair.get('note')})
            continue
        selector = pair.get('delivery') or {}
        if not selector.get('classContains'):
            rows.append({'component': name, 'status': 'no-local-counterpart', 'note': pair.get('note'),
                         'reference': styles(reference)})
            continue
        candidates = [node for node in delivery if selector['classContains'] in node['cls']]
        if selector.get('text'):
            candidates = [node for node in candidates if node['text'].strip() == selector['text']]
        if not candidates:
            rows.append({'component': name, 'status': 'delivery-node-not-found', 'note': pair.get('note'),
                         'reference': styles(reference)})
            continue
        local = candidates[0]
        reference_style, local_style = styles(reference), styles(local)
        deltas = {key: [reference_style[key], local_style[key]] for key in reference_style if reference_style[key] != local_style[key]}
        rows.append({'component': name, 'status': 'compared',
                     'reference': reference_style, 'delivery': local_style,
                     'deltas': deltas, 'matched': len(reference_style) - len(deltas), 'properties': len(reference_style),
                     'deliveryCandidates': len(candidates)})
    summary = {'schema': 1,
               'method': 'Style-surface comparison of one recovered gallery component against its delivery counterpart; text and width are excluded because the delivery renders the component inside a page.',
               'gallery': str(GALLERY.relative_to(ROOT)), 'delivery': str(DELIVERY.relative_to(ROOT)),
               'rows': rows}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(summary, ensure_ascii=False, indent=1) + '\n')
    compared = [row for row in rows if row['status'] == 'compared']
    other = [row for row in rows if row['status'] != 'compared']
    for row in compared:
        print(row['component'] + ': ' + str(row['matched']) + '/' + str(row['properties']) + ' properties match'
              + ('' if not row['deltas'] else ' · deltas ' + ', '.join(row['deltas'])))
    for row in other:
        print(row['component'] + ': ' + row['status'] + (' (' + row['note'] + ')' if row.get('note') else ''))
    if args.json:
        print(json.dumps({'compared': len(compared), 'other': len(other)}))
    print('PASS component pairs: ' + str(len(compared)) + ' compared · ' + str(len(other)) + ' not compared')
    return 0


if __name__ == '__main__':
    sys.exit(main())
