#!/usr/bin/env python3
"""Measure narrow-viewport reflow for shipped pages.

WCAG 1.4.10 requires a 320 CSS-pixel view to be usable without horizontal scrolling. This probe
checks document and body scroll width, elements that extend past the viewport, and scroll containers
whose content is wider than their visible box. It is a measurement tool: it records, but does not fix.
"""
from __future__ import annotations

import argparse, json, os, socket, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from playwright_launch import launch  # noqa: E402
OUT = ROOT / 'reports/summary/reflow-audit.json'
PAGES = {
    'desktop': ['#/overview', '#/task/example-manus-collaboration-auth-6', '#/artifacts', '#/team', '#/machines', '#/settings'],
    'mobile': ['#/pages/index/index', '#/pages/task/index?id=example-manus-travel-week-6', '#/pages/artifacts/index', '#/pages/tasks/index', '#/pages/team/index', '#/pages/settings/index'],
}
PROBE = r'''
() => {
  const doc = document.documentElement;
  const out = {
    viewport: [innerWidth, innerHeight], documentScrollWidth: doc.scrollWidth, bodyScrollWidth: document.body?.scrollWidth || 0,
    documentHorizontalOverflow: doc.scrollWidth > innerWidth + 1 || (document.body?.scrollWidth || 0) > innerWidth + 1,
    horizontalScrollContainers: [], protruding: [], narrowText: []
  };
  const label = (el) => {
    const cls = typeof el.className === 'string' ? el.className.split(' ').filter(Boolean).slice(0, 2).join('.') : '';
    return el.tagName.toLowerCase() + (cls ? '.' + cls : '') + (el.id ? '#' + el.id : '');
  };
  for (const el of document.querySelectorAll('*')) {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (!r.width || !r.height || cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (el.scrollWidth > el.clientWidth + 2 && ['auto','scroll'].includes(cs.overflowX) && el.querySelector('button,input,select,textarea,a,[tabindex]')) {
      out.horizontalScrollContainers.push({element: label(el), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth});
    }
    if ((r.left < -1 || r.right > innerWidth + 1) && cs.position !== 'fixed') {
      let clipped = false;
      for (let p = el.parentElement; p; p = p.parentElement) {
        const ps = getComputedStyle(p), pr = p.getBoundingClientRect();
        if (['auto','scroll'].includes(ps.overflowX) && pr.left >= -1 && pr.right <= innerWidth + 1) { clipped = true; break; }
        if (p === doc) break;
      }
      for (let p = el.parentElement; p; p = p.parentElement) {
        const ps = getComputedStyle(p), pr = p.getBoundingClientRect();
        if (['hidden','clip'].includes(ps.overflowX) && pr.left >= -1 && pr.right <= innerWidth + 1 && r.left < pr.right && r.right > pr.left) { clipped = true; break; }
        if (p === doc) break;
      }
      if (!clipped) out.protruding.push({element: label(el), left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width), position: cs.position});
    }
    if (el.children.length === 0 && (el.textContent || '').trim()) {
      const txt = el.textContent.trim();
      if (txt.length > 10 && cs.whiteSpace === 'nowrap' && el.scrollWidth > el.clientWidth + 2 && cs.textOverflow !== 'ellipsis' && cs.overflow === 'visible') {
        out.narrowText.push({element: label(el), text: txt.slice(0, 42), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth});
      }
    }
  }
  const uniq = rows => [...new Map(rows.map(r => [JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'text'))), r])).values()];
  out.horizontalScrollContainers = uniq(out.horizontalScrollContainers).slice(0, 12);
  out.protruding = uniq(out.protruding).slice(0, 20);
  out.narrowText = uniq(out.narrowText).slice(0, 12);
  return out;
}
'''
def free_port():
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0)); return s.getsockname()[1]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--client', default='both', choices=['desktop','mobile','both'])
    ap.add_argument('--width', type=int, default=320)
    ap.add_argument('--height', type=int, default=568)
    ap.add_argument('--all-tasks', action='store_true')
    ap.add_argument('--theme', default='light', choices=['light','dark'])
    ap.add_argument('--out', default=str(OUT))
    args = ap.parse_args()
    from playwright.sync_api import sync_playwright
    port = free_port()
    server = subprocess.Popen([sys.executable, str(ROOT/'scripts/serve_demo.py'), '--port', str(port), '--host', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env={**os.environ, 'TEAM_DELIVERY': str(ROOT/'dist')})
    for _ in range(100):
        try:
            with socket.create_connection(('127.0.0.1', port), timeout=.3): break
        except OSError: time.sleep(.1)
    pages = PAGES
    if args.all_tasks:
        usage = json.loads(subprocess.run(['node', str(ROOT/'scripts/fixtures/render-seed-usage.mjs')], cwd=str(ROOT), check=True, capture_output=True, text=True).stdout)
        tasks = [t['id'] for t in usage['tasks']]
        pages = {'desktop': ['#/task/'+t for t in tasks], 'mobile': ['#/pages/task/index?id='+t for t in tasks]}
    clients = ['desktop','mobile'] if args.client == 'both' else [args.client]
    findings, totals = {}, {'pages':0,'horizontalOverflow':0,'protruding':0,'horizontalContainers':0,'narrowText':0,'errors':0}
    try:
        with sync_playwright() as pw:
            browser = launch(pw)
            for client in clients:
                ctx = browser.new_context(viewport={'width': args.width, 'height': args.height}, device_scale_factor=1)
                page = ctx.new_page()
                if args.theme == 'dark': page.add_init_script("localStorage.setItem('team-harness.theme','dark')")
                for route in pages[client]:
                    totals['pages'] += 1
                    try:
                        page.goto(f'http://127.0.0.1:{port}/{client}/{route}', wait_until='domcontentloaded', timeout=20000)
                        page.wait_for_timeout(1100)
                        r = page.evaluate(PROBE)
                    except Exception as e:
                        totals['errors'] += 1; findings[f'{client} {route}'] = {'error': str(e)[:160]}; continue
                    if r['documentHorizontalOverflow'] or r['protruding'] or r['horizontalScrollContainers'] or r['narrowText']:
                        findings[f'{client} {route}'] = r
                    totals['horizontalOverflow'] += int(r['documentHorizontalOverflow'])
                    totals['protruding'] += len(r['protruding'])
                    totals['horizontalContainers'] += len(r['horizontalScrollContainers'])
                    totals['narrowText'] += len(r['narrowText'])
                ctx.close()
            browser.close()
    finally:
        server.terminate()
    out = Path(args.out); out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({'schema':1,'width':args.width,'height':args.height,'theme':args.theme,'totals':totals,'findings':findings},ensure_ascii=False,indent=1)+'\n')
    print('reflow audit: ' + ' · '.join(f'{k} {v}' for k,v in totals.items()) + f'\nreport: {out}')
    return 0
if __name__ == '__main__': raise SystemExit(main())
