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
import sys
import threading
import time
from serve_demo import Handler
from verify_helpers import role_clicker, reset_both, reset_desktop, is_local_resource, replace_chat_editor, report_root
from verification_manifest import SUITE_NAMES, DESKTOP_TARGETED_SUITES
from build_demo import CACHE_VERSION, output_digest, source_digest
from verify_visual_baselines import VisualBaselineMismatch

ROOT = Path(__file__).resolve().parents[1]
REPORTS = report_root()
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
DELIVERY = None
CLIENTS = ('desktop', 'mobile')
SESSION = "team-harness-targeted-" + str(os.getpid())
session = SESSION
sessions = {SESSION}
report = {"profile": "targeted", "suites": [], "checks": [], "screenshots": [], "result": "RUNNING"}
archive_root = None
ISOLATED_SUITES = {"content-recovery", "expense-checkpoint", "expense-workbench"}


def verified_delivery(delivery):
    """Require a current, complete delivery before and after desktop checks."""
    try:
        stamp=json.loads((delivery / '.build-stamp.json').read_text())
        if not isinstance(stamp,dict):
            raise ValueError('build stamp is not an object')
        clients=tuple(stamp.get('clients',('desktop','mobile')))
        if clients not in (('desktop',),('desktop','mobile')):
            raise ValueError('invalid client scope')
        actual=tuple(name for name in ('desktop','mobile') if (delivery / name / 'index.html').is_file())
        if actual!=clients or stamp.get('version')!=CACHE_VERSION or stamp.get('digest')!=source_digest(clients) or stamp.get('outputs')!=output_digest(delivery):
            raise ValueError('source, client scope or build outputs differ')
        return stamp
    except (OSError,ValueError,TypeError) as error:
        raise ValueError('Desktop delivery is not current or has been modified: '+str(error)) from error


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
    root = archive_root if archive_root is not None else REPORTS
    path = (root / name).resolve()
    if not path.is_relative_to(root.resolve()):
        raise ValueError('screenshot path must remain inside its report directory')
    if archive_root is not None and path.exists():
        raise FileExistsError('archived screenshot already exists: ' + name)
    wait("document.fonts.status === 'loaded' && !document.querySelector('[data-markdown-loading]')")
    wait("!document.querySelector('.ms-popover-enter-active,.ms-popover-leave-active')")
    wait("document.getAnimations().every(animation=>animation.effect?.getTiming().iterations===Infinity || animation.playState==='finished' || (animation.playState==='paused' && animation.effect?.target?.closest('[data-home-art][data-motion=settled],.home-art[data-motion=settled],[data-motion=suspended]')))")
    path.parent.mkdir(parents=True, exist_ok=True)
    command("screenshot", str(path))
    report["screenshots"].append(str(path.relative_to(REPORTS)))
    report.setdefault("screenshot_evidence", []).append({
        "file": str(path.relative_to(REPORTS)),
        "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
        "context": evaluate("({url:location.hash,width:innerWidth,height:innerHeight,dpr:devicePixelRatio,theme:document.documentElement.dataset.theme||(document.querySelector('.screen')?.classList.contains('dark')?'dark':'light'),reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,locale:navigator.language,userAgent:navigator.userAgent,declaredRootFont:getComputedStyle(document.body).fontFamily})"),
    })
    return path


def verify_screenshot_evidence():
    """Ensure an archived report still refers to distinct, unchanged files."""
    evidence=report.get('screenshot_evidence',[])
    paths=[item['file'] for item in evidence]
    if paths!=report.get('screenshots',[]) or len(paths)!=len(set(paths)):
        raise ValueError('archived screenshot entries are missing or duplicated')
    for item in evidence:
        path=(REPORTS/item['file']).resolve()
        if not path.is_relative_to(archive_root.resolve()) or not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest()!=item['sha256']:
            raise ValueError('archived screenshot is missing, changed or outside its archive: '+item['file'])


def desktop(page="overview"):
    command("open", BASE + "/desktop/#/" + page)
    wait("window.__TEAM_APP__?.ready === true")


def mobile(page="index", query=""):
    if 'mobile' not in CLIENTS:
        raise RuntimeError('Desktop-only verification cannot open a mobile client')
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
    unexpected = [request["url"].split("?", 1)[0].split("#", 1)[0] for request in requests if not is_local_resource(request["url"], BASE, allow_pdf_viewer="pdf-preview" in report.get("suites_requested", []))]
    assert not unexpected, "external requests: " + ", ".join(dict.fromkeys(unexpected))[:1200]
    for request in requests:
        assert request.get("status", 0) < 400, "resource failure: " + request["url"]
    assert not command("errors").get("errors"), "uncaught browser errors"
    messages = command("console").get("messages", [])
    errors = [message for message in messages if message.get("type") == "error"]
    report["console_errors"] = errors
    assert not errors, "console errors: " + "; ".join(dict.fromkeys(message.get("text", "")[:300] for message in errors))[:1200]
    return len(requests)


def load_suite(name, visual_scope="full", clients=('desktop','mobile')):
    if name == "expense-workbench":
        from verify_expense_workbench import verify_expense_workbench
        return lambda: verify_expense_workbench(command, evaluate, wait, screenshot, check, DELIVERY, clients)
    if name == "ui-states":
        from verify_ui_states import verify_ui_states
        return lambda: verify_ui_states(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "message-content":
        from verify_message_content import verify_message_content
        return lambda: verify_message_content(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "response-feedback":
        from verify_response_feedback import verify_response_feedback
        return lambda: verify_response_feedback(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "office-preview":
        from verify_office_preview import verify_office_preview
        return lambda: verify_office_preview(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "archive-preview":
        from verify_archive_preview import verify_archive_preview
        return lambda: verify_archive_preview(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "pdf-preview":
        from verify_pdf_preview import verify_pdf_preview
        return lambda: verify_pdf_preview(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "answer-errors":
        from verify_answer_errors import verify_answer_errors
        return lambda: verify_answer_errors(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "project-integration":
        from verify_project_integration import verify_project_integration
        return lambda: verify_project_integration(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "mobile-project":
        from verify_mobile_project import verify_mobile_project
        return lambda: verify_mobile_project(command, evaluate, wait, desktop, mobile, no_overflow, check, clients, screenshot)
    if name == "project-qr":
        from verify_project_qr import verify_project_qr
        return lambda: verify_project_qr(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "response-survey":
        from verify_response_survey import verify_response_survey
        return lambda: verify_response_survey(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "terminal-confirmation":
        from verify_terminal_confirmation import verify_terminal_confirmation
        return lambda: verify_terminal_confirmation(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "message-attachments":
        from verify_message_attachments import verify_message_attachments
        return lambda: verify_message_attachments(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "history":
        from verify_history import verify_history
        return lambda: verify_history(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check, clients)
    if name == "flow-polish":
        from verify_flow_polish import verify_flow_polish
        return lambda: verify_flow_polish(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "assistant-ui":
        from verify_assistant_ui import verify_assistant_ui
        return lambda: verify_assistant_ui(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "workspace-interactions":
        from verify_workspace_interactions import verify_workspace_interactions
        return lambda: verify_workspace_interactions(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check, clients)
    if name == "file-batch":
        from verify_file_batch import verify_file_batch
        return lambda: verify_file_batch(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "inline-audio":
        from verify_inline_audio import verify_inline_audio
        return lambda: verify_inline_audio(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "voice-message":
        from verify_voice_message import verify_voice_message
        return lambda: verify_voice_message(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "answer-link":
        from verify_answer_link import verify_answer_link
        return lambda: verify_answer_link(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "answer-skill":
        from verify_answer_skill import verify_answer_skill
        return lambda: verify_answer_skill(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "time-tooltip":
        from verify_time_tooltip import verify_time_tooltip
        return lambda: verify_time_tooltip(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "image-preview":
        from verify_image_preview import verify_image_preview
        return lambda: verify_image_preview(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "voice-input":
        from verify_voice_input import verify_voice_input
        return lambda: verify_voice_input(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "gpt-image-loading":
        from verify_gpt_image_loading import verify_gpt_image_loading
        return lambda: verify_gpt_image_loading(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "video-reference":
        from verify_video_reference import verify_video_reference
        return lambda: verify_video_reference(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "fork-workspace":
        from verify_fork_workspace import verify_fork_workspace
        return lambda: verify_fork_workspace(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "fork-website":
        from verify_fork_workspace import verify_fork_website
        return lambda: verify_fork_website(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "answer-link-preview":
        from verify_answer_link_preview import verify_answer_link_preview
        return lambda: verify_answer_link_preview(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "project-instructions":
        from verify_project_instructions import verify_project_instructions
        return lambda: verify_project_instructions(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "inline-quote":
        from verify_inline_quote import verify_inline_quote
        return lambda: verify_inline_quote(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "user-plan-attachment":
        from verify_user_plan_attachment import verify_user_plan_attachment
        return lambda: verify_user_plan_attachment(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "image-annotation":
        from verify_image_annotation import verify_image_annotation
        return lambda: verify_image_annotation(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "inline-session":
        from verify_inline_session import verify_inline_session
        return lambda: verify_inline_session(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "video-editor":
        from verify_video_editor import verify_video_editor
        return lambda: verify_video_editor(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "video-settings":
        from verify_video_settings import verify_video_settings
        return lambda: verify_video_settings(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "message-inline":
        from verify_message_inline import verify_message_inline
        return lambda: verify_message_inline(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "execution-target":
        from verify_execution_target import verify_execution_target
        return lambda: verify_execution_target(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "game-template":
        from verify_game_template import verify_game_template
        return lambda: verify_game_template(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "message-references":
        from verify_context import verify_message_references
        return lambda: verify_message_references(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "search-sources":
        from verify_search_sources import verify_search_sources
        return lambda: verify_search_sources(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "inline-html":
        from verify_inline_html import verify_inline_html
        return lambda: verify_inline_html(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "document-cover":
        from verify_document_cover import verify_document_cover
        return lambda: verify_document_cover(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "task-files-dialog":
        from verify_task_files_dialog import verify_task_files_dialog
        return lambda: verify_task_files_dialog(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "expense-components":
        from verify_workspace_interactions import verify_expense_components
        return lambda: verify_expense_components(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check, clients)
    if name == "expense-checkpoint":
        from verify_expense_checkpoint import verify_expense_checkpoint
        return lambda: verify_expense_checkpoint(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check, clean_network, clients)
    if name == "expense-preview":
        from verify_workspace_interactions import verify_expense_preview
        return lambda: verify_expense_preview(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check, clients)
    if name == "work-trace":
        from verify_work_trace import verify_work_trace
        return lambda: verify_work_trace(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check, clients)
    if name == "job-groups":
        from verify_work_trace import verify_job_groups
        return lambda: [verify_job_groups(command, evaluate, wait, desktop, mobile, no_overflow, check, client) for client in ('desktop','mobile')]
    if name == "wide-research":
        from verify_wide_research import verify_wide_research
        return lambda: [verify_wide_research(command, evaluate, wait, desktop, mobile, no_overflow, check, client, width, height) for client, width, height in (('desktop',1440,900),('mobile',390,844),('mobile',320,700))]
    if name == "agent-email":
        from verify_agent_email import verify_agent_email
        return lambda: [verify_agent_email(command, evaluate, wait, desktop, mobile, no_overflow, check, client) for client in ('desktop','mobile')]
    if name == "tool-presentation":
        from verify_tool_presentation import verify_tool_presentation
        return lambda: [verify_tool_presentation(command, evaluate, wait, desktop, mobile, no_overflow, check, client) for client in ('desktop','mobile')]
    if name == "skill-tool":
        from verify_work_trace import verify_skill_tool
        return lambda: [verify_skill_tool(command, evaluate, wait, desktop, mobile, no_overflow, check, client) for client in ('desktop','mobile')]
    if name == "connector-inspection":
        from verify_work_trace import verify_connector_inspection
        return lambda: [verify_connector_inspection(command, evaluate, wait, desktop, mobile, no_overflow, check, client) for client in ('desktop','mobile')]
    if name == "approval":
        from verify_approval import verify_approval
        return lambda: verify_approval(command, evaluate, wait, desktop, mobile, no_overflow, check, clients)
    if name == "resource-access":
        from verify_work_trace import verify_resource_access
        return lambda: [verify_resource_access(command, evaluate, wait, desktop, mobile, no_overflow, check, client) for client in ('desktop','mobile')]
    if name == "trace-status":
        from verify_work_trace import verify_trace_status
        return lambda: [verify_trace_status(command, evaluate, wait, desktop, mobile, no_overflow, check, client) for client in ('desktop','mobile')]
    if name == "media-generation":
        from verify_media_generation import verify_media_generation
        return lambda: verify_media_generation(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "media-canvas-tablet":
        from verify_media_generation import verify_media_canvas_tablet
        return lambda: verify_media_canvas_tablet(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "media-canvas-states":
        from verify_media_generation import verify_media_canvas_states
        return lambda: verify_media_canvas_states(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "media-canvas-generator":
        from verify_media_generation import verify_media_canvas_generator
        return lambda: verify_media_canvas_generator(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "media-canvas-snapping":
        from verify_media_generation import verify_media_canvas_snapping
        return lambda: verify_media_canvas_snapping(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "media-canvas-text":
        from verify_media_generation import verify_media_canvas_text
        return lambda: verify_media_canvas_text(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "media-canvas-video":
        from verify_media_generation import verify_media_canvas_video
        return lambda: verify_media_canvas_video(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "media-canvas-video-generator":
        from verify_media_generation import verify_media_canvas_video_generator
        return lambda: verify_media_canvas_video_generator(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "media-canvas-marks":
        from verify_media_generation import verify_media_canvas_marks
        return lambda: verify_media_canvas_marks(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "new-task-suggestion":
        from verify_new_task_suggestion import verify_new_task_suggestion
        return lambda: verify_new_task_suggestion(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "queue-card":
        from verify_queue_card import verify_queue_card
        return lambda: verify_queue_card(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "integration-read":
        from verify_integration_read import verify_integration_read
        return lambda: verify_integration_read(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "secret-request":
        from verify_secret_request import verify_secret_request
        return lambda: verify_secret_request(command, evaluate, wait, desktop, mobile, no_overflow, check, clients)
    if name == "email-drafts":
        from verify_email_drafts import verify_email_drafts
        return lambda: verify_email_drafts(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "calendar-cards":
        from verify_calendar_cards import verify_calendar_cards
        return lambda: verify_calendar_cards(command, evaluate, wait, desktop, mobile, no_overflow, check, clients)
    if name == "memory-update":
        from verify_memory_update import verify_memory_update
        return lambda: verify_memory_update(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "data-control":
        from verify_data_control import verify_data_control
        return lambda: verify_data_control(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "touchpoint":
        from verify_touchpoint import verify_touchpoint
        return lambda: verify_touchpoint(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "slides":
        from verify_slides import verify_slides
        return lambda: verify_slides(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "thought":
        from verify_thought import verify_thought
        return lambda: verify_thought(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "fork-event":
        from verify_fork_event import verify_fork_event
        return lambda: verify_fork_event(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "markdown-write":
        from verify_markdown_write import verify_markdown_write
        return lambda: verify_markdown_write(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "plan-card":
        from verify_plan_card import verify_plan_card
        return lambda: verify_plan_card(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "scheduled-task":
        from verify_scheduled_task import verify_scheduled_task
        return lambda: verify_scheduled_task(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "credit-notice":
        from verify_credit_notice import verify_credit_notice
        return lambda: verify_credit_notice(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "automation-trigger":
        from verify_automation_trigger import verify_automation_trigger
        return lambda: verify_automation_trigger(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "payment-request":
        from verify_payment_request import verify_payment_request
        return lambda: verify_payment_request(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "feature-plan":
        from verify_feature_plan import verify_feature_plan
        return lambda: verify_feature_plan(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "workflow-cards":
        from verify_workflow_cards import verify_workflow_cards
        return lambda: verify_workflow_cards(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "interaction-cards":
        from verify_interaction_cards import verify_interaction_cards
        return lambda: verify_interaction_cards(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "service-notices":
        from verify_service_notices import verify_service_notices
        return lambda: verify_service_notices(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "client-auth":
        from verify_client_auth import verify_client_auth
        return lambda: verify_client_auth(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "meeting-record":
        from verify_meeting_record import verify_meeting_record
        return lambda: verify_meeting_record(command, evaluate, wait, desktop, mobile, no_overflow, check, clients)
    if name == "shopify-delete":
        from verify_shopify_delete import verify_shopify_delete
        return lambda: verify_shopify_delete(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "video-approval":
        from verify_video_approval import verify_video_approval
        return lambda: verify_video_approval(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "session-events":
        from verify_session_events import verify_session_events
        return lambda: verify_session_events(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "config-suggestion":
        from verify_config_suggestion import verify_config_suggestion
        return lambda: verify_config_suggestion(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "browser-choice":
        from verify_browser_choice import verify_browser_choice
        return lambda: verify_browser_choice(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "addon-card":
        from verify_addon_card import verify_addon_card
        return lambda: verify_addon_card(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "quality-advice":
        from verify_quality_advice import verify_quality_advice
        return lambda: verify_quality_advice(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "browser-suggestion":
        from verify_browser_suggestion import verify_browser_suggestion
        return lambda: verify_browser_suggestion(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "social-search":
        from verify_social_search import verify_social_search
        return lambda: verify_social_search(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "social-post":
        from verify_social_post import verify_social_post
        return lambda: verify_social_post(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "marketing":
        from verify_marketing import verify_marketing
        return lambda: verify_marketing(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "marketing-mode":
        from verify_marketing_mode import verify_marketing_mode
        return lambda: verify_marketing_mode(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "project-card":
        from verify_project_card import verify_project_card
        return lambda: verify_project_card(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "website-suggestion":
        from verify_website_suggestion import verify_website_suggestion
        return lambda: verify_website_suggestion(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "latex-preview":
        from verify_latex_preview import verify_latex_preview
        return lambda: verify_latex_preview(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "reply-create":
        from verify_reply_create import verify_reply_create
        return lambda: verify_reply_create(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "workspace-attachment":
        from verify_workspace_attachment import verify_workspace_attachment
        return lambda: verify_workspace_attachment(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "file-share":
        from verify_file_share import verify_file_share
        return lambda: verify_file_share(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "file-navigator":
        from verify_file_navigator import verify_file_navigator
        return lambda: verify_file_navigator(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "file-actions":
        from verify_file_actions import verify_file_actions
        return lambda: verify_file_actions(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "file-history":
        from verify_file_history import verify_file_history
        return lambda: verify_file_history(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "file-brief":
        from verify_file_brief import verify_file_brief
        return lambda: verify_file_brief(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "file-annotation":
        from verify_file_annotation import verify_file_annotation
        return lambda: verify_file_annotation(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "code-selection":
        from verify_code_selection import verify_code_selection
        return lambda: verify_code_selection(command, evaluate, wait, desktop, mobile, no_overflow, check)
    if name == "conversation-tools":
        from verify_conversation_tools import verify_conversation_tools
        return lambda: verify_conversation_tools(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "chat":
        from verify_chat import verify_chat
        return lambda: verify_chat(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "mobile-reset":
        from verify_mobile_reset import verify_mobile_reset
        return lambda: verify_mobile_reset(command, evaluate, wait, desktop, mobile, screenshot, check)
    if name == "chat-editor":
        from verify_chat import verify_chat
        return lambda: verify_chat(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check, composer_only=True)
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
        return lambda: verify_motion(command, evaluate, wait, desktop, mobile, check, clients)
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
        return lambda: verify_reading(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check, clients)
    if name == "refinement":
        from verify_refinement import verify_refinement
        return lambda: verify_refinement(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "expense-replay":
        from verify_expense_replay import verify_expense_replay
        return lambda: verify_expense_replay(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check, clients)
    if name == "showcase":
        from verify_showcase import verify_showcase
        return lambda: verify_showcase(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "complete-project":
        from verify_complete_project import verify_complete_project
        return lambda: verify_complete_project(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    if name == "visual":
        from verify_visual import verify_visual
        return lambda: verify_visual(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check, scope=visual_scope, clients=clients)
    if name == "content-recovery":
        from verify_content_recovery import verify_content_recovery
        return lambda: verify_content_recovery(command, evaluate, wait, desktop, mobile, screenshot, check)
    raise SystemExit("Unknown suite: " + name)


def main():
    global server, BASE, session, archive_root, DELIVERY, CLIENTS
    parser = argparse.ArgumentParser(description="Run selected Team Harness browser suites")
    parser.add_argument("--suite", action="append", default=[], help="suite name; can be repeated")
    parser.add_argument('--client', choices=('both','desktop'), default='both', help='client scope; desktop supports selected workspace and expense suites')
    parser.add_argument("--visual-scope", choices=["full", "conversation"], help="visual matrix scope")
    parser.add_argument("--report", default="browser-targeted.json", help="report path relative to reports/")
    parser.add_argument("--archive-screenshots", action="store_true", help="preserve screenshots beside this report, with hashes and capture context")
    parser.add_argument("--delivery", type=Path, default=ROOT / "dist", help="static delivery directory to verify (default: dist)")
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
    clients = ('desktop',) if args.client == 'desktop' else ('desktop','mobile')
    desktop_suites = set(DESKTOP_TARGETED_SUITES)
    if clients == ('desktop',) and set(suites) - desktop_suites:
        raise SystemExit('Desktop-only mode does not support: '+', '.join(sorted(set(suites)-desktop_suites)))
    if clients == ('desktop',) and not args.archive_screenshots:
        raise SystemExit('Desktop-only verification requires --archive-screenshots to preserve prior evidence')
    CLIENTS = clients
    delivery = args.delivery.resolve()
    DELIVERY = delivery
    if not all((delivery / name / 'index.html').is_file() for name in clients):
        raise SystemExit('Delivery is missing a requested client entry')
    if clients == ('desktop',):
        try: initial_build=verified_delivery(delivery)
        except ValueError as error: raise SystemExit(str(error)) from error
    else: initial_build=None
    report_path = (REPORTS / args.report).resolve()
    if not report_path.is_relative_to(REPORTS) or report_path.suffix != '.json':
        raise SystemExit("Report must be a .json path within reports/")
    if args.archive_screenshots:
        archive_root = report_path.with_suffix('') / 'screenshots'
        if report_path.exists() or archive_root.exists():
            raise SystemExit("Archived evidence already exists; use a new --report path")
        # Reserve the archive before launching so concurrent runs cannot share it.
        archive_root.mkdir(parents=True, exist_ok=False)
    stamp = delivery / '.build-stamp.json'
    digest = hashlib.sha256()
    for path in sorted((ROOT / 'scripts').glob('*.py')):
        digest.update(path.name.encode())
        digest.update(path.read_bytes())
    report['provenance'] = {
        'revision': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip(),
        'working_tree_dirty': bool(subprocess.check_output(['git', 'status', '--porcelain'], cwd=ROOT)),
        'build': json.loads(stamp.read_text()) if stamp.exists() else None,
        'delivery': str(delivery),
        'verification_sha256': digest.hexdigest(),
        'reference_manifest_sha256': hashlib.sha256((ROOT / 'packages/demo/visual/reference.json').read_bytes()).hexdigest(),
        'command': [sys.executable, *sys.argv],
    }
    report['result_scope'] = 'automated_checks_only'
    report['clients'] = clients
    report['visual_review'] = 'pending'
    report['reference_comparison'] = 'not_run'
    report['baseline_comparison'] = 'not_run'
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(delivery)))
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
        if 'mobile' in clients: mobile()
        for name in suites:
            failed_suite = name
            before = time.monotonic()
            isolated = name in ISOLATED_SUITES
            if isolated:
                session = SESSION + "-" + name
                sessions.add(session)
                report.setdefault("isolated_suites", []).append(name)
            else:
                if clients == ('desktop',): reset_desktop(desktop, click, wait)
                else: reset_both(desktop, mobile, click, wait)
            if name == 'visual':
                report['baseline_comparison'] = 'incomplete'
            load_suite(name, visual_scope, clients)()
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
        if archive_root is not None:
            verify_screenshot_evidence()
            check('archived screenshots have unique paths and verified content digests')
        if initial_build is not None and verified_delivery(delivery)!=initial_build:
            raise ValueError('Desktop delivery stamp changed during verification')
        report["result"] = "PASS"
    except Exception as error:
        if failed_suite=='visual' and isinstance(error,VisualBaselineMismatch):report['baseline_comparison']='failed'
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
