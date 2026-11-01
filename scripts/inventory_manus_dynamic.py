#!/usr/bin/env python3
"""List literal runtime-loader calls from indexed UI symbols; source remains read-only."""
import hashlib
import json
import sys
from pathlib import Path

if len(sys.argv) != 6:
    raise SystemExit('usage: inventory_manus_dynamic.py <recovery> <nested.json> <external-all.json> <output.json> <output.md>')
recovery, nested_path, external_path, output_path, table_path = map(Path, sys.argv[1:])
nested, external = json.loads(nested_path.read_text()), json.loads(external_path.read_text())
entries = {}
for node in nested['components']:
    for call in (node.get('structure') or {}).get('dynamic_loads', []):
        key = (nested['source'], node['symbol'], call['line'], call['module'])
        entries[key] = {'source': nested['source'], 'symbol': node['symbol'], **call}
for node in external['nodes']:
    for call in node.get('dynamic_loads', []):
        key = (node['file'], node['key'], call['line'], call['module'])
        entries[key] = {'source': node['file'], 'symbol': node['key'], **call}
results = sorted(entries.values(), key=lambda x: (x['source'], x['line'], x['symbol']))
for item in results:
    target = recovery / 'recovered' / 'modules' / ('module-' + str(item['module']) + '.tsx')
    item['direct_target'] = str(target) if target.is_file() else None
digest = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
payload = {'method': 'Literal member calls named A from already indexed declarations; receiver, lexical context, aliases, other loaders and runtime reachability require review. These are candidates, not a full component graph.', 'nested_sha256': digest(nested_path), 'external_sha256': digest(external_path), 'results': results}
output_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + '\n')
lines = ['# 已索引组件的动态加载线索', '', '仅列出已索引声明中形如 `receiver.A(数字)` 的调用，不能直接推断为组件、实际运行或已完成；模块别名和其他加载方式仍待追踪。', '', '| 来源声明 | 调用位置 | 目标编号 | 同名恢复文件 |', '| --- | --- | --- | --- |']
for item in results:
    source = f"[{item['symbol']}]({item['source']}:{item['line']})"
    target = f"[module-{item['module']}]({item['direct_target']})" if item['direct_target'] else '未发现同名文件，别名待查'
    lines.append(f"| {source} | `{item['receiver']}.A` | {item['module']} | {target} |")
table_path.write_text('\n'.join(lines) + '\n')
print(json.dumps({'calls': len(results), 'direct_targets': sum(bool(item['direct_target']) for item in results)}, ensure_ascii=False))
