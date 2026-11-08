#!/usr/bin/env python3
"""Capture a delivery state with the same spec extractor the reference oracle uses.

    python3 scripts/delivery_snapshot.py --state task --out reports/delivery-snapshot

The delivery server is started from `dist/` on a free port; a state names the hash route,
viewport and optional actions. Output mirrors the oracle layout so `spec_diff.py` can pair them.
"""
from __future__ import annotations

import argparse
import json
import socket
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STATES = ROOT / 'scripts/fixtures/delivery-states.json'
sys.path.insert(0, str(ROOT / 'scripts'))

from spec_snapshot import extract  # noqa: E402
from playwright_launch import launch  # noqa: E402


def free_port() -> int:
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        return sock.getsockname()[1]


def capture(states: list, out: Path, dist: Path) -> dict:
    from playwright.sync_api import sync_playwright
    port = free_port()
    server = subprocess.Popen([sys.executable, str(ROOT / 'scripts/serve_demo.py'), '--port', str(port), '--host', '127.0.0.1'],
                              cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                              env={**__import__('os').environ, 'TEAM_DELIVERY': str(dist)})
    for _ in range(80):
        try:
            with socket.create_connection(('127.0.0.1', port), timeout=0.3):
                break
        except OSError:
            time.sleep(0.1)
    results = []
    try:
        with sync_playwright() as playwright:
            browser = launch(playwright)
            for state in states:
                width, height = state.get('viewport', [1440, 900])
                page = browser.new_page(viewport={'width': width, 'height': height}, device_scale_factor=1)
                errors = []
                page.on('console', lambda message: errors.append(message.text[:120]) if message.type == 'error' else None)
                page.on('pageerror', lambda error: errors.append(str(error)[:120]))
                page.goto(f'http://127.0.0.1:{port}{state["path"]}', wait_until='load', timeout=120000)
                page.wait_for_function(state.get('wait', "document.querySelector('[data-testid=chat-transcript]') || document.querySelector('main')"), timeout=60000)
                page.wait_for_timeout(state.get('settle', 1200))
                for action in state.get('actions', []):
                    if action.get('click'):
                        page.click(action['click'], timeout=15000)
                    if action.get('wait'):
                        page.wait_for_function(action['wait'], timeout=30000)
                    page.wait_for_timeout(action.get('settle', 300))
                spec = extract(page, state.get('root', 'body'))
                directory = out / state['name']
                directory.mkdir(parents=True, exist_ok=True)
                page.screenshot(path=str(directory / 'screenshot.png'))
                (directory / 'spec.json').write_text(json.dumps(spec, ensure_ascii=False, indent=1) + '\n')
                (directory / 'meta.json').write_text(json.dumps({'state': state, 'dist': str(dist),
                                                                 'viewport': [width, height], 'consoleErrors': errors[:5]}, ensure_ascii=False, indent=1) + '\n')
                results.append({'state': state['name'], 'nodes': len(spec['nodes']), 'errors': len(errors)})
                page.close()
            browser.close()
    finally:
        server.terminate()
        server.wait(timeout=10)
    return {'states': results}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--state', action='append', default=[])
    parser.add_argument('--all', action='store_true')
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--out', type=Path, default=ROOT / 'reports/delivery-snapshot')
    args = parser.parse_args()
    if not (args.dist / 'desktop/index.html').is_file():
        raise SystemExit('delivery build missing at ' + str(args.dist) + '; run make build-demo first')
    states = json.loads(STATES.read_text())['states']
    if args.state:
        wanted = set(args.state)
        states = [state for state in states if state['name'] in wanted]
        if not states:
            raise SystemExit('unknown delivery state: ' + ', '.join(sorted(wanted)))
    elif not args.all:
        states = states[:1]
    summary = capture(states, args.out, args.dist)
    (args.out / 'index.json').write_text(json.dumps(summary, ensure_ascii=False, indent=1) + '\n')
    for row in summary['states']:
        print('captured ' + row['state'] + ': ' + str(row['nodes']) + ' nodes, ' + str(row['errors']) + ' console errors')
    print('PASS delivery snapshot: ' + str(len(summary['states'])) + ' state(s)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
