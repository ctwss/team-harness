#!/usr/bin/env python3
"""Choose the cheapest trustworthy verification for the current change set."""
from pathlib import Path
import argparse
import json
import os
import subprocess
import sys
import time
from verification_manifest import git_paths, plan_for

ROOT = Path(__file__).resolve().parents[1]
REPORTS = ROOT / "reports"


def parallel_batches(steps, jobs):
    size = max(1, jobs)
    return [steps[index:index + size] for index in range(0, len(steps), size)]


def run_parallel(steps, jobs):
    print("RUN parallel: " + ", ".join(name for name, _, _ in steps) + " (max " + str(max(1, jobs)) + ")", flush=True)
    started = time.monotonic()
    failed = False
    for batch in parallel_batches(steps, jobs):
        processes = []
        for name, command, env in batch:
            print("RUN " + name + ": " + " ".join(command), flush=True)
            processes.append((name, command, subprocess.Popen(command, cwd=ROOT, env={**os.environ, **(env or {})})))
        for name, command, process in processes:
            code = process.wait()
            if code:
                failed = True
                print("FAIL " + name + ": " + " ".join(command), file=sys.stderr)
        if failed:
            break
    elapsed = round(time.monotonic() - started, 2)
    if failed:
        raise subprocess.CalledProcessError(1, "parallel verification")
    print("PASS parallel targeted (" + str(elapsed) + "s)", flush=True)
    return elapsed


def run_step(name, command, env=None):
    print("RUN " + name + ": " + " ".join(command), flush=True)
    started = time.monotonic()
    subprocess.run(command, cwd=ROOT, env={**os.environ, **(env or {})}, check=True)
    elapsed = round(time.monotonic() - started, 2)
    print("PASS " + name + " (" + str(elapsed) + "s)", flush=True)
    return elapsed


def main():
    parser = argparse.ArgumentParser(description="Run verification selected from changed files")
    parser.add_argument("--base", default="HEAD", help="git base for changed-file detection")
    parser.add_argument("--paths", nargs="*", help="simulate changed paths instead of reading git")
    parser.add_argument("--dry-run", action="store_true", help="print the plan without running it")
    parser.add_argument("--full", action="store_true", help="append the full browser regression")
    parser.add_argument("--jobs", type=int, default=2, help="parallel targeted browser processes")
    parser.add_argument("--full-jobs", type=int, default=3, help="parallel shards for the full regression")
    args = parser.parse_args()
    files = sorted(set(args.paths)) if args.paths is not None else git_paths(args.base)
    plan = plan_for(files)
    if not files:
        plan.update({"fast": "none", "build": False, "smoke": False, "suites": [], "visual_scope": None})
    if args.full:
        plan.update({"fast": "all", "build": True, "smoke": False, "full": True, "suites": [], "visual_scope": None})
    print("Changed files: " + (", ".join(files) if files else "(none)"), flush=True)
    print("Plan: " + json.dumps(plan, ensure_ascii=False, sort_keys=True), flush=True)
    if args.dry_run:
        return
    (REPORTS / "verify-changed.json").unlink(missing_ok=True)
    durations = {}
    targeted_reports = []
    run_full = args.full or bool(plan.get("full"))
    result = "PASS"
    failure = None
    failed_step = None
    try:
        if plan["fast"] == "all":
            failed_step = "fast"
            durations["fast"] = run_step("fast checks", ["make", "check-fast"])
        elif plan["fast"] == "docs":
            failed_step = "docs"
            durations["docs"] = run_step("docs check", ["make", "docs-check"])
        if plan["build"]:
            failed_step = "build"
            durations["build"] = run_step("build", ["make", "build-demo"], {"TEAM_BUILD_SKIP_TYPECHECK": "1"} if plan["fast"] == "all" else None)
        if plan["smoke"]:
            failed_step = "smoke"
            durations["smoke"] = run_step("smoke", ["python3", "scripts/verify_demo.py"], {"TEAM_VERIFY_PROFILE": "smoke"})
        suites = list(plan["suites"])
        if plan["visual_scope"] and "visual" not in suites:
            suites.append("visual")
        if suites and not run_full:
            if args.jobs > 1 and len(suites) > 1:
                steps = []
                for suite in suites:
                    report = "browser-targeted-" + suite + ".json"
                    command = ["python3", "scripts/verify_targeted.py", "--suite", suite, "--report", report]
                    if suite == "visual" and plan["visual_scope"]:
                        command.extend(["--visual-scope", plan["visual_scope"]])
                    steps.append(("targeted:" + suite, command, None))
                    targeted_reports.append(str(REPORTS / report))
                failed_step = "targeted"
                durations["targeted"] = run_parallel(steps, args.jobs)
            else:
                report = "browser-targeted.json"
                command = ["python3", "scripts/verify_targeted.py", "--report", report]
                for suite in suites:
                    command.extend(["--suite", suite])
                if plan["visual_scope"]:
                    command.extend(["--visual-scope", plan["visual_scope"]])
                targeted_reports.append(str(REPORTS / report))
                failed_step = "targeted"
                durations["targeted"] = run_step("targeted browser", command)
        if run_full:
            failed_step = "full"
            durations["full"] = run_step("full browser", ["python3", "scripts/verify_full_sharded.py", "--jobs", str(max(1, args.full_jobs))])
    except Exception as error:
        result = "FAIL"
        failure = str(error)
        raise
    finally:
        report = {"files": files, "plan": plan, "durations": durations, "targeted_reports": targeted_reports, "result": result}
        if failure:
            report["failure"] = failure
            report["failed_step"] = failed_step
        REPORTS.mkdir(exist_ok=True)
        (REPORTS / "verify-changed.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
        if result == "PASS":
            print("PASS changed verification plan completed", flush=True)


if __name__ == "__main__":
    main()
