#!/usr/bin/env python3
"""Choose the cheapest trustworthy verification for the current change set."""
from pathlib import Path
import argparse
import json
import os
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[1]
REPORTS = ROOT / "reports"
DOC_PREFIXES = ("docs/", "README.md", "AGENTS.md", "apps/desktop/README.md", "apps/mobile/README.md", "packages/demo/README.md")
BUILD_FILES = {"Makefile", "scripts/build_demo.py", "scripts/build_visual_assets.mjs", "scripts/collect_licenses.py", "apps/desktop/scripts/build.mjs", "apps/mobile/build.sh", "THIRD_PARTY_NOTICES.txt", "package.json", "package-lock.json"}
CONVERSATION_PREFIXES = (
    "apps/desktop/src/features/conversation/",
    "apps/mobile/components/conversation/",
    "packages/demo/conversation/",
    "packages/demo/browser/composers.ts",
    "packages/demo/composer.ts",
    "packages/demo/i18n.ts",
    "packages/demo/mock/replies.ts",
    "apps/mobile/components/Workspace.uvue",
)
READER_PREFIXES = (
    "apps/desktop/src/features/artifacts/",
    "apps/mobile/components/artifacts/",
)
VISUAL_PREFIXES = ("packages/demo/visual/",)
VISUAL_FILES = {"packages/demo/icons.ts", "packages/demo/typing.ts"}
FILE_SUITES = {
    "packages/demo/artifacts/family-game.ts": {"complete-project", "development"},
    "packages/demo/artifacts/content.ts": {"content", "refinement", "reading"},
    "packages/demo/artifacts/presentation.ts": {"context", "reading"},
    "packages/demo/artifacts/queries.ts": {"context", "reading"},
    "packages/demo/attachments.ts": {"chat", "content"},
    "packages/demo/markdown.ts": {"content"},
    "packages/demo/conversation/context.ts": {"context", "chat"},
    "packages/demo/conversation/data-view.ts": {"content", "reading"},
    "packages/demo/conversation/queries.ts": {"chat", "polish"},
    "packages/demo/browser/files.ts": {"chat"},
    "packages/demo/browser/image-files.ts": {"content"},
    "packages/demo/browser/showcase-drafts.ts": {"showcase", "navigation"},
    "packages/demo/development.ts": {"development"},
    "packages/demo/connectors.ts": {"connectors"},
    "packages/demo/collaboration.ts": {"collaboration", "chat"},
    "packages/demo/workspace-navigation.ts": {"workspace-navigation", "ui-detail"},
    "packages/demo/experience.ts": {"workspace-navigation", "ui-detail"},
    "packages/demo/turn-navigation.ts": {"navigation"},
    "packages/demo/showcase.ts": {"showcase"},
    "packages/demo/showcase-catalog.ts": {"showcase"},
    "packages/demo/showcase-visibility.ts": {"showcase"},
    "packages/demo/showcase-types.ts": {"showcase"},
    "packages/demo/showcase-legacy.ts": {"showcase"},
    "apps/mobile/components/web/ChatEditor.vue": {"chat", "polish", "ui-detail"},
    "apps/mobile/components/web/ChatFileInput.vue": {"chat", "polish"},
    "apps/mobile/components/web/TextInput.vue": {"ui-detail"},
    "apps/mobile/components/web/SheetTransition.vue": {"motion", "ui-detail"},
    "apps/mobile/components/web/AttachmentReader.vue": {"content", "reading"},
}
MODEL_FILES = {"packages/demo/model.ts", "packages/demo/seed.ts"}
MODEL_SUITES = {"chat", "polish", "collaboration", "context", "content", "reading", "development", "navigation", "workspace-navigation", "showcase", "complete-project", "connectors", "refinement", "long-details"}
SUITE_BY_FILE = {
    "verify_chat.py": "chat",
    "verify_polish.py": "polish",
    "verify_connectors.py": "connectors",
    "verify_collaboration.py": "collaboration",
    "verify_workspace_navigation.py": "workspace-navigation",
    "verify_ui_detail.py": "ui-detail",
    "verify_motion.py": "motion",
    "verify_navigation.py": "navigation",
    "verify_development.py": "development",
    "verify_context.py": "context",
    "verify_content.py": "content",
    "verify_long_details.py": "long-details",
    "verify_reading.py": "reading",
    "verify_refinement.py": "refinement",
    "verify_showcase.py": "showcase",
    "verify_complete_project.py": "complete-project",
    "verify_content_recovery.py": "content-recovery",
}


def git_paths(base):
    commands = [
        ["git", "diff", "--name-only", base],
        ["git", "ls-files", "--others", "--exclude-standard"],
    ]
    files = set()
    for command in commands:
        result = subprocess.run(command, cwd=ROOT, capture_output=True, text=True, check=True)
        files.update(line.strip() for line in result.stdout.splitlines() if line.strip())
    return sorted(files)


def plan_for(files):
    suites = set()
    visual_scope = None
    smoke = False
    needs_build = False
    unknown = []
    code_changed = False
    for path in files:
        name = Path(path).name
        if path.startswith(DOC_PREFIXES) or path.endswith(".md"):
            continue
        code_changed = True
        if path.startswith("tests/visual/"):
            visual_scope = "full"
            needs_build = True
            continue
        if path.startswith("tests/fixtures/"):
            suites.update({"chat", "content"})
            needs_build = True
            continue
        if path in BUILD_FILES:
            needs_build = True
            continue
        if path.startswith("scripts/verify_") and path.endswith(".py"):
            suite = SUITE_BY_FILE.get(name)
            if suite:
                suites.add(suite)
            elif name in {"verify_visual.py", "verify_visual_baselines.py", "verify_manus_reference.py"}:
                visual_scope = "full"
            elif name in {"verify_targeted.py", "verify_helpers.py"}:
                suites.add("motion")
            elif name == "verify_demo.py":
                smoke = True
                suites.add("content-recovery")
                visual_scope = "full"
            elif name == "verify_changed.py":
                continue
            else:
                smoke = True
            needs_build = True
            continue
        if path.startswith("scripts/test_"):
            continue
        if path.endswith(".css") or path.startswith(VISUAL_PREFIXES) or path in VISUAL_FILES:
            visual_scope = "full"
            needs_build = True
            continue
        if path in FILE_SUITES:
            suites.update(FILE_SUITES[path])
            if name.startswith("showcase"):
                visual_scope = "full"
            needs_build = True
            continue
        if path.startswith("packages/demo/showcases/"):
            suites.update({"showcase", "complete-project"})
            visual_scope = "full"
            needs_build = True
            continue
        if path.startswith("apps/mobile/components/web/"):
            suites.update({"content", "reading"})
            needs_build = True
            continue
        if path == "packages/demo/i18n.ts":
            suites.update({"chat", "polish"})
            visual_scope = "full"
            needs_build = True
            continue
        if path.startswith("packages/demo/browser/"):
            suites.update({"chat", "context", "content", "reading"})
            needs_build = True
            continue
        if path in MODEL_FILES:
            smoke = True
            suites.update(MODEL_SUITES)
            visual_scope = "full"
            needs_build = True
            continue
        if path.startswith(CONVERSATION_PREFIXES):
            suites.update({"chat", "polish"})
            visual_scope = visual_scope or "conversation"
            needs_build = True
            continue
        if path.startswith(READER_PREFIXES):
            suites.update({"context", "reading"})
            needs_build = True
            continue
        if path.startswith(("apps/desktop/src/", "apps/mobile/", "packages/demo/")):
            smoke = True
            needs_build = True
            continue
        if path.startswith("scripts/"):
            continue
        unknown.append(path)
    if unknown:
        smoke = True
        needs_build = True
    return {
        "fast": "all" if code_changed else "docs",
        "build": needs_build or smoke or bool(suites) or visual_scope is not None,
        "smoke": smoke,
        "suites": sorted(suites),
        "visual_scope": visual_scope,
        "unknown": unknown,
    }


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
    args = parser.parse_args()
    files = sorted(set(args.paths)) if args.paths is not None else git_paths(args.base)
    plan = plan_for(files)
    if not files:
        plan.update({"fast": "none", "build": False, "smoke": False, "suites": [], "visual_scope": None})
    if args.full:
        plan.update({"fast": "all", "build": True, "smoke": False, "suites": [], "visual_scope": None})
    print("Changed files: " + (", ".join(files) if files else "(none)"), flush=True)
    print("Plan: " + json.dumps(plan, ensure_ascii=False, sort_keys=True), flush=True)
    if args.dry_run:
        return
    durations = {}
    targeted_reports = []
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
        if suites and not args.full:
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
        if args.full:
            failed_step = "full"
            durations["full"] = run_step("full browser", ["python3", "scripts/verify_demo.py"])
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
