#!/usr/bin/env python3
"""Run independent fast gates concurrently and preserve readable output."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[1]
COMMANDS = [
    ("docs", ["python3", "scripts/check_docs.py"], ROOT),
    ("model", ["node", "scripts/test_model.mjs"], ROOT),
    ("ui-contracts", ["node", "scripts/test_ui_contracts.mjs"], ROOT),
    ("verification-syntax", ["python3", "-m", "py_compile", "scripts/build_demo.py", "scripts/check_fast.py", "scripts/test_verify_plan.py", "scripts/verification_manifest.py", "scripts/verify_changed.py", "scripts/verify_demo.py", "scripts/verify_full_sharded.py", "scripts/verify_targeted.py", "scripts/verify_visual.py", "scripts/verify_ui_states.py", "scripts/verify_visual_baselines.py"], ROOT),
    ("verification-plan", ["python3", "scripts/test_verify_plan.py"], ROOT),
    ("build-cache", ["python3", "scripts/test_build_cache.py"], ROOT),
    ("typecheck", ["node", "scripts/typecheck.mjs"], ROOT / "apps/desktop"),
]


def run(item):
    name, command, cwd = item
    started = time.monotonic()
    result = subprocess.run(command, cwd=cwd, capture_output=True, text=True)
    return name, command, result, round(time.monotonic() - started, 2)


started = time.monotonic()
with ThreadPoolExecutor(max_workers=len(COMMANDS)) as pool:
    results = list(pool.map(run, COMMANDS))
failed = False
for name, command, result, seconds in results:
    print("== " + name + " (" + str(seconds) + "s) ==", flush=True)
    output = (result.stdout + result.stderr).strip()
    if output:
        print(output)
    if result.returncode:
        failed = True
        print("FAIL " + " ".join(command), file=sys.stderr)
if failed:
    raise SystemExit(1)
print("PASS fast gates: docs, model, UI contracts, verification syntax/plan, build cache and strict types (" + str(round(time.monotonic() - started, 2)) + "s)", flush=True)
