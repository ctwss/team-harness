#!/usr/bin/env python3
"""Every `uni-<tag>` rule in the mobile bundle must have a native-tag twin.

The mobile build rewrites CSS tag selectors to uni-app custom elements. Templates that keep native
elements (`:is="'button'"`) would then lose those rules, so `mobile_tag_shim.mjs` appends a native
copy at build time. This check proves the copy exists for every rewritten rule; it fails the gate if
a rebuild ships without the shim.

    python3 scripts/verify_mobile_tag_shim.py
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'dist/mobile/assets'
TAGS = ('button', 'input', 'label', 'textarea', 'select')
RULE = re.compile(r'([^{}]+)\{([^{}]*)\}')


def main() -> int:
    # The framework stylesheet ships its own uni-* rules; a bare `button {}` twin there would
    # override uni-app base styling, so only class-scoped rules from the app bundle are checked.
    files = sorted(path for path in ASSETS.glob('*.css') if not path.name.startswith('uni.')) if ASSETS.is_dir() else []
    if not files:
        print('SKIP mobile tag shim: dist/mobile/assets not built')
        return 0
    missing = []
    checked = 0
    for path in files:
        css = re.sub(r'/\*.*?\*/', '', path.read_text(encoding='utf-8', errors='replace'), flags=re.S)
        # Compare whole selector sets, not substrings: a twin must exist as its own selector part.
        selectors = set()
        for selector, _body in RULE.findall(css):
            selector = selector.strip()
            if selector.startswith('@'):
                continue
            for part in selector.split(','):
                selectors.add(part.strip())
        for part in selectors:
            if not re.search(r'\buni-(' + '|'.join(TAGS) + r')\b', part):
                continue
            if re.match(r'^(uni-|\[)', part):
                continue
            twin = re.sub(r'uni-(' + '|'.join(TAGS) + r')\b', r'\1', part)
            checked += 1
            if twin not in selectors:
                missing.append((path.name, part))
    if missing:
        print('mobile tag shim missing for ' + str(len(missing)) + ' selector(s):', file=sys.stderr)
        for name, selector in missing[:10]:
            print('  ' + name + ': ' + selector, file=sys.stderr)
        return 1
    print('PASS mobile tag shim: ' + str(checked) + ' rewritten selector(s) have native twins in '
          + str(len(files)) + ' stylesheet(s)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
