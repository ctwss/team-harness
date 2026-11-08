#!/usr/bin/env python3
"""Report CSS classes that no source file references, and fail on new ones.

Dead style is invisible to every behavioural suite: a renamed component leaves its old rules behind
and the page still passes. This script inventories module CSS classes and global `th-` classes, keeps
a reviewed baseline, and fails when a *new* dead class appears so the debt cannot grow silently.

    python3 scripts/dead_style_audit.py [--write] [--check]
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASELINE = ROOT / 'scripts/fixtures/dead-style-baseline.json'
REPORT = ROOT / 'reports/summary/dead-style.json'
SOURCE_GLOBS = ('apps/desktop/src/**/*.tsx', 'apps/desktop/src/**/*.ts', 'apps/mobile/**/*.vue',
                'apps/mobile/**/*.uvue', 'packages/demo/**/*.ts')
CLASS = re.compile(r'\.([a-zA-Z][\w-]*)')


def sources() -> str:
    chunks = []
    for pattern in SOURCE_GLOBS:
        for path in ROOT.glob(pattern):
            chunks.append(path.read_text(encoding='utf-8', errors='replace'))
    return '\n'.join(chunks)


def collect() -> dict:
    code = sources()
    report: dict = {'moduleCss': {}, 'globalCss': {}}
    for path in sorted(ROOT.glob('apps/desktop/src/**/*.module.css')):
        text = path.read_text(encoding='utf-8', errors='replace')
        for name in sorted(set(CLASS.findall(text))):
            if re.search(r'\b' + re.escape(name) + r'\b', code):
                continue
            report['moduleCss'].setdefault(name, []).append(str(path.relative_to(ROOT)))
    for path in sorted(ROOT.glob('packages/demo/visual/*.css')):
        text = path.read_text(encoding='utf-8', errors='replace')
        for name in sorted({match for match in CLASS.findall(text) if match.startswith('th-')}):
            if re.search(r'\b' + re.escape(name) + r'\b', code):
                continue
            report['globalCss'].setdefault(name, []).append(str(path.relative_to(ROOT)))
    return report


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    report = collect()
    module_names = sorted(report['moduleCss'])
    global_names = sorted(report['globalCss'])
    if args.write:
        BASELINE.write_text(json.dumps({'schema': 1,
                                        'note': '已复核的死样式基线：新增条目会让 dead-style 门禁失败，修掉后请从基线移除。',
                                        'moduleCss': {name: report['moduleCss'][name] for name in module_names},
                                        'globalCss': {name: report['globalCss'][name] for name in global_names}},
                                       ensure_ascii=False, indent=1) + '\n')
        print('wrote baseline with ' + str(len(module_names)) + ' module and ' + str(len(global_names)) + ' global classes')
    baseline = json.loads(BASELINE.read_text()) if BASELINE.exists() else {'moduleCss': {}, 'globalCss': {}}
    known_module = set(baseline.get('moduleCss') or {})
    known_global = set(baseline.get('globalCss') or {})
    new_module = [name for name in module_names if name not in known_module]
    new_global = [name for name in global_names if name not in known_global]
    fixed = sorted(known_module - set(module_names)) + sorted(known_global - set(global_names))
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps({'moduleCss': report['moduleCss'], 'globalCss': report['globalCss'],
                                  'new': {'moduleCss': new_module, 'globalCss': new_global},
                                  'resolvedSinceBaseline': fixed}, ensure_ascii=False, indent=1) + '\n')
    print('dead style: ' + str(len(module_names)) + ' module class(es) · ' + str(len(global_names)) + ' global class(es)'
          + (' · new ' + str(len(new_module) + len(new_global)) if new_module or new_global else '')
          + (' · resolved ' + str(len(fixed)) if fixed else ''))
    if args.check and (new_module or new_global):
        for name in new_module:
            print('new dead module class: ' + name + ' in ' + ', '.join(report['moduleCss'][name]), file=sys.stderr)
        for name in new_global:
            print('new dead global class: ' + name + ' in ' + ', '.join(report['globalCss'][name]), file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
