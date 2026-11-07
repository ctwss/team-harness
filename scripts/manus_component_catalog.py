#!/usr/bin/env python3
"""Build a per-symbol catalog and conversation usage map from the recovered inventory.

The output is a planning/evidence ledger, not a claim that every reviewed symbol is a
user-visible component. Icons and wrappers are explicitly accounted for; remaining
business symbols stay unresolved until they have a local renderer and a suite.
"""
import argparse
import collections
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INVENTORY = ROOT / 'reports/ui-iteration/manus-component-inventory-20261030'
INDEX = INVENTORY / 'component-index.md'
GRAPH = INVENTORY / 'source-graph.json'
REVIEWS = INVENTORY / 'nested-reviews.json'
FAMILY_STATES = ROOT / 'scripts/fixtures/component-family-states.json'

# Marketing/event ownership for the families that already have a local entry. The
# mapping is intentionally explicit: an absent family must not inherit a neighbouring
# renderer just because its name looks similar.
EVENT_BY_FAMILY = {
    '用户消息、引用、上传附件和消息外壳': 'message.user',
    '用户消息、引用、上传附件和消息外壳、回复操作、时间、反馈及文件总览': 'message.user',
    '回复操作、时间、反馈及文件总览': 'message.reply-actions',
    '轮次、分段、过程组、摘要和消息动作': 'work.trace',
    '轮次、分段、过程组、摘要和消息动作、回复操作、时间、反馈及文件总览': 'work.trace',
    '轮次、分段、过程组、摘要和消息动作、思考及消息头': 'work.trace',
    '项目成果卡': 'artifact.card',
    '项目初始化、项目动作、功能与蓝图': 'project.init',
    'Google 和 Outlook 日历查询、变更确认': 'calendar',
    'Gmail 和 Outlook 邮件读取、搜索、草稿': 'email',
    '并行任务汇总': 'work.jobs',
    '会议录音、识别与会议记录': 'meeting',
    '终端运行': 'tool.terminal',
    '回复内密钥请求与处理结果': 'question.secret',
    '附加的定时任务卡': 'scheduled.task',
    '资源访问、资源展示和自动化链接': 'resource.access',
    'API、媒体、目录和本机执行授权': 'approval',
    '助手正文与选项问题': 'message.answer-question',
    '视频、语音、音效和音乐生成组': 'media.generate',
    '图像生成结果或生成组': 'media.image',
    '幻灯片创建和编辑': 'slides',
    '插件卡、浏览器选择及质量建议': 'addon',
    '连接器检查': 'connector.inspection',
    '会话和连接器配置建议': 'connector.suggestion',
    '技能读取': 'skill',
    'Markdown 写入与计划': 'markdown',
    '从回答创建网站': 'website.create',
    '支付请求卡': 'payment.request',
    '数据控制确认和级别变更': 'data.control',
    '队列取消消息': 'queue.cancel',
    '分派器或待核查': 'work.trace',
}
def suite_registry() -> tuple:
    """Suite names come from the single verification authority, never from prose."""
    try:
        sys.path.insert(0, str(ROOT / 'scripts'))
        import verification_manifest
        return tuple(verification_manifest.SUITE_NAMES)
    except Exception:
        return ()


def cited_suites(status: str, registry: tuple) -> list:
    if not status or not registry:
        return []
    found = []
    for name in registry:
        if re.search(r'(?<![\w-])' + re.escape(name) + r'(?![\w-])', status):
            found.append(name)
    return sorted(set(found))


def event_for(family: str) -> str:
    if family in EVENT_BY_FAMILY:
        return EVENT_BY_FAMILY[family]
    rules = [
        ('日历', 'calendar'), ('邮件', 'email'), ('插件', 'addon'),
        ('项目成果', 'artifact.card'), ('项目初始化', 'project.init'),
        ('轮次', 'work.trace'), ('过程', 'work.trace'),
        ('用户消息', 'message.user'), ('回复操作', 'message.reply-actions'),
        ('反馈', 'message.reply-actions'), ('支付', 'payment.request'),
        ('营销', 'marketing'), ('视频', 'media.generate'), ('图像', 'media.image'),
        ('媒体', 'media.generate'), ('幻灯片', 'slides'), ('技能', 'skill'),
        ('连接器', 'connector.inspection'), ('队列', 'queue.cancel'),
        ('数据控制', 'data.control'), ('授权', 'approval'), ('托管', 'approval'),
        ('浏览器', 'approval'), ('新任务', 'new.task'), ('模板', 'misc'),
        ('多任务', 'workflow.confirm'), ('经验演化', 'touchpoint'), ('触点', 'touchpoint'),
        ('连接过期', 'service.notice'), ('限额', 'service.notice'), ('积分', 'service.notice'),
        ('思考', 'message.header'), ('普通说明', 'message.notice'), ('错误', 'message.notice'),
        ('Instagram', 'social'), ('Shopify', 'shopify'), ('其他工具', 'tool.generic'),
    ]
    for needle, event in rules:
        if needle in family:
            return event
    return 'misc'


RENDERER_BY_FAMILY = {
    '用户消息、引用、上传附件和消息外壳': 'UserMessage',
    '回复操作、时间、反馈及文件总览': 'TurnActions',
    '轮次、分段、过程组、摘要和消息动作': 'WorkTrace',
    '项目成果卡': 'ProjectDeliveryCard',
    '项目初始化、项目动作、功能与蓝图': 'FeaturePlan / ProjectCard',
    'Google 和 Outlook 日历查询、变更确认': 'CalendarCards / CalendarSearch',
    'Gmail 和 Outlook 邮件读取、搜索、草稿': 'EmailDraftCard',
    '并行任务汇总': 'JobGroup / JobCard',
    '会议录音、识别与会议记录': 'MeetingRecord',
    '终端运行': 'TerminalConfirmation / ToolDetail',
    '回复内密钥请求与处理结果': 'SecretRequestCard',
    '附加的定时任务卡': 'ScheduledTask',
    '资源访问、资源展示和自动化链接': 'ResourceAccess / AutomationTrigger / AddonCard',
    'API、媒体、目录和本机执行授权': 'ApprovalCard',
    '助手正文与选项问题': 'QuestionCard / AnswerContent',
    '视频、语音、音效和音乐生成组': 'MediaGeneration',
    '图像生成结果或生成组': 'ImageGeneration',
    '幻灯片创建和编辑': 'SlidesWorkspace',
    '插件卡、浏览器选择及质量建议': 'AddonCard',
    '分派器或待核查': 'WorkTrace / ToolDetail',
    '会话和连接器配置建议': 'ConfigSuggestion',
    'Instagram 及创作者搜索和创建': 'SocialSearch / SocialPost',
    '托管、部署与浏览器操作确认': 'WebPublishPanel / BrowserSuggestion / TerminalConfirmation',
    '协作状态、MCP 授权、运行模式提示': 'ConversationParticipants / ScheduledTask',
    '多任务确认与交付': 'WorkflowCards / WorkflowConfirmation / JobGroup',
    '经验演化、触点确认与会话分支': 'MemoryUpdate / TouchpointCard / BranchOrigin',
    '连接过期、API 限额与积分提示': 'CreditNotice / ServiceNotice',
    '连接器检查': 'ConnectorInspection',
    '视频生成报价与许可': 'VideoRequest / VideoSettings',
    '普通说明、错误和单项工具分派': 'WorkTrace / ToolDetail',
    '插件通知与控件': 'AddonCard / ResourceAccess',
    '思考及消息头': 'Thinking / ThoughtProcess',
    '数据控制确认和级别变更': 'DataControlCard',
    'Markdown 写入与计划': 'MarkdownWriteCard / PlanCard',
    '营销模式与营销操作': 'MarketingMode / MarketingCard',
    '其他工具专用展示': 'ToolDetail',
    '新任务建议': 'NewTaskSuggestion',
    '插件或连接器启用引导': 'AddonCard / ConfigSuggestion',
    '支付请求卡': 'PaymentRequest',
    '从回答创建网站': 'WebsiteSuggestion / ForkWebsiteDialog',
    '客户端授权错误与恢复': 'ClientAuthorization',
    '队列取消消息': 'QueueCard',
    'Shopify 删除确认': 'ShopifyDelete',
    '技能读取': 'AnswerSkillCard',
    '用户消息、引用、上传附件和消息外壳、回复操作、时间、反馈及文件总览': 'UserMessage / TurnActions',
    '轮次、分段、过程组、摘要和消息动作、多任务确认与交付': 'WorkTrace / WorkflowCards',
    '回复操作、时间、反馈及文件总览、插件通知与控件、资源访问、资源展示和自动化链接': 'TurnActions / AddonCard / ResourceAccess',
    '轮次、分段、过程组、摘要和消息动作、回复操作、时间、反馈及文件总览': 'WorkTrace / TurnActions',
    '插件通知与控件、队列取消消息': 'AddonCard / QueueCard',
    '轮次、分段、过程组、摘要和消息动作、思考及消息头、回复操作、时间、反馈及文件总览、Markdown 写入与计划、技能读取、其他工具专用展示': 'WorkTrace / Thinking / TurnActions / MarkdownWriteCard / AnswerSkillCard / ToolDetail',
    'Markdown 写入与计划、其他工具专用展示': 'MarkdownWriteCard / ToolDetail',
}


def classify(status: str) -> str:
    if '范围外' in status:
        return 'outOfScope'
    if '图标' in status:
        return 'iconOnly'
    if '已双端实现' in status or '已实现' in status:
        return 'implemented'
    if '部分实现' in status:
        return 'partial'
    if '未实现' in status or '尚无等价' in status:
        return 'missing'
    if '已核查' in status:
        return 'reviewedOnly'
    return 'unknown'


def read_index():
    rows = {}
    for line in INDEX.read_text().splitlines():
        if not line.startswith('| ['):
            continue
        cells = [cell.strip() for cell in line.strip('|').split('|')]
        if len(cells) < 7:
            continue
        match = re.match(r'\[([^\]]+)\]\(([^)]+)\)', cells[0])
        if not match:
            continue
        symbol, link = match.group(1), match.group(2)
        rows[symbol] = {
            'symbol': symbol,
            'line': int(link.rsplit(':', 1)[1]) if ':' in link else None,
            'family': cells[1],
            'shape': cells[2],
            'copy': cells[3],
            'events': cells[4],
            'hooks': cells[5],
            'status': cells[6],
            'bucket': classify(cells[6]),
        }
    return rows


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', type=Path, default=ROOT / 'reports/summary/manus-component-catalog.json')
    parser.add_argument('--usage', type=Path, default=ROOT / 'reports/summary/manus-usage-graph.json')
    parser.add_argument('--summary', type=Path, default=ROOT / 'reports/summary/manus-component-catalog.md')
    args = parser.parse_args()
    rows = read_index()
    graph = json.loads(GRAPH.read_text())
    reviews = json.loads(REVIEWS.read_text()) if REVIEWS.exists() else {}
    states = json.loads(FAMILY_STATES.read_text())['families'] if FAMILY_STATES.exists() else {}
    nodes = {node['symbol']: node for node in graph['components']}
    suites = suite_registry()
    entries = []
    for symbol, row in rows.items():
        node = nodes.get(symbol, {})
        family = row['family']
        direct = node.get('direct_family') is not None
        role = 'icon' if row['shape'] == 'svg-only' or '图标' in row['status'] else 'wrapper' if row['shape'] == 'no-direct-jsx' else 'business'
        state_entry = states.get(family, {})
        entries.append({
            'symbol': symbol,
            'line': row['line'],
            'family': family,
            'direct': direct,
            'role': role,
            'shape': row['shape'],
            'copy': row['copy'],
            'events': row['events'],
            'hooks': row['hooks'],
            'status': row['status'],
            'bucket': row['bucket'],
            'event': event_for(family),
            'localRenderer': RENDERER_BY_FAMILY.get(family),
            'stateSuite': state_entry.get('suite'),
            'accounted': row['bucket'] in ('implemented', 'outOfScope') or role in ('icon', 'wrapper'),
            'review': reviews.get(symbol, {}).get('status'),
            'suiteCited': cited_suites(row['status'], suites),
        })
    counts = collections.Counter(row['bucket'] for row in entries)
    roles = collections.Counter(row['role'] for row in entries)
    direct = [row for row in entries if row['direct']]
    # A nested symbol inherits its family's renderer; that is a locator, not evidence of
    # implementation. Keep the two dimensions separate so totals cannot look complete by relabeling.
    for row in entries:
        if row['role'] == 'business' and not row['direct'] and not row['accounted']:
            row['locator'] = 'family:' + row['family']
    business = [row for row in entries if row['role'] == 'business']
    unresolved = [row for row in business if not row['accounted']]
    direct_unmapped = [row for row in direct if not row['accounted']]
    families = collections.Counter(row['family'] for row in entries)
    family_stats = collections.defaultdict(lambda: collections.Counter())
    for row in entries:
        if row['role'] != 'business':
            continue
        stat = family_stats[row['family']]
        stat['business'] += 1
        stat[row['bucket']] += 1
    catalog = {
        'schema': 1,
        'source': str(INDEX.relative_to(ROOT)),
        'sourceGraph': str(GRAPH.relative_to(ROOT)),
        'method': 'Join the reviewed symbol index with the source graph; classify icons/wrappers separately and keep unresolved business symbols explicit.',
        'totals': {
            'symbols': len(entries),
            'direct': len(direct),
            'nested': len(entries) - len(direct),
            'business': roles['business'],
            'icons': roles['icon'],
            'wrappers': roles['wrapper'],
            **{key: counts[key] for key in ('implemented', 'partial', 'missing', 'reviewedOnly', 'outOfScope', 'unknown')},
            'implementedBusiness': sum(1 for row in business if row['bucket'] == 'implemented'),
            'notImplementedBusiness': len(unresolved),
            'nestedLocatedByFamily': sum(1 for row in business if row.get('locator')),
            'directUnmapped': len(direct_unmapped),
            'families': len(families),
            'rendererRecorded': sum(1 for row in business if row.get('localRenderer')),
            'rendererMissing': sum(1 for row in business if not row.get('localRenderer')),
            'suiteRecorded': sum(1 for row in business if row.get('stateSuite')),
            'suiteCitedOnly': sum(1 for row in business if not row.get('stateSuite') and row.get('suiteCited')),
            'suiteSilent': sum(1 for row in business if not row.get('stateSuite') and not row.get('suiteCited')),
        },
        'buckets': {key: counts[key] for key in ('implemented', 'partial', 'missing', 'reviewedOnly', 'outOfScope', 'iconOnly', 'unknown')},
        'roles': dict(roles),
        'notImplementedBusiness': [row['symbol'] for row in unresolved],
        'directUnmapped': [row['symbol'] for row in direct_unmapped],
        'evidenceGaps': {
            'rendererMissing': [row['symbol'] for row in business if not row.get('localRenderer')],
            'suiteSilent': [row['symbol'] for row in business if not row.get('stateSuite') and not row.get('suiteCited')],
        },
        'familyStats': [{'family': name, **dict(stat)} for name, stat in sorted(family_stats.items(), key=lambda item: -item[1]['business'])],
        'components': entries,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(catalog, ensure_ascii=False, indent=1) + '\n')
    usage = {
        'schema': 1,
        'sourceGraph': str(GRAPH.relative_to(ROOT)),
        'method': 'Conversation entry -> nearest family -> declared event key; only direct symbols are treated as renderable entries.',
        'events': {},
        'directSymbols': [row for row in direct],
        'unmappedDirect': [row['symbol'] for row in direct_unmapped],
        'eventCoverage': round(sum(1 for row in direct if row['event']) / len(direct), 4) if direct else 0,
        'unmappedFamilies': sorted({row['family'] for row in direct_unmapped}),
    }
    for row in direct:
        usage['events'].setdefault(row['event'] or 'unmapped', []).append(row['symbol'])
    args.usage.write_text(json.dumps(usage, ensure_ascii=False, indent=1) + '\n')
    lines = [
        '# Manus 对话流组件目录（生成）',
        '',
        '此文件由 `scripts/manus_component_catalog.py` 从组件索引与源码引用图生成，不是完成声明。',
        '',
        '## 总览',
        '',
        '| 指标 | 数值 |',
        '| --- | ---: |',
    ]
    for key, value in catalog['totals'].items():
        lines.append(f'| {key} | {value} |')
    lines += ['', '## 未解决业务符号', '']
    lines += [f'- `{symbol}` — {next(row["family"] for row in entries if row["symbol"] == symbol)}' for symbol in catalog['notImplementedBusiness'][:40]]
    lines += ['', '## 业务符号最多的族', '', '| 族 | 业务符号 | implemented | partial | reviewedOnly |', '| --- | ---: | ---: | ---: | ---: |']
    for stat in catalog['familyStats'][:15]:
        lines.append(f"| {stat['family']} | {stat['business']} | {stat.get('implemented', 0)} | {stat.get('partial', 0)} | {stat.get('reviewedOnly', 0)} |")
    if len(catalog['notImplementedBusiness']) > 40:
        lines.append(f'- ... 另有 {len(catalog["notImplementedBusiness"]) - 40} 个')
    lines += ['', '## 证据覆盖', '',
              '| 指标 | 业务符号 |', '| --- | ---: |',
              f"| 有 renderer 映射 | {catalog['totals']['rendererRecorded']} |",
              f"| 缺 renderer 映射 | {catalog['totals']['rendererMissing']} |",
              f"| 有状态套件登记 | {catalog['totals']['suiteRecorded']} |",
              f"| 仅状态文本引用套件 | {catalog['totals']['suiteCitedOnly']} |",
              f"| 套件与引用都缺 | {catalog['totals']['suiteSilent']} |",
              '', '未被索引登记 renderer 的族（符号数）：', '']
    renderer_gap = collections.Counter(row['family'] for row in business if not row.get('localRenderer'))
    lines += [f'- {name} — {count}' for name, count in renderer_gap.most_common(15)] or ['- 无']
    lines += ['', '## 直接符号未映射', '']
    lines += [f'- `{symbol}`' for symbol in catalog['directUnmapped'][:40]] or ['- 无']
    args.summary.write_text('\n'.join(lines) + '\n')
    print(json.dumps(catalog['totals'], ensure_ascii=False))
    print('business without implementation evidence:', len(unresolved), 'direct unmapped:', len(direct_unmapped))


if __name__ == '__main__':
    main()
