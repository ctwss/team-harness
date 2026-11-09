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
    ("image-canvas-layout", ["node", "scripts/test_image_canvas_layout.ts"], ROOT),
    ("image-canvas-archive", ["node", "scripts/test_image_canvas_archive.ts"], ROOT),
    ("image-text", ["node", "scripts/test_image_text.ts"], ROOT),
    ("image-canvas-clipboard", ["node", "scripts/test_image_canvas_clipboard.ts"], ROOT),
    ("image-canvas-settings", ["node", "scripts/test_image_canvas_settings.ts"], ROOT),
    ("slide-snap", ["node", "scripts/test_slide_snap.ts"], ROOT),
    ("video-editor-model", ["node", "scripts/test_video_editor.ts"], ROOT),
    ("slide-stream", ["node", "scripts/test_slide_stream.ts"], ROOT),
    ("verification-syntax", ["python3", "-m", "py_compile", "scripts/build_demo.py", "scripts/check_fast.py", "scripts/inventory_manus_dynamic.py", "scripts/inventory_manus_external_all.py", "scripts/inventory_manus_second_hop.py", "scripts/test_manus_export_owners.py", "scripts/test_manus_lexical.py", "scripts/test_verify_plan.py", "scripts/verification_manifest.py", "scripts/verify_changed.py", "scripts/verify_demo.py", "scripts/verify_full_sharded.py", "scripts/verify_targeted.py", "scripts/verify_answer_errors.py", "scripts/verify_media_generation.py", "scripts/verify_code_selection.py", "scripts/verify_plan_card.py", "scripts/verify_slides.py", "scripts/verify_thought.py", "scripts/verify_visual.py", "scripts/verify_ui_states.py", "scripts/verify_visual_baselines.py", "scripts/verify_video_editor.py", "scripts/visual_diff_preview.py", "scripts/boundary_ledger.py", "scripts/reflow_audit.py", "scripts/ui_detail_audit.py", "scripts/focus_audit.py", "scripts/playwright_launch.py", "scripts/token_parity.py", "scripts/import_reference_tokens.py", "scripts/spec_snapshot.py", "scripts/spec_diff.py", "scripts/spec_freeze.py", "scripts/component_pairs.py", "scripts/reference_oracle.py", "scripts/delivery_snapshot.py", "scripts/reference_contracts.py", "scripts/replication_scope.py", "scripts/registration_ledger.py"], ROOT),
    ("manus-owner-syntax", ["node", "--check", "scripts/inventory_manus_export_owners.cjs"], ROOT),
    ("manus-lexical-syntax", ["node", "--check", "scripts/inventory_manus_lexical.cjs"], ROOT),
    ("manus-canvas-syntax", ["node", "--check", "scripts/inventory_manus_canvas.cjs"], ROOT),
    ("verification-plan", ["python3", "scripts/test_verify_plan.py"], ROOT),
    ("full-sharded-isolation", ["python3", "scripts/test_full_sharded_isolation.py"], ROOT),
    ("expense-workbench", ["python3", "scripts/test_expense_workbench.py"], ROOT),
    ("manus-visual-contract", ["python3", "scripts/test_manus_visual.py"], ROOT),
    ("build-cache", ["python3", "scripts/test_build_cache.py"], ROOT),
    ("catalog-usage", ["python3", "scripts/verify_catalog_usage.py"], ROOT),
    ("mock-boundaries", ["python3", "scripts/boundary_ledger.py", "--check"], ROOT),
    ("replication-scope", ["python3", "scripts/replication_scope.py", "--check"], ROOT),
    ("replication-ledger", ["python3", "scripts/registration_ledger.py", "--check"], ROOT),
    ("component-demo-index", ["python3", "scripts/component_demo_index.py", "--check"], ROOT),
    ("mobile-tag-shim", ["python3", "scripts/verify_mobile_tag_shim.py"], ROOT),
    ("mobile-sfc", ["node", "scripts/typecheck_mobile.mjs"], ROOT),
    ("mobile-types", ["node", "scripts/typecheck_mobile_types.mjs"], ROOT),
    ("dead-style", ["python3", "scripts/dead_style_audit.py", "--check"], ROOT),
    ("token-parity", ["python3", "scripts/token_parity.py"], ROOT),
    ("reference-types", ["node", "scripts/fetch_reference_types.mjs", "--check"], ROOT),
    ("style-lint", ["node", "scripts/lint_style.mjs"], ROOT),
    ("build-config", ["python3", "scripts/check_build_config.py"], ROOT),
    ("bundle-budget", ["python3", "scripts/check_bundle_budget.py"], ROOT),
    ("typecheck", ["node", "scripts/typecheck.mjs"], ROOT / "apps/desktop"),
]


def run(item):
    name, command, cwd = item
    started = time.monotonic()
    result = subprocess.run(command, cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace")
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
print("PASS fast gates: " + ", ".join(name for name, _, _ in COMMANDS) + " (" + str(round(time.monotonic() - started, 2)) + "s)", flush=True)
