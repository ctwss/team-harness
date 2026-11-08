"""Launch Chromium for the audit/capture scripts, preferring the bundled headless shell.

The sandbox image sometimes ships only the full Chromium build, so a plain `launch()` fails with
"Executable doesn't exist". Falling back to `channel='chromium'` keeps the scripts runnable without
touching every call site.
"""
from __future__ import annotations


def launch(playwright):
    try:
        return playwright.chromium.launch()
    except Exception:
        return playwright.chromium.launch(channel='chromium')
