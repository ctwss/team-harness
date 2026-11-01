#!/usr/bin/env python3
"""Find candidate JSX member exports referenced by the first external traversal.

This is a bounded discovery pass, not a complete runtime graph: lexical aliases,
dynamic tags, call-based elements and paths beyond this hop require review.
"""
import argparse
import hashlib
import json
import re
from collections import Counter, defaultdict
from pathlib import Path


def digest(value):
    return hashlib.sha256(value).hexdigest()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('recovery', type=Path)
    parser.add_argument('first_hop', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('table', type=Path)
    parser.add_argument('--exports', type=Path, help='write deduplicated new direct exports for a bounded follow-up traversal')
    parser.add_argument('--known-index', type=Path, action='append', default=[], help='also exclude exports already indexed in this prior traversal')
    parser.add_argument('--owner-evidence', type=Path, help='resolve repeated grouped exports only from verified original module registrations')
    args = parser.parse_args()
    first = json.loads(args.first_hop.read_text())
    canonical = defaultdict(set)
    grouped_exports = defaultdict(Counter)
    for path in sorted((args.recovery / 'index6').glob('*.json')):
        for module in json.loads(path.read_text())['modules']:
            canonical[str(module['id'])].add(str(module.get('group', module['id'])))
            if module.get('canonical'):
                counts = Counter(item['name'] for item in module['exports'])
                for name, count in counts.items():
                    grouped_exports[str(module['id'])][name] = max(grouped_exports[str(module['id'])][name], count)
    alias_index = {key: sorted(values) for key, values in sorted(canonical.items())}
    index_digest = digest(json.dumps(alias_index, sort_keys=True, separators=(',', ':')).encode())
    owners = {}
    if args.owner_evidence:
        for owner in json.loads(args.owner_evidence.read_text())['records']:
            key = (owner['raw_module'], owner['export_name'])
            if key in owners:
                raise ValueError('duplicate grouped export evidence: ' + ':'.join(key))
            owners[key] = owner
    verified_digests = {}
    def file_digest(path):
        if path not in verified_digests:
            verified_digests[path] = digest(Path(path).read_bytes())
        return verified_digests[path]
    known = {entry['key'] for entry in first['results']}
    for path in args.known_index:
        known.update(entry['key'] for entry in json.loads(path.read_text())['results'])
    sources, targets, refs = {}, {}, {}
    for entry in first['results']:
        path = Path(entry['file'])
        if path not in sources:
            source = path.read_text()
            aliases = defaultdict(set)
            for name, module in re.findall(r'\b(?:var|let|const)\s+(\w+)\s*=\s*__lazy\((\d+)\)', source):
                aliases[name].add(module)
            sources[path] = (source, aliases)
        source, aliases = sources[path]
        module_id = entry['key'].split(':', 1)[0]
        for node in entry['nodes']:
            source_node = module_id + ':' + node['symbol']
            local_bindings = set(node.get('local_bindings', []))
            for tag in node.get('tags', []):
                pieces = tag.split('.')
                if len(pieces) != 2 or pieces[0] not in aliases:
                    continue
                name, export = pieces
                key = (source_node, tag)
                if key in refs:
                    continue
                ref = {'source_node': source_node, 'source_file': str(path), 'source_line': node.get('line'),
                       'source_sha256': digest(source.encode()), 'tag': tag, 'alias': name,
                       'alias_candidates': sorted(aliases[name]), 'export': export}
                if name in local_bindings or len(aliases[name]) != 1:
                    ref['resolution'] = 'ambiguous-lexical-binding'
                    refs[key] = ref
                    continue
                raw = next(iter(aliases[name])); candidates = alias_index.get(raw, [raw])
                ref.update({'module': raw, 'canonical_candidates': candidates, 'index6_recorded': raw in alias_index})
                if len(candidates) != 1:
                    ref['resolution'] = 'ambiguous-canonical-module'
                    refs[key] = ref
                    continue
                module = candidates[0]
                target = args.recovery / 'recovered' / 'modules' / f'module-{module}.tsx'
                ref['canonical_module'] = module
                if not target.is_file():
                    ref['resolution'] = 'missing-target'
                    refs[key] = ref
                    continue
                if target not in targets:
                    targets[target] = target.read_text()
                target_source = targets[target]
                if grouped_exports[module][export] > 1:
                    owner = owners.get((raw, export))
                    if not owner or owner.get('resolution') != 'explicit-registration':
                        ref['resolution'] = 'ambiguous-grouped-export'
                        ref['group_export_count'] = grouped_exports[module][export]
                        ref['target_file'] = str(target)
                        ref['target_sha256'] = digest(target_source.encode())
                        refs[key] = ref
                        continue
                    paths = [('recovered_file', 'recovered_sha256'), ('chunk_file', 'chunk_sha256'), ('index_file', 'index_sha256')]
                    if owner['canonical_module'] != module or owner['group_export_count'] != grouped_exports[module][export] or Path(owner['recovered_file']) != target or any(file_digest(owner[file]) != owner[sha] for file, sha in paths):
                        raise ValueError('stale or mismatched grouped export evidence: ' + raw + ':' + export)
                    target_symbol = owner['recovered_symbol']
                    ref.update({'target_symbol': target_symbol, 'target_file': str(target),
                                'target_sha256': digest(target_source.encode()), 'target_line': owner['declaration_lines'][0],
                                'previously_indexed': module + ':' + target_symbol in known,
                                'resolved_via': 'unique-original-registration', 'resolution': 'direct-export'})
                    refs[key] = ref
                    continue
                ref['previously_indexed'] = module + ':' + export in known
                pattern = r'\bexport\s+default\b' if export == 'default' else r'\bexport\s+(?:const|let|var|function|class)\s+' + re.escape(export) + r'(?![\w$])'
                match = re.search(pattern, target_source)
                ref.update({'target_file': str(target), 'target_sha256': digest(target_source.encode()),
                            'target_line': target_source.count('\n', 0, match.start()) + 1 if match else None,
                            'resolution': 'direct-export' if match else 'indirect-or-dynamic-export'})
                refs[key] = ref
    records = sorted(refs.values(), key=lambda item: (item['source_node'], item['tag']))
    new = {item['canonical_module'] + ':' + item.get('target_symbol', item['export']) for item in records
           if item.get('resolution') == 'direct-export' and not item.get('previously_indexed')}
    payload = {'method': 'JSX member tags in first-hop nodes mapped through literal __lazy aliases and index6 groups. Local shadowing, JSX variables, call-based components, runtime imports and further hops remain incomplete; candidates are not implementation counts.',
               'first_hop_sha256': digest(args.first_hop.read_bytes()), 'index6_alias_sha256': index_digest,
               'index6_group_exports_sha256': digest(json.dumps(grouped_exports, sort_keys=True, separators=(',', ':')).encode()),
               'reference_count': len(records), 'new_direct_export_candidates': len(new), 'references': records}
    if args.known_index:
        payload['known_index_sha256'] = {str(path): digest(path.read_bytes()) for path in args.known_index}
    if args.owner_evidence:
        payload['owner_evidence_sha256'] = digest(args.owner_evidence.read_bytes())
    args.output.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + '\n')
    lines = ['# 对话组件的跨模块引用线索', '',
             '仅追踪输入索引中的 JSX 成员标签、字面量 `__lazy` 和恢复索引中的模块组；局部遮蔽、变量组件、调用式渲染、动态导入及更深层仍可能遗漏。下表是待核查线索，不是已实现清单。', '',
             f'引用 {len(records)} 条，其中新增的直接导出候选 {len(new)} 个。', '',
             '| 来源组件 | 标签 | 目标导出 | 状态 |', '| --- | --- | --- | --- |']
    for item in records:
        source = f"[{item['source_node']}]({item['source_file']}:{item['source_line']})" if item.get('source_line') else item['source_node']
        target_name = (item.get('canonical_module') or '?') + ':' + item.get('target_symbol', item['export'])
        target = f"[{target_name}]({item['target_file']}:{item['target_line']})" if item.get('target_line') else '`' + target_name + '`'
        state = item['resolution'] + ('；已在已知索引' if item.get('previously_indexed') else '')
        lines.append(f"| {source} | `{item['tag']}` | {target} | {state} |")
    args.table.write_text('\n'.join(lines) + '\n')
    if args.exports:
        exports = {}
        for item in records:
            if item['resolution'] != 'direct-export' or item.get('previously_indexed'):
                continue
            target_symbol = item.get('target_symbol', item['export'])
            key = item['canonical_module'] + ':' + target_symbol
            export = exports.setdefault(key, {'canonical_module': item['canonical_module'], 'export_name': target_symbol,
                                              'resolution': 'direct-export', 'file': item['target_file'],
                                              'source_sha256': item['target_sha256'], 'source_nodes': []})
            if item.get('resolved_via'):
                export.update({'original_module': item['module'], 'original_export': item['export'],
                               'resolved_via': item['resolved_via']})
            if item['source_node'] not in export['source_nodes']:
                export['source_nodes'].append(item['source_node'])
        args.exports.write_text(json.dumps({'method': 'Deduplicated direct-export candidates from the second-hop index; not proof of runtime reachability.',
                                           'second_hop_sha256': digest(args.output.read_bytes()),
                                           'references': [exports[key] for key in sorted(exports)]}, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'references': len(records), 'new_direct_export_candidates': len(new),
                      'ambiguous': sum(item['resolution'].startswith('ambiguous') for item in records),
                      'indirect_or_missing': sum(item['resolution'] in ('indirect-or-dynamic-export', 'missing-target') for item in records)}))


if __name__ == '__main__':
    main()
