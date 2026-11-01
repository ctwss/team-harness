#!/usr/bin/env python3
"""Make the recovered external-export inventory browsable without copying source code."""
import argparse
import hashlib
import json
from collections import defaultdict
from pathlib import Path


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def classification(name, source):
    """Name and generated icon markers identify only candidates, not coverage."""
    if 'Icon' in name or name in {'Logo', 'CircleUserRound', 'MessagesSquare'}:
        return '图标或视觉资源（按名称）'
    if name == 'default' and 'export const __iconNode' in Path(source).read_text():
        return '图标（按源码标记）'
    if name in {'SimpleBar', 'Image', 'ImageGenerating', 'LifeCycle', 'Loading', 'Popover', 'Avatar', 'TeamAvatar', 'Translations', 'Highlighter', 'GeistLoading', 'StyledTextarea', 'Skeleton', 'OverflowTooltip', 'MarkdownContent', 'UserAvatar', 'DatePicker', 'AnimatePresence', 'motion', 'Textarea', 'Checkbox', 'When', 'SlateEditor', 'DropdownMenu', 'DropdownMenuItem', 'LiveStatusLoading', 'Input', 'Switch', 'Tooltip', 'Anchor', 'Radio'}:
        return '通用组件候选（按名称）'
    return '业务或其他模块（待核查）'


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('external', type=Path)
    parser.add_argument('nested', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--reviews', type=Path)
    args = parser.parse_args()
    references = json.loads(args.external.read_text())['references']
    components = json.loads(args.nested.read_text())['components']
    reviews = json.loads(args.reviews.read_text()) if args.reviews else {}
    users = defaultdict(set)
    for component in components:
        family = component.get('direct_family')
        families = [family] if family else component.get('nearest_families', [])
        for tag in (component.get('structure') or {}).get('tags', []):
            users[tag].update(families)
    groups = {}
    unresolved = []
    for item in references:
        if item.get('resolution') != 'direct-export':
            unresolved.append(item)
            continue
        key = (item['canonical_module'], item['export_name'])
        group = groups.setdefault(key, {'file': item['file'], 'lines': set(), 'symbols': set(), 'families': set()})
        group['lines'].update(item.get('export_lines', []))
        group['symbols'].add(item['symbol'])
        group['families'].update(users[item['symbol']])
    known = {f'{module}:{name}' for module, name in groups}
    if set(reviews) - known:
        raise ValueError('unknown external review: ' + ', '.join(sorted(set(reviews) - known)))
    def escape(value):
        return str(value).replace('|', '\\|').replace('\n', ' ')
    lines = [
        '# Manus 对话流外部导出索引', '',
        '本表按规范模块和导出去重，保留各引用别名及可关联的组件族。分类仅依据导出名或图标标记，关联来自静态 JSX 标签，不代表运行时可达性、官方实测或 Team Harness 已实现。外部模块内部的子组件仍待递归审阅。', '',
        f'输入摘要：外部导出 `{digest(args.external)}`，本模块嵌套结构 `{digest(args.nested)}`。', '',
        '| 规范模块与导出 | 源码入口 | 静态分类 | 引用符号 | 最近组件族 | 核查状态 |',
        '| --- | --- | --- | --- | --- | --- |',
    ]
    for (module, name), group in sorted(groups.items(), key=lambda entry: (entry[0][0], entry[0][1])):
        source = f"{group['file']}:{min(group['lines'])}" if group['lines'] else group['file']
        review = reviews.get(f'{module}:{name}', '仅静态分类，内部及使用状态待核对')
        lines.append(f"| {module} · {escape(name)} | [源码]({source}) | {classification(name, group['file'])} | {escape('、'.join(sorted(group['symbols'])))} | {escape('、'.join(sorted(group['families'])) or '待定位')} | {escape(review)} |")
    lines.extend(['', '以下成员为动态或本地变量 / Provider，不能凭静态引用断定对应外部组件：', ''])
    for item in unresolved:
        lines.append(f"- `{escape(item['symbol'])}`：{escape(item['resolution'])}")
    args.output.write_text('\n'.join(lines) + '\n')
    print(f'PASS external inventory: {len(groups)} unique exports; {len(unresolved)} unresolved/local references')


if __name__ == '__main__':
    main()
