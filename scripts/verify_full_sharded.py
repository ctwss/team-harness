#!/usr/bin/env python3
"""Run the foundation story and independent full suites in bounded parallel shards."""
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import argparse
import json
import os
import subprocess
import time
from verification_manifest import FULL_SUITES, VISUAL_SCOPE_CONTRACTS

ROOT = Path(__file__).resolve().parents[1]
REPORTS = ROOT / "reports" / "full-sharded"
EXPECTED_CHILDREN = ("foundation",) + FULL_SUITES


def run_child(name, command, env, log_path):
    started = time.monotonic()
    with log_path.open("w") as log:
        result = subprocess.run(command, cwd=ROOT, env={**os.environ, **env}, stdout=log, stderr=subprocess.STDOUT)
    return {"name": name, "returncode": result.returncode, "seconds": round(time.monotonic() - started, 2), "log": str(log_path.relative_to(ROOT))}


def read_child(name):
    path = REPORTS / (name + ".json")
    if not path.is_file():
        return None
    try:
        return json.loads(path.read_text())
    except ValueError:
        return None


def main():
    parser = argparse.ArgumentParser(description="Run the full regression as bounded parallel shards")
    parser.add_argument("--jobs", type=int, default=3, help="maximum concurrent browser processes")
    args = parser.parse_args()
    if REPORTS.exists():
        for path in REPORTS.iterdir():
            if path.is_file():
                path.unlink()
    REPORTS.mkdir(parents=True, exist_ok=True)
    (REPORTS.parent / "browser.json").unlink(missing_ok=True)
    steps = [(
        "foundation",
        ["python3", "scripts/verify_demo.py"],
        {"TEAM_VERIFY_PROFILE": "smoke", "TEAM_VERIFY_REPORT": "full-sharded/foundation.json"},
    )]
    for suite in FULL_SUITES:
        command = ["python3", "scripts/verify_targeted.py", "--suite", suite, "--report", "full-sharded/" + suite + ".json"]
        if suite == "visual":
            command.extend(["--visual-scope", "full"])
        steps.append((suite, command, None))
    started = time.monotonic()
    children = []
    with ThreadPoolExecutor(max_workers=max(1, args.jobs)) as pool:
        futures = {
            pool.submit(run_child, name, command, env or {}, REPORTS / (name + ".log")): name
            for name, command, env in steps
        }
        for future in as_completed(futures):
            child = future.result()
            children.append(child)
            state = "PASS" if child["returncode"] == 0 else "FAIL"
            print(state + " shard " + child["name"] + " (" + str(child["seconds"]) + "s)", flush=True)
    by_name = {child["name"]: child for child in children}
    checks = []
    screenshots = []
    errors = []
    requests = 0
    missing = []
    failed = []
    for name in EXPECTED_CHILDREN:
        child = by_name.get(name)
        report = read_child(name)
        if child is None or report is None or report.get("result") != "PASS" or child.get("returncode") != 0 or not report.get("checks"):
            failed.append(name)
            if report is None:
                missing.append(name)
            continue
        if name == "visual" and report.get("visual_scope") != "full":
            failed.append(name)
            continue
        checks.extend(report.get("checks", []))
        screenshots.extend(report.get("screenshots", []))
        errors.extend(report.get("console_errors", []))
        requests += int(report.get("local_request_count", 0))
    visual_matrix = REPORTS.parent / "manus-ui" / "matrix.json"
    visual_baselines = REPORTS.parent / "manus-ui" / "baseline-comparison.json"
    matrix_count = len(json.loads(visual_matrix.read_text())) if visual_matrix.is_file() else 0
    baseline_count = len(json.loads(visual_baselines.read_text())) if visual_baselines.is_file() else 0
    expected_matrix, expected_baselines = VISUAL_SCOPE_CONTRACTS["full"]
    visual_ok = matrix_count == expected_matrix and baseline_count == expected_baselines
    result = "PASS" if not failed and visual_ok and not errors else "FAIL"
    report = {
        "profile": "full",
        "mode": "sharded",
        "result": result,
        "visual_scope": "full",
        "visual_contract": {"matrix": matrix_count, "baselines": baseline_count},
        "checks": checks,
        "screenshots": screenshots,
        "local_request_count": requests,
        "console_errors": errors,
        "children": sorted(children, key=lambda item: item["name"]),
        "missing_children": missing,
        "failed_children": failed,
        "expected_children": list(EXPECTED_CHILDREN),
        "duration_seconds": round(time.monotonic() - started, 2),
    }
    (REPORTS.parent / "browser.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    if result != "PASS":
        print("FAIL full sharded verification; failed=" + ", ".join(failed) + "; visual=" + str((matrix_count, baseline_count)), flush=True)
        raise SystemExit(1)
    print("PASS full sharded verification: " + str(len(checks)) + " checks, " + str(len(screenshots)) + " screenshots, " + str(requests) + " requests, " + str(report["duration_seconds"]) + "s", flush=True)


if __name__ == "__main__":
    main()
