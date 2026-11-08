#!/usr/bin/env python3
"""Audit rendering details that behavioural suites do not see: overflow, clipping, tap targets,
contrast, unlabelled controls and duplicate ids across the shipped pages.

Every finding carries the page, selector and measured values so a fix can be verified afterwards.
Nothing here changes the delivery; it produces `reports/summary/ui-detail-audit.json`.

    python3 scripts/ui_detail_audit.py [--client desktop|mobile|both]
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
OUT = ROOT / 'reports/summary/ui-detail-audit.json'  # overridden by --out
PAGES = {
    'desktop': ['#/overview', '#/task/example-manus-collaboration-auth-6', '#/artifacts', '#/team', '#/machines', '#/settings'],
    'mobile': ['#/pages/index/index', '#/pages/task/index?id=example-manus-travel-week-6', '#/pages/artifacts/index',
               '#/pages/tasks/index', '#/pages/team/index', '#/pages/settings/index'],
}
VIEWPORTS = {'desktop': (1440, 900), 'mobile': (390, 844)}

PROBE = r'''
() => {
  const out = {overflow: [], clipped: [], targets: [], contrast: [], unlabelled: [], duplicateIds: []};
  const label = (el) => (el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ')[0].slice(0, 28) : ''));
  const parse = (value) => {
    const m = String(value).match(/rgba?\(([^)]+)\)/); if (!m) return null;
    const parts = m[1].split(',').map((v) => parseFloat(v));
    return {r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1};
  };
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const blend = (fg, bg) => ({r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1});
  const background = (el) => {
    let node = el;
    while (node) {
      const c = parse(getComputedStyle(node).backgroundColor);
      if (c && c.a > 0.5) return c;
      node = node.parentElement;
    }
    return {r: 255, g: 255, b: 255, a: 1};
  };
  const IGNORE = /visuallyHidden|uni-input-input|heroArt|artThumb|artifact-thumbnail|website-thumbnail|documentPreview|document-preview|th-disclosure|th-typing|spinning/;
  const seen = new Set();
  for (const el of document.querySelectorAll('*')) {
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const visible = rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
    if (!visible) continue;
    if (IGNORE.test(String(el.className || ''))) continue;
    if (el.id) { if (seen.has(el.id)) out.duplicateIds.push(el.id); seen.add(el.id); }
    // Only nowrap/pre text can be cut mid-line; wrapping containers report a wider scrollWidth while
    // still showing every character, so they are not findings.
    if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 4 && ['hidden', 'clip'].includes(style.overflowX)
        && ['nowrap', 'pre'].includes(style.whiteSpace)
        && !style.textOverflow.includes('ellipsis') && !(style.webkitTextOverflow || '').includes('ellipsis')) {
      out.clipped.push({element: label(el), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth});
    }
    if (el.scrollWidth > document.documentElement.clientWidth + 2 && rect.width > document.documentElement.clientWidth * 0.9
        && !['auto', 'scroll', 'hidden', 'clip'].includes(style.overflowX)) {
      out.overflow.push({element: label(el), scrollWidth: el.scrollWidth, width: Math.round(rect.width)});
    }
    const interactive = el.matches('button, a[href], input, select, textarea, summary, [role=button]');
    if (interactive && window.innerWidth <= 520) {
      const name = (el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('placeholder')
        || el.textContent || el.closest('label')?.textContent || el.closest('uni-label')?.textContent || '').trim();
      if (!name) out.unlabelled.push(label(el));
      // The reference UI is deliberately dense (28-36px controls); only sub-24px targets are defects.
      const severe = 24;
      // The expense demo is a simulated phone screen rendered inside a card; its density is part of
      // the artwork, so tap-target rules do not apply there.
      if ((rect.width < severe || rect.height < severe) && el.matches('button, [role=button], summary')
          && !el.closest('.th-expense-demo')) {
        out.targets.push({element: label(el), w: Math.round(rect.width), h: Math.round(rect.height)});
      }
    }
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue;  // disabled text is exempt from contrast
    const text = (el.textContent || '').trim();
    if (text && el.children.length === 0 && parseFloat(style.fontSize) < 24) {
      const fg = parse(style.color); if (!fg || fg.a === 0) continue;  // gradient-clipped text is transparent by design
      if ((style.backgroundClip || style.webkitBackgroundClip || '').includes('text')) continue;
      const bg = background(el);
      const solid = fg.a < 1 ? blend(fg, bg) : fg;
      const ratio = (Math.max(lum(solid), lum(bg)) + 0.05) / (Math.min(lum(solid), lum(bg)) + 0.05);
      if (ratio < 3.0) out.contrast.push({element: label(el), ratio: Math.round(ratio * 100) / 100, color: style.color, text: text.slice(0, 18)});
    }
  }
  const uniq = (rows, key) => { const m = new Map(); for (const row of rows) { const k = JSON.stringify(row[key] ? row[key] : row); if (!m.has(k)) m.set(k, row); } return [...m.values()]; };
  out.clipped = uniq(out.clipped, 'element').slice(0, 20);
  out.overflow = uniq(out.overflow, 'element').slice(0, 10);
  out.targets = uniq(out.targets, 'element').slice(0, 20);
  out.contrast = uniq(out.contrast, 'element').slice(0, 20);
  out.unlabelled = [...new Set(out.unlabelled)].slice(0, 10);
  out.duplicateIds = [...new Set(out.duplicateIds)].slice(0, 10);
  return out;
}
'''


def free_port() -> int:
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        return sock.getsockname()[1]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--client', default='both', choices=('desktop', 'mobile', 'both'))
    parser.add_argument('--theme', default='light', choices=('light', 'dark'))
    parser.add_argument('--out', default=str(OUT))
    parser.add_argument('--all-tasks', action='store_true',
                        help='audit every seeded task page instead of the six main routes')
    args = parser.parse_args()
    from playwright.sync_api import sync_playwright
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
    pages = PAGES
    if args.all_tasks:
        usage = json.loads(subprocess.run(['node', str(ROOT / 'scripts/fixtures/render-seed-usage.mjs')],
                                          cwd=str(ROOT), check=True, capture_output=True, text=True).stdout)
        tasks = [task['id'] for task in usage['tasks']]
        pages = {'desktop': ['#/task/' + task for task in tasks],
                 'mobile': ['#/pages/task/index?id=' + task for task in tasks]}
    findings: dict = {}
    clients = ['desktop', 'mobile'] if args.client == 'both' else [args.client]
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(channel='chromium')
            for client in clients:
                width, height = VIEWPORTS[client]
                context = browser.new_context(viewport={'width': width, 'height': height}, device_scale_factor=1)
                page = context.new_page()
                if args.theme == 'dark':
                    page.add_init_script("localStorage.setItem('team-harness.theme','dark')")
                for route in pages[client]:
                    try:
                        page.goto(f'http://127.0.0.1:{port}/{client}/{route}', wait_until='domcontentloaded', timeout=20000)
                        page.wait_for_timeout(1500)
                        result = page.evaluate(PROBE)
                    except Exception as error:  # a single slow page must not abort the whole sweep
                        findings[f'{client} {route}'] = {'error': str(error)[:120]}
                        continue
                    if any(result.values()):
                        findings[f'{client} {route}'] = result
                context.close()
            browser.close()
    finally:
        server.terminate()
    totals = {key: sum(len(page.get(key) or []) for page in findings.values())
              for key in ('overflow', 'clipped', 'targets', 'contrast', 'unlabelled', 'duplicateIds')}
    totals['errors'] = sum(1 for page in findings.values() if 'error' in page)
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({'schema': 1, 'theme': args.theme, 'totals': totals, 'pages': findings},
                              ensure_ascii=False, indent=1) + '\n')
    print('ui detail audit (' + args.theme + '): ' + ' · '.join(f'{key} {value}' for key, value in totals.items()))
    print('report: ' + str(out))
    return 0


if __name__ == '__main__':
    sys.exit(main())
