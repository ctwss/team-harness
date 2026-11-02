#!/usr/bin/env python3
"""Run the foundation story and independent full suites in bounded parallel shards."""
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import argparse
import hashlib
import json
import os
import subprocess
import time
from verification_manifest import FULL_SUITES, DESKTOP_CORE_SUITES, VISUAL_SCOPE_CONTRACTS
from build_demo import CACHE_VERSION, source_digest, output_digest

ROOT = Path(__file__).resolve().parents[1]
REPORTS = ROOT / "reports" / "full-sharded"
EXPECTED_CHILDREN = ("foundation",) + FULL_SUITES


def run_child(name, command, env, log_path):
    started = time.monotonic()
    with log_path.open("w") as log:
        result = subprocess.run(command, cwd=ROOT, env={**os.environ, **env}, stdout=log, stderr=subprocess.STDOUT)
    return {"name": name, "returncode": result.returncode, "seconds": round(time.monotonic() - started, 2), "log": str(log_path.relative_to(ROOT))}


def read_child(name, report_dir=REPORTS, isolated=False):
    path = report_dir / name / 'report.json' if isolated else report_dir / (name + ".json")
    if not path.is_file():
        return None
    try:
        return json.loads(path.read_text())
    except ValueError:
        return None


def desktop_evidence_valid(report, child_root, delivery, stamp):
    """Validate the child scope and the archived images, not just its PASS flag."""
    if report.get('clients') != ['desktop'] or report.get('result_scope') != 'automated_checks_only':
        return False
    provenance=report.get('provenance')
    if not isinstance(provenance,dict) or provenance.get('delivery')!=str(delivery) or provenance.get('build')!=stamp:
        return False
    screenshots=report.get('screenshots')
    evidence=report.get('screenshot_evidence')
    if not isinstance(screenshots,list) or not isinstance(evidence,list) or not screenshots or any(not isinstance(name,str) for name in screenshots) or len(screenshots)!=len(evidence) or len(screenshots)!=len(set(screenshots)):
        return False
    archive=(child_root/'report'/'screenshots').resolve()
    try:
        for name,item in zip(screenshots,evidence):
            if not isinstance(name,str) or not isinstance(item,dict) or item.get('file')!=name:
                return False
            path=(child_root/name).resolve()
            if not path.is_relative_to(archive) or not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest()!=item.get('sha256'):
                return False
    except (OSError,TypeError,ValueError):
        return False
    return True


def main():
    parser = argparse.ArgumentParser(description="Run the full regression as bounded parallel shards")
    parser.add_argument("--jobs", type=int, default=3, help="maximum concurrent browser processes")
    parser.add_argument('--delivery', type=Path, help='isolated, already built dual-client delivery')
    parser.add_argument('--report-root', type=Path, help='new task-owned directory under reports/')
    parser.add_argument('--client', choices=('both','desktop'), default='both', help='desktop runs the currently supported core suites only')
    args = parser.parse_args()
    isolated = args.delivery is not None or args.report_root is not None
    desktop = args.client=='desktop'
    if desktop and not isolated:
        parser.error('desktop core requires --delivery and --report-root')
    if isolated and (args.delivery is None or args.report_root is None):
        parser.error('--delivery and --report-root must be used together')
    if isolated:
        delivery = args.delivery.resolve()
        clients=('desktop',) if desktop else ('desktop','mobile')
        if not (delivery / '.build-stamp.json').is_file() or not all((delivery / name / 'index.html').is_file() for name in clients):
            parser.error('delivery must contain a build stamp and the requested client entrypoints')
        try:
            build_stamp = json.loads((delivery / '.build-stamp.json').read_text())
            if not isinstance(build_stamp, dict):
                raise ValueError('build stamp is not an object')
        except (OSError, ValueError) as error:
            parser.error('invalid delivery build stamp: ' + str(error))
        if desktop and (build_stamp.get('version')!=CACHE_VERSION or build_stamp.get('clients')!=['desktop'] or (delivery/'mobile/index.html').exists()):
            parser.error('desktop core requires a desktop-only build stamp and delivery')
        current_source=source_digest(clients) if desktop else source_digest()
        if build_stamp.get('digest') != current_source or build_stamp.get('outputs') != output_digest(delivery):
            parser.error('delivery does not match current source or build outputs')
        report_dir = args.report_root.resolve()
        reports_base = (ROOT / 'reports').resolve()
        if report_dir == reports_base or not report_dir.is_relative_to(reports_base):
            parser.error('report root must be a new directory under reports/')
        try:
            report_dir.mkdir(parents=True, exist_ok=False)
        except FileExistsError:
            parser.error('report root already exists; choose a new directory')
    else:
        report_dir = REPORTS
        if REPORTS.exists():
            for path in REPORTS.iterdir():
                if path.is_file():
                    path.unlink()
        REPORTS.mkdir(parents=True, exist_ok=True)
        (REPORTS.parent / "browser.json").unlink(missing_ok=True)
    steps = [] if desktop else [(
        "foundation",
        ["python3", "scripts/verify_demo.py"],
        ({"TEAM_VERIFY_PROFILE": "smoke", "TEAM_VERIFY_REPORT": "report.json", "TEAM_VERIFY_REPORT_ROOT": str(report_dir / 'foundation'), "TEAM_VERIFY_DELIVERY": str(delivery)} if isolated else {"TEAM_VERIFY_PROFILE": "smoke", "TEAM_VERIFY_REPORT": "full-sharded/foundation.json"}),
    )]
    for suite in (DESKTOP_CORE_SUITES if desktop else FULL_SUITES):
        command = ["python3", "scripts/verify_targeted.py", "--suite", suite, "--report", 'report.json' if isolated else "full-sharded/" + suite + ".json"]
        if isolated:
            command.extend(['--delivery',str(delivery),'--archive-screenshots'])
        if desktop:
            command.extend(['--client','desktop'])
        if suite == "visual":
            command.extend(["--visual-scope", "full"])
        steps.append((suite, command, {'TEAM_VERIFY_REPORT_ROOT':str(report_dir / suite)} if isolated else None))
    started = time.monotonic()
    children = []
    with ThreadPoolExecutor(max_workers=max(1, args.jobs)) as pool:
        futures = {
            pool.submit(run_child, name, command, env or {}, report_dir / (name + ".log")): name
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
    expected_children=DESKTOP_CORE_SUITES if desktop else EXPECTED_CHILDREN
    for name in expected_children:
        child = by_name.get(name)
        report = read_child(name, report_dir, isolated)
        if child is None or not isinstance(report,dict) or report.get("result") != "PASS" or child.get("returncode") != 0 or not report.get("checks"):
            failed.append(name)
            if not isinstance(report,dict):
                missing.append(name)
            continue
        if name == "visual" and report.get("visual_scope") != "full":
            failed.append(name)
            continue
        if desktop and not desktop_evidence_valid(report,report_dir/name,delivery,build_stamp):
            failed.append(name)
            continue
        checks.extend(report.get("checks", []))
        screenshots.extend([str(Path(name) / shot) for shot in report.get('screenshots', [])] if isolated else report.get("screenshots", []))
        errors.extend(report.get("console_errors", []))
        requests += int(report.get("local_request_count", 0))
    if desktop:
        matrix_count=baseline_count=0
        visual_ok=True  # The core report explicitly marks visual acceptance pending.
    else:
        visual_root = report_dir / 'visual' / 'report' / 'screenshots' if isolated else REPORTS.parent
        visual_matrix = visual_root / "manus-ui" / "matrix.json"
        visual_baselines = visual_root / "manus-ui" / "baseline-comparison.json"
        matrix_count = len(json.loads(visual_matrix.read_text())) if visual_matrix.is_file() else 0
        baseline_count = len(json.loads(visual_baselines.read_text())) if visual_baselines.is_file() else 0
        expected_matrix, expected_baselines = VISUAL_SCOPE_CONTRACTS["full"]
        visual_ok = matrix_count == expected_matrix and baseline_count == expected_baselines
    if isolated:
        try:
            unchanged=build_stamp.get('digest') == (source_digest(('desktop',)) if desktop else source_digest()) and build_stamp.get('outputs') == output_digest(delivery) and json.loads((delivery/'.build-stamp.json').read_text())==build_stamp
        except (OSError,ValueError,subprocess.CalledProcessError,SystemExit):
            unchanged=False
        if not unchanged:failed.append('delivery-changed-during-verification')
    result = "PASS" if not failed and visual_ok and not errors else "FAIL"
    report = {
        "profile": "desktop-core" if desktop else "full",
        "mode": "sharded",
        "result": result,
        "visual_scope": "not_run" if desktop else "full",
        "visual_contract": {"matrix": matrix_count, "baselines": baseline_count},
        "checks": checks,
        "screenshots": screenshots,
        "local_request_count": requests,
        "console_errors": errors,
        "children": sorted(children, key=lambda item: item["name"]),
        "missing_children": missing,
        "failed_children": failed,
        "expected_children": list(expected_children),
        "duration_seconds": round(time.monotonic() - started, 2),
    }
    if isolated:
        report['delivery'] = str(delivery)
        report['build'] = build_stamp
    if desktop:
        report['clients']=['desktop']
        report['result_scope']='automated_desktop_core_only'
        report['visual_review']='pending'
        report['reference_comparison']='not_run'
        report['baseline_comparison']='not_run'
    (report_dir / 'browser.json' if isolated else REPORTS.parent / 'browser.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    if result != "PASS":
        print("FAIL " + ('desktop core' if desktop else 'full') + " sharded verification; failed=" + ", ".join(failed) + "; visual=" + str((matrix_count, baseline_count)), flush=True)
        raise SystemExit(1)
    print("PASS " + ('desktop core' if desktop else 'full') + " sharded verification: " + str(len(checks)) + " checks, " + str(len(screenshots)) + " screenshots, " + str(requests) + " requests, " + str(report["duration_seconds"]) + "s", flush=True)


if __name__ == "__main__":
    main()
