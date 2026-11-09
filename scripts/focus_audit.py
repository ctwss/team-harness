#!/usr/bin/env python3
"""Check that keyboard focus is visible on every interactive control of the shipped pages.

For each page the script walks the tab order and compares the focused element's computed outline and
box-shadow with its resting style. A control that shows no change is a keyboard trap for sighted
users, which no screenshot baseline catches.

    python3 scripts/focus_audit.py [--client both] [--limit 30]
"""
from __future__ import annotations

import argparse
import json
import os
import socket
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from playwright_launch import launch  # noqa: E402

OUT = ROOT / 'reports/summary/focus-audit.json'
PAGES = {
    'desktop': ['#/overview', '#/task/example-manus-collaboration-auth-6', '#/artifacts', '#/team', '#/settings'],
    'mobile': ['#/pages/index/index', '#/pages/task/index?id=example-manus-travel-week-6', '#/pages/artifacts/index',
               '#/pages/tasks/index', '#/pages/settings/index'],
}
VIEWPORTS = {'desktop': (1440, 900), 'mobile': (390, 844)}

PROBE = r'''
() => {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const chain = [];
  let node = el;
  for (let depth = 0; depth < 4 && node; depth += 1) { chain.push(node); node = node.parentElement; }
  const snap = () => chain.map((item) => {
    const s = getComputedStyle(item);
    return [s.outlineWidth, s.outlineStyle, s.outlineColor, s.boxShadow].join('|');
  });
  const focused = snap();
  el.blur();
  const resting = snap();
  el.focus();
  const changed = focused.some((value, index) => value !== resting[index]);
  const style = getComputedStyle(el);
  return {
    tag: el.tagName.toLowerCase(),
    cls: String(el.className || '').split(' ')[0].slice(0, 30),
    text: (el.textContent || '').trim().slice(0, 16),
    focusVisible: changed,
    outline: style.outlineWidth + ' ' + style.outlineStyle,
    shadow: String(style.boxShadow).slice(0, 40),
  };
}
'''


def free_port() -> int:
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        return sock.getsockname()[1]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--client', default='both', choices=('desktop', 'mobile', 'both'))
    parser.add_argument('--limit', type=int, default=30)
    args = parser.parse_args()
    port = free_port()
    server = subprocess.Popen([sys.executable, str(ROOT / 'scripts/serve_demo.py'), '--port', str(port), '--host', '127.0.0.1'],
                              cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                              env={**os.environ, 'TEAM_DELIVERY': str(ROOT / 'dist')})
    for _ in range(100):
        try:
            with socket.create_connection(('127.0.0.1', port), timeout=0.3):
                break
        except OSError:
            time.sleep(0.1)
    findings: dict = {}
    clients = ['desktop', 'mobile'] if args.client == 'both' else [args.client]
    from playwright.sync_api import sync_playwright
    try:
        with sync_playwright() as playwright:
            browser = launch(playwright)
            for client in clients:
                width, height = VIEWPORTS[client]
                context = browser.new_context(viewport={'width': width, 'height': height}, device_scale_factor=1)
                page = context.new_page()
                for route in PAGES[client]:
                    try:
                        page.goto(f'http://127.0.0.1:{port}/{client}/{route}', wait_until='domcontentloaded', timeout=20000)
                        page.wait_for_timeout(1200)
                        rows = []
                        page.evaluate("document.body.focus()")
                        for _ in range(args.limit):
                            page.keyboard.press('Tab')
                            row = page.evaluate(PROBE)
                            if row:
                                rows.append(row)
                    except Exception as error:
                        findings[f'{client} {route}'] = {'error': str(error)[:120]}
                        continue
                    missing = [row for row in rows if not row['focusVisible']]
                    if missing:
                        findings[f'{client} {route}'] = missing
                context.close()
            browser.close()
    finally:
        server.terminate()
    total = sum(len(value) if isinstance(value, list) else 1 for value in findings.values())
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({'schema': 1, 'total': total, 'pages': findings}, ensure_ascii=False, indent=1) + '\n')
    print('focus audit: ' + str(total) + ' control(s) without a visible focus ring across ' + str(len(findings)) + ' page(s)')
    print('report: ' + str(OUT))
    return 0


if __name__ == '__main__':
    sys.exit(main())
