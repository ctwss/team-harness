#!/usr/bin/env python3
"""Keep the desktop plugin build on the safe minification settings.

esbuild shortens CSS-module local names per file when identifiers are minified
(`.transcript` → `.o`). Every plugin's styles then share one injected stylesheet, so two
unrelated modules can own the same short name and restyle each other — this happened once
and moved the frozen rendering spec. Whitespace and syntax minification keep most of the
size win and leave local names unique (`Chat_transcript`, `Workspace_newTask`).
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / 'apps/desktop/scripts/build.mjs'


def setting(source: str, name: str) -> str | None:
    match = re.search(rf'\b{name}\s*:\s*([A-Za-z]+)', source)
    return match.group(1) if match else None


def main() -> int:
    source = BUILD.read_text()
    failures = []
    if setting(source, 'minify') == 'true':
        failures.append('minify: true shortens CSS-module local names; use minifyWhitespace + minifySyntax')
    if setting(source, 'minifyIdentifiers') == 'true':
        failures.append('minifyIdentifiers: true shortens CSS-module local names')
    if setting(source, 'minifyWhitespace') != 'true':
        failures.append('minifyWhitespace: true is missing')
    if setting(source, 'minifySyntax') != 'true':
        failures.append('minifySyntax: true is missing')
    if "'local-css'" not in source:
        failures.append("the '.module.css' loader must stay 'local-css'")
    if failures:
        print('FAIL build config', file=sys.stderr)
        for failure in failures:
            print(' -', failure, file=sys.stderr)
        return 1
    print('PASS build config: CSS-module local names stay unique under minification')
    return 0


if __name__ == '__main__':
    sys.exit(main())
