#!/usr/bin/env python3
"""Index every resolved external JSX export in bounded parser batches.

This is a discovery index, not a claim that symbols are distinct UI components
or that their behavior is implemented. The recovered files are read-only.
"""
import argparse
import hashlib
import json
import re
import subprocess
import tempfile
from pathlib import Path


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def text(value):
    return str(value).replace('|', r'\|').replace('\n', ' ')


def icon_alias(recovery, entry):
    """Recognize only a direct lazy export whose target is the known icon factory.

    This is static classification, not proof that the local icon is implemented
    or that an alias with a different shape is not an icon.
    """
    symbol = entry['key'].split(':', 1)[1]
    source = Path(entry['file']).read_text()
    match = re.search(r'export\s+const\s+' + re.escape(symbol) + r'\s*=\s*__lazy\((\d+)\)\.default\s*;', source)
    if not match:
        return None
    target = recovery / 'recovered' / 'modules' / f'module-{match.group(1)}.tsx'
    if not target.is_file():
        return None
    target_source = target.read_text()
    factory = re.search(r'\blet\s+(\w+)\s*=\s*(\w+)\.default\("([a-z0-9-]+)",\s*(\w+)\)\s*;', target_source)
    if not factory:
        return None
    default, factory_ref, name, node = factory.groups()
    checks = (r'export\s+const\s+__iconNode\s*=\s*' + re.escape(node) + r'\s*;',
              r'export\s+default\s+' + re.escape(default) + r'\s*;',
              r'var\s+' + re.escape(factory_ref) + r'\s*=\s*__lazy\(29154\)')
    if not all(re.search(pattern, target_source) for pattern in checks):
        return None
    return {'name': name, 'target_module': match.group(1), 'target_file': str(target),
            'target_sha256': digest(target), 'method': 'direct lazy default export to recovered icon factory 29154'}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('recovery', type=Path)
    parser.add_argument('external', type=Path)
    parser.add_argument('export_reviews', type=Path)
    parser.add_argument('nested_reviews', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('table', type=Path)
    args = parser.parse_args()
    root = Path(__file__).resolve().parent.parent
    refs = json.loads(args.external.read_text())['references']
    export_reviews = json.loads(args.export_reviews.read_text())
    nested_reviews = json.loads(args.nested_reviews.read_text())
    keys = sorted({f"{ref['canonical_module']}:{ref['export_name']}" for ref in refs if ref.get('resolution') == 'direct-export'})
    results = []
    with tempfile.TemporaryDirectory(prefix='manus-external-index-') as tmp:
        tmp = Path(tmp)
        for offset in range(0, len(keys), 12):
            batch = keys[offset:offset + 12]
            review = tmp / 'batch.json'
            output = tmp / 'result.json'
            table = tmp / 'table.md'
            review.write_text(json.dumps({key: '静态发现，待核查' for key in batch}, ensure_ascii=False))
            command = ['node', '--max-old-space-size=2048', str(root / 'scripts/inventory_manus_external_nested.cjs'),
                       str(args.recovery), str(args.external), str(review), str(output), str(table)]
            subprocess.run(command, cwd=root, check=True, capture_output=True, text=True)
            results.extend(json.loads(output.read_text())['results'])
            print(f'indexed {min(offset + len(batch), len(keys))}/{len(keys)} exports', flush=True)
    nodes = {}
    for entry in results:
        entry['review'] = export_reviews.get(entry['key'])
        entry['static_icon_alias'] = icon_alias(args.recovery, entry) if not entry['review'] else None
        module = entry['key'].split(':', 1)[0]
        for node in entry['nodes']:
            identity = module + ':' + node['symbol']
            item = nodes.setdefault(identity, {'key': identity, 'file': entry['file'], 'line': node.get('line'),
                                               'parents': [], 'tags': node.get('tags', []),
                                               'handlers': node.get('handlers', []), 'alias': node.get('alias'),
                                               'external_module': node.get('external_module'), 'dynamic_loads': node.get('dynamic_loads', []), 'review': nested_reviews.get(identity),
                                               'direct_export_review': export_reviews.get(identity) if not nested_reviews.get(identity) else None,
                                               'static_icon_alias': entry['static_icon_alias'] if identity == entry['key'] else None})
            if entry['key'] not in item['parents']:
                item['parents'].append(entry['key'])
    failures = [entry for entry in results if entry.get('error')]
    unresolved = sum(len(entry['unresolved']) for entry in results)
    unknown_exports = set(export_reviews) - set(keys)
    unknown_nodes = set(nested_reviews) - set(nodes)
    if unknown_exports or unknown_nodes:
        raise ValueError(f'unknown review targets: exports={sorted(unknown_exports)} nodes={sorted(unknown_nodes)}')
    payload = {'method': 'Bounded batches of the existing static local JSX traversal for every directly resolved external export. Exact direct lazy exports to the recovered icon factory are classified separately from manual reviews. Dynamic imports, adapters, lexical aliases, event-dependent paths and additional cross-module layers remain incomplete.',
               'external_sha256': digest(args.external), 'export_review_sha256': digest(args.export_reviews),
               'nested_review_sha256': digest(args.nested_reviews), 'export_count': len(keys),
               'node_count': len(nodes), 'failed_exports': len(failures), 'unresolved_references': unresolved,
               'results': results, 'nodes': sorted(nodes.values(), key=lambda item: item['key'])}
    args.output.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + '\n')
    lines = ['# Manus 对话流外部导出：全量静态发现索引', '',
             '范围是已解析的直接外部导出及各自模块内的静态 JSX；图标、包装器、别名和业务组件混合，未穷举动态和跨模块依赖。明确标识的图标工厂别名仅为自动静态分类，不代表本地图标已经实现；未人工核查不等于未实现，也不等于已完成。', '',
             f'导出 {len(keys)}，去重符号 {len(nodes)}，导出解析错误 {len(failures)}，未解析引用 {unresolved}。', '',
             '| 外部导出 | 已定位符号数 | 未解析数 | 人工核查 |', '| --- | ---: | ---: | --- |']
    for entry in results:
        icon = entry.get('static_icon_alias')
        review = entry.get('review') or (f"静态图标别名 {icon['name']}，目标 {icon['target_module']}；本地实现与视觉待核查" if icon else '解析失败：' + entry['error'] if entry.get('error') else '静态发现，待人工核查')
        lines.append(f"| {text(entry['key'])} | {len(entry['nodes'])} | {len(entry['unresolved'])} | {text(review)} |")
    lines += ['', '## 模块内符号', '', '| 符号 | 所属导出 | 事件线索 | 人工状态 |', '| --- | --- | --- | --- |']
    for item in payload['nodes']:
        ref = f"[{text(item['key'])}]({item['file']}:{item['line']})" if item['line'] else f"`{text(item['key'])}`"
        icon = item.get('static_icon_alias')
        status = item['review'] or item['direct_export_review'] or (f"静态图标别名 {icon['name']}，目标 {icon['target_module']}；本地实现与视觉待核查" if icon else f"导出别名，指向 {item['alias']}" if item['alias'] else f"动态外部模块 {item['external_module']}，待追踪" if item['external_module'] else '静态发现，待人工核查')
        lines.append(f"| {ref} | {text('、'.join(item['parents']))} | {text('、'.join(item['handlers']) or '—')} | {text(status)} |")
    args.table.write_text('\n'.join(lines) + '\n')
    print(json.dumps({'exports': len(keys), 'nodes': len(nodes), 'failures': len(failures),
                      'unresolved': unresolved, 'reviewed_exports': sum(bool(item.get('review')) for item in results),
                      'reviewed_nodes': sum(bool(item.get('review')) for item in nodes.values()),
                      'direct_export_reviews': sum(bool(item.get('direct_export_review')) for item in nodes.values()),
                      'static_icon_aliases': sum(bool(item.get('static_icon_alias')) for item in nodes.values())}, ensure_ascii=False))


if __name__ == '__main__':
    main()
