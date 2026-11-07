#!/usr/bin/env python3
"""Capture the reference demo as an oracle: screenshot plus a numeric DOM spec per state.

The recovered reference app lives in a read-only tree and never ships with the delivery. This
tool serves its built output, drives it with Playwright and writes `spec.json` + `screenshot.png`
per state so the delivery can be compared against something executable instead of memory.

    python3 scripts/reference_oracle.py [--state task] [--all] [--out DIR]
"""
from __future__ import annotations

import argparse
import functools
import http.server
import json
import socketserver
import sys
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DIST = Path('/data/code/references/legacy/manus-source-recovery/recovered/app/dist')
GALLERY_DIST = Path('/data/code/references/legacy/manus-source-recovery/recovered/gallery/dist')
STATES = ROOT / 'scripts/fixtures/reference-states.json'
GALLERY_STATES = ROOT / 'scripts/fixtures/gallery-states.json'
OUT = ROOT / 'reports/reference-oracle'
sys.path.insert(0, str(ROOT / 'scripts'))

from spec_snapshot import extract  # noqa: E402


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):  # keep the capture output readable
        pass


def serve(directory: Path, port: int = 0):
    handler = functools.partial(Quiet, directory=str(directory))
    httpd = socketserver.TCPServer(('127.0.0.1', port), handler)
    httpd.allow_reuse_address = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, httpd.server_address[1]


def capture(dist: Path, states: list, out: Path) -> dict:
    from playwright.sync_api import sync_playwright
    httpd, port = serve(dist)
    results = []
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            for state in states:
                width, height = state.get('viewport', [1440, 900])
                page = browser.new_page(viewport={'width': width, 'height': height}, device_scale_factor=1)
                errors = []
                page.on('console', lambda message: errors.append(message.text[:120]) if message.type == 'error' else None)
                page.on('pageerror', lambda error: errors.append(str(error)[:120]))
                page.goto(f'http://127.0.0.1:{port}/', wait_until='load', timeout=120000)
                page.wait_for_function('window.__READY__ === true', timeout=180000)
                page.evaluate("location.hash = " + json.dumps(state.get('hash', '')))
                page.wait_for_timeout(state.get('settle', 1500))
                for action in state.get('actions', []):
                    if action.get('click'):
                        page.click(action['click'], timeout=15000)
                    if action.get('wait'):
                        page.wait_for_function(action['wait'], timeout=30000)
                    page.wait_for_timeout(action.get('settle', 300))
                spec = extract(page, state.get('root', 'main'))
                directory = out / state['name']
                directory.mkdir(parents=True, exist_ok=True)
                page.screenshot(path=str(directory / 'screenshot.png'))
                (directory / 'spec.json').write_text(json.dumps(spec, ensure_ascii=False, indent=1) + '\n')
                (directory / 'meta.json').write_text(json.dumps({
                    'state': state, 'dist': str(dist), 'ready': True,
                    'viewport': [width, height], 'consoleErrors': errors[:5],
                }, ensure_ascii=False, indent=1) + '\n')
                results.append({'state': state['name'], 'nodes': len(spec['nodes']), 'errors': len(errors)})
                page.close()
            browser.close()
    finally:
        httpd.shutdown()
    return {'states': results}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=None,
                        help='reference build; defaults to the app build, use --gallery for the component gallery')
    parser.add_argument('--gallery', action='store_true', help='serve recovered/gallery/dist instead of the app')
    parser.add_argument('--state', action='append', default=[])
    parser.add_argument('--all', action='store_true')
    parser.add_argument('--out', type=Path, default=OUT)
    args = parser.parse_args()
    dist = args.dist or (GALLERY_DIST if args.gallery else DEFAULT_DIST)
    if not (dist / 'index.html').is_file():
        print('reference build not found at ' + str(dist) + '; oracle skipped')
        return 0
    try:
        import playwright  # noqa: F401
    except Exception:
        print('playwright is not installed; oracle skipped')
        return 0
    states = json.loads((GALLERY_STATES if args.gallery else STATES).read_text())['states']
    if args.state:
        wanted = set(args.state)
        states = [state for state in states if state['name'] in wanted]
        if not states:
            raise SystemExit('unknown reference state: ' + ', '.join(sorted(wanted)))
    elif not args.all:
        states = states[:1]
    summary = capture(dist, states, args.out)
    (args.out / 'index.json').write_text(json.dumps(summary, ensure_ascii=False, indent=1) + '\n')
    for row in summary['states']:
        print('captured ' + row['state'] + ': ' + str(row['nodes']) + ' nodes, ' + str(row['errors']) + ' console errors')
    print('PASS reference oracle: ' + str(len(summary['states'])) + ' state(s) under '
          + str(args.out.relative_to(ROOT) if args.out.is_relative_to(ROOT) else args.out))
    return 0


if __name__ == '__main__':
    sys.exit(main())
