#!/usr/bin/env python3
"""Run selected browser suites on the current static delivery.

This is the middle tier between model tests and the full regression. It keeps one
isolated browser session, resets product state before each selected suite and
writes a compact report with per-suite durations.
"""
from functools import partial
from http.server import ThreadingHTTPServer
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import shutil
import sys
import threading
import time
from serve_demo import Handler
from verify_helpers import role_clicker, reset_both, is_local_resource, replace_chat_editor
from verification_manifest import SUITE_NAMES

ROOT = Path(__file__).resolve().parents[1]
REPORTS = ROOT / "reports"
REPORTS.mkdir(exist_ok=True)
for directory in ("manus-ui", "chat-ui", "conversation-polish", "reading-refinement", "long-detail-fix", "complete-project"):
    (REPORTS / directory).mkdir(parents=True, exist_ok=True)


class QuietHandler(Handler):
    def log_message(self, *_):
        pass

    def handle_error(self, request, client_address):
        if isinstance(sys.exc_info()[1], ConnectionError):
            return
        super().handle_error(request, client_address)


server = None
BASE = ""
SESSION = "team-harness-targeted-" + str(os.getpid())
session = SESSION
sessions = {SESSION}
report = {"profile": "targeted", "suites": [], "checks": [], "screenshots": [], "result": "RUNNING"}
archive_root = None
ISOLATED_SUITES = {"content-recovery"}


def invoke(target_session, *args):
    if args[0] == 'fill' and '[data-primary-editor=true]' in args[1]:
        return replace_chat_editor(lambda *parts: invoke(target_session, *parts), args[1], args[2])
    result = subprocess.run(
        ["agent-browser", "--session", target_session, *args, "--json"],
        capture_output=True,
        text=True,
        timeout=45,
    )
    try:
        value = json.loads(result.stdout)
    except ValueError:
        raise AssertionError("Browser command produced invalid output: " + " ".join(args[:2]) + ": " + result.stderr[-500:])
    if result.returncode or not value.get("success"):
        raise AssertionError("Browser command failed: " + " ".join(args[:3]) + ": " + str(value.get("error")))
    return value.get("data", {})


def command(*args):
    return invoke(session, *args)


def evaluate(code):
    return command("eval", code).get("result")


def wait(expression):
    command("wait", "--fn", expression)


def screenshot(name):
    wait("document.fonts.status === 'loaded' && !document.querySelector('[data-markdown-loading]')")
    wait("!document.querySelector('.ms-popover-enter-active,.ms-popover-leave-active')")
    wait("document.getAnimations().every(animation=>animation.effect?.getTiming().iterations===Infinity || animation.playState==='finished' || (animation.playState==='paused' && animation.effect?.target?.closest('[data-home-art][data-motion=settled],.home-art[data-motion=settled],[data-motion=suspended]')))")
    path = REPORTS / name
    path.parent.mkdir(parents=True, exist_ok=True)
    command("screenshot", str(path))
    report["screenshots"].append(name)
    evidence_path = path
    if archive_root is not None:
        evidence_path = archive_root / name
        evidence_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(path, evidence_path)
    report.setdefault("screenshot_evidence", []).append({
        "file": str(evidence_path.relative_to(REPORTS)),
        "sha256": hashlib.sha256(evidence_path.read_bytes()).hexdigest(),
        "context": evaluate("({url:location.hash,width:innerWidth,height:innerHeight,dpr:devicePixelRatio,theme:document.documentElement.dataset.theme||(document.querySelector('.screen')?.classList.contains('dark')?'dark':'light'),reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches})"),
    })


def desktop(page="overview"):
    command("open", BASE + "/desktop/#/" + page)
    wait("window.__TEAM_APP__?.ready === true")


def mobile(page="index", query=""):
    command("open", BASE + "/mobile/#/pages/" + page + "/index" + query)
    command("reload")
    wait("!!document.querySelector('.screen .topbar') && document.querySelector('.screen').classList.contains('dark') === (JSON.parse(localStorage.getItem('team-harness.demo.v1') || '{}').theme === 'dark')")


def no_overflow():
    wait("Array.from(document.images).every(img=>img.complete&&img.naturalWidth>0)")
    assert evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), "horizontal overflow"
    assert evaluate("Array.from(document.images).every(img=>img.complete&&img.naturalWidth>0)"), "broken image"


def check(name):
    report["checks"].append(name)
    print("PASS " + name, flush=True)


def clean_network():
    requests = command("network", "requests").get("requests", [])
    for request in requests:
        assert is_local_resource(request["url"], BASE), "external request: " + request["url"]
        assert request.get("status", 0) < 400, "resource failure: " + request["url"]
    assert not command("errors").get("errors"), "uncaught browser errors"
    messages = command("console").get("messages", [])
    errors = [message for message in messages if message.get("type") == "error"]
    report["console_errors"] = errors
    assert not errors, "console errors: " + "; ".join(dict.fromkeys(message.get("text", "")[:300] for message in errors))[:1200]
    return len(requests)


def load_suite(name, visual_scope="full"):
    if name == "ui-states":
        from verify_ui_states import verify_ui_states
        return lambda: verify_ui_states(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "message-content":
        from verify_message_content import verify_message_content
        return lambda: verify_message_content(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "history":
        from verify_history import verify_history
        return lambda: verify_history(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "flow-polish":
        from verify_flow_polish import verify_flow_polish
        return lambda: verify_flow_polish(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "assistant-ui":
        from verify_assistant_ui import verify_assistant_ui
        return lambda: verify_assistant_ui(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "workspace-interactions":
        from verify_workspace_interactions import verify_workspace_interactions
        return lambda: verify_workspace_interactions(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "work-trace":
        from verify_work_trace import verify_work_trace
        return lambda: verify_work_trace(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "conversation-tools":
        from verify_conversation_tools import verify_conversation_tools
        return lambda: verify_conversation_tools(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "chat":
        from verify_chat import verify_chat
        return lambda: verify_chat(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "polish":
        from verify_polish import verify_polish
        return lambda: verify_polish(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "connectors":
        from verify_connectors import verify_connectors
        return lambda: verify_connectors(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "settings":
        from verify_settings import verify_settings
        return lambda: verify_settings(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "collaboration":
        from verify_collaboration import verify_collaboration
        return lambda: verify_collaboration(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "workspace-navigation":
        from verify_workspace_navigation import verify_workspace_navigation
        return lambda: verify_workspace_navigation(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "ui-detail":
        from verify_ui_detail import verify_ui_detail
        return lambda: verify_ui_detail(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "motion":
        from verify_motion import verify_motion
        return lambda: verify_motion(command, evaluate, wait, desktop, mobile, check)
    if name == "navigation":
        from verify_navigation import verify_navigation
        return lambda: verify_navigation(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "development":
        from verify_development import verify_development
        return lambda: verify_development(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "context":
        from verify_context import verify_context, verify_artifact_details
        return lambda: (verify_context(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check), verify_artifact_details(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check))
    if name == "content":
        from verify_content import verify_content
        return lambda: verify_content(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "long-details":
        from verify_long_details import verify_long_details
        return lambda: verify_long_details(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "reading":
        from verify_reading import verify_reading
        return lambda: verify_reading(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "refinement":
        from verify_refinement import verify_refinement
        return lambda: verify_refinement(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "showcase":
        from verify_showcase import verify_showcase
        return lambda: verify_showcase(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "complete-project":
        from verify_complete_project import verify_complete_project
        return lambda: verify_complete_project(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "visual":
        from verify_visual import verify_visual
        return lambda: verify_visual(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check, scope=visual_scope)
    if name == "content-recovery":
        from verify_content_recovery import verify_content_recovery
        return lambda: verify_content_recovery(command, evaluate, wait, desktop, mobile, screenshot, check)
    raise SystemExit("Unknown suite: " + name)


def main():
    global server, BASE, session, archive_root
    parser = argparse.ArgumentParser(description="Run selected Team Harness browser suites")
    parser.add_argument("--suite", action="append", default=[], help="suite name; can be repeated")
    parser.add_argument("--visual-scope", choices=["full", "conversation"], help="visual matrix scope")
    parser.add_argument("--report", default="browser-targeted.json", help="report path relative to reports/")
    parser.add_argument("--archive-screenshots", action="store_true", help="preserve screenshots beside this report, with hashes and capture context")
    parser.add_argument("--list", action="store_true", help="list available suites")
    args = parser.parse_args()
    suites = list(dict.fromkeys(args.suite))
    if args.list:
        print(" ".join(SUITE_NAMES))
        return
    if args.visual_scope and "visual" not in suites:
        suites.append("visual")
    unknown=[name for name in suites if name not in SUITE_NAMES]
    if unknown:
        raise SystemExit("Unknown suite(s): " + ", ".join(unknown))
    if not suites:
        raise SystemExit("At least one --suite is required")
    report_path = (REPORTS / args.report).resolve()
    if not report_path.is_relative_to(REPORTS) or report_path.suffix != '.json':
        raise SystemExit("Report must be a .json path within reports/")
    if args.archive_screenshots:
        archive_root = report_path.with_suffix('') / 'screenshots'
        if report_path.exists() or archive_root.exists():
            raise SystemExit("Archived evidence already exists; use a new --report path")
        # Reserve the archive before launching so concurrent runs cannot share it.
        archive_root.mkdir(parents=True, exist_ok=False)
    stamp = ROOT / 'dist/.build-stamp.json'
    digest = hashlib.sha256()
    for path in sorted((ROOT / 'scripts').glob('*.py')):
        digest.update(path.name.encode())
        digest.update(path.read_bytes())
    report['provenance'] = {
        'revision': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip(),
        'working_tree_dirty': bool(subprocess.check_output(['git', 'status', '--porcelain'], cwd=ROOT)),
        'build': json.loads(stamp.read_text()) if stamp.exists() else None,
        'verification_sha256': digest.hexdigest(),
        'reference_manifest_sha256': hashlib.sha256((ROOT / 'packages/demo/visual/reference.json').read_bytes()).hexdigest(),
        'command': [sys.executable, *sys.argv],
    }
    report['result_scope'] = 'automated_checks_only'
    report['visual_review'] = 'pending'
    report['reference_comparison'] = 'not_run'
    report['baseline_comparison'] = 'not_run'
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT / "dist")))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    BASE = "http://127.0.0.1:" + str(server.server_port)
    visual_scope = args.visual_scope or "full"
    (REPORTS / args.report).unlink(missing_ok=True)
    report["suites_requested"] = suites
    if "visual" in suites:
        report["visual_scope"] = visual_scope
    click = role_clicker(command)
    started = time.monotonic()
    failed_suite = None
    try:
        desktop()
        mobile()
        for name in suites:
            failed_suite = name
            before = time.monotonic()
            isolated = name in ISOLATED_SUITES
            if isolated:
                session = SESSION + "-" + name
                sessions.add(session)
                report.setdefault("isolated_suites", []).append(name)
            else:
                reset_both(desktop, mobile, click, wait)
            if name == 'visual':
                report['baseline_comparison'] = 'incomplete'
            load_suite(name, visual_scope)()
            if name == 'visual':
                report['baseline_comparison'] = 'passed'
            elapsed = round(time.monotonic() - before, 2)
            report["suites"].append({"name": name, "seconds": elapsed})
            failed_suite = None
            if isolated:
                invoke(session, "close")
                sessions.discard(session)
                session = SESSION
            print("PASS suite " + name + " (" + str(elapsed) + "s)", flush=True)
        report["local_request_count"] = clean_network()
        check("targeted suites completed with no external requests, resource failures or console errors")
        report["result"] = "PASS"
    except Exception as error:
        report["failure"] = str(error)
        report["failed_suite"] = failed_suite
        try:
            report["failure_context"] = evaluate("({url:location.href,notice:document.querySelector('.toast')?.textContent,task:JSON.parse(localStorage.getItem('team-harness.demo.v1')||'{}').tasks?.[0]})")
            screenshot("failure-" + Path(args.report).stem + ".png")
        except Exception:
            pass
        raise
    finally:
        for target_session in list(sessions):
            try:
                invoke(target_session, "close")
            except Exception:
                pass
        if server is not None:
            server.shutdown()
            server.server_close()
        report["seconds"] = round(time.monotonic() - started, 2)
        if report["result"] != "PASS":
            report["result"] = "FAIL"
        path = REPORTS / args.report
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
        print(("PASS" if report["result"] == "PASS" else "FAIL") + " browser verification report: " + str(path.relative_to(ROOT)), flush=True)


if __name__ == "__main__":
    main()
