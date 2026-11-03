#!/usr/bin/env python3
"""Keep the changed-file verification map and targeted suite registry honest."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from verify_changed import parallel_batches
from verification_manifest import SUITE_BY_FILE, SUITE_NAMES, VISUAL_SCOPE_CONTRACTS as SCOPE_CONTRACTS, DESKTOP_VISUAL_SCOPE_CONTRACTS, DESKTOP_TARGETED_SUITES, DESKTOP_CORE_SUITES, plan_for
from verify_targeted import load_suite
from verify_visual_baselines import run as compare_baselines
from verify_helpers import is_local_resource
import json
import inspect
from verify_work_trace import verify_work_trace
from verify_media_generation import verify_media_generation
from verify_new_task_suggestion import verify_new_task_suggestion
from verify_queue_card import verify_queue_card
from verify_mobile_project import verify_mobile_project

assert 'work-trace' in DESKTOP_TARGETED_SUITES and 'work-trace' not in DESKTOP_CORE_SUITES
assert 'mobile-project' in DESKTOP_TARGETED_SUITES and 'mobile-project' not in DESKTOP_CORE_SUITES
for scoped in (verify_work_trace,verify_media_generation,verify_new_task_suggestion,verify_queue_card,verify_mobile_project):
    assert inspect.signature(scoped).parameters['clients'].default==('desktop','mobile'), scoped.__name__

from component_coverage import classify
from manus_spec_pack import classify as spec_classify
from verify_calendar_cards import verify_calendar_cards
from verify_secret_request import verify_secret_request
from verify_meeting_record import verify_meeting_record

for status, expected in [('范围外：未实现编辑器', 'outOfScope'), ('已实现', 'implemented'), ('部分实现', 'partial'), ('未实现', 'missing'), ('图标', 'iconOnly'), ('已核查', 'reviewedOnly'), ('待确认', 'unknown')]:
    assert classify(status) == spec_classify(status) == expected
for name, scoped in [('calendar-cards', verify_calendar_cards), ('secret-request', verify_secret_request), ('meeting-record', verify_meeting_record)]:
    assert name in DESKTOP_TARGETED_SUITES and name not in DESKTOP_CORE_SUITES
    assert inspect.signature(scoped).parameters['clients'].default == ('desktop', 'mobile')
assert len(DESKTOP_CORE_SUITES) == 8

resource_base='http://127.0.0.1:3004'
for url in [resource_base+'/asset.js','blob:'+resource_base+'/file','data:image/svg+xml,%3Csvg/%3E','data:font/woff2;base64,d09GMg==']:
    assert is_local_resource(url,resource_base),url
for url in ['https://example.com/asset.js',resource_base+'.example.com/asset.js','blob:https://example.com/file','data:text/html,remote']:
    assert not is_local_resource(url,resource_base),url
pdf_viewer='chrome-extension://mhjfbmdgcfjbbpaeojofohoefgiehjai/pdf_embedder.css'
assert not is_local_resource(pdf_viewer,resource_base) and is_local_resource(pdf_viewer,resource_base,allow_pdf_viewer=True)
assert not is_local_resource('chrome://resources/js/assert.js',resource_base) and is_local_resource('chrome://resources/js/assert.js',resource_base,allow_pdf_viewer=True)
assert not is_local_resource('chrome-extension://other-id/pdf_embedder.css',resource_base,allow_pdf_viewer=True)

def plan(path):
    return plan_for([path])

assert plan("docs/demo.md")["fast"] == "docs"
assert plan("README.md")["fast"] == "docs"
assert plan("CHANGELOG.md")["fast"] == "docs"
assert plan("THIRD_PARTY_NOTICES.txt")["build"] is True
assert plan("package-lock.json")["build"] is True
assert plan("package.json")["build"] is True
assert plan("apps/mobile/vite.config.mjs")["build"] is True
assert plan("apps/mobile/vite.config.mjs")["suites"] == ["workspace-navigation"]
model_plan=plan("packages/demo/model.ts")
trace_plan=plan("packages/demo/conversation/work-trace.ts")
assert "work-trace" in trace_plan["suites"] and "job-groups" not in trace_plan["suites"], "the work-trace suite already covers job groups on both clients"
assert "job-groups" in plan("packages/demo/conversation/job-panel.ts")["suites"], "job groups remain independently runnable"
assert model_plan["smoke"] is True
assert model_plan["visual_scope"] == "full"
assert {"chat","complete-project","connectors","showcase"} <= set(model_plan["suites"])
assert "answer-errors" in model_plan["suites"] and "answer-errors" in plan("packages/demo/conversation/answer-text.ts")["suites"], "source answer error rules must retain their targeted check"
assert plan("packages/demo/i18n.ts")["visual_scope"] == "full"
assert plan("packages/demo/i18n.ts")["suites"] == ["chat", "polish"]
assert plan("apps/mobile/components/Workspace.uvue")["visual_scope"] == "conversation"
assert {"inline-session", "project-instructions"} <= set(plan("apps/mobile/components/Workspace.uvue")["suites"])
message_text_plan=plan("apps/desktop/src/features/conversation/MessageText.tsx")
assert {"chat","content","message-content","game-template","execution-target","message-inline","inline-session","video-settings","image-annotation","inline-quote"} <= set(message_text_plan["suites"]), "targeted component checks must augment the existing conversation checks"
assert "answer-skill" in plan("apps/mobile/components/Workspace.uvue")["suites"]
assert {"answer-skill", "fork-workspace"} <= set(plan("packages/demo/browser/composers.ts")["suites"])
assert plan("packages/demo/showcase-types.ts")["visual_scope"] == "full"
assert plan("apps/mobile/components/conversation/Chat.uvue")["suites"] == ["answer-skill", "chat", "file-annotation", "fork-workspace", "history", "message-attachments", "mobile-project", "polish", "reply-create", "response-feedback", "response-survey", "terminal-confirmation", "time-tooltip", "website-suggestion", "workspace-attachment"]
assert plan("apps/mobile/components/conversation/Chat.uvue")["visual_scope"] == "conversation"
assert plan("apps/mobile/components/artifacts/ResultCard.uvue")["suites"] == ["context", "reading"]
assert plan("packages/demo/development.ts")["suites"] == ["development", "expense-preview"]
assert plan("packages/demo/connectors.ts")["suites"] == ["connectors"]
assert plan("packages/demo/collaboration.ts")["suites"] == ["chat", "collaboration"]
assert plan("packages/demo/workspace-navigation.ts")["suites"] == ["ui-detail", "ui-states", "workspace-navigation"]
assert "expense-components" in plan("packages/demo/mock/recorded-expense-conversation.ts")["suites"]
assert plan("packages/demo/artifacts/family-game.ts")["suites"] == ["complete-project", "development"]
assert plan("packages/demo/artifacts/content.ts")["suites"] == ["content", "expense-preview", "reading", "refinement"]
assert plan("packages/demo/conversation/context.ts")["suites"] == ["chat", "code-selection", "context", "conversation-tools", "document-cover", "file-annotation", "fork-website", "inline-quote", "mobile-project"]
assert {"document-cover", "inline-html"} <= set(plan("packages/demo/conversation/project-files.ts")["suites"])
assert {"document-cover", "inline-html"} <= set(plan("packages/demo/conversation/file-action-menu.ts")["suites"])
assert {"document-cover", "task-files-dialog"} <= set(plan("apps/mobile/components/conversation/ConversationFilesDialog.vue")["suites"])
assert plan("packages/demo/attachments.ts")["suites"] == ["agent-email", "archive-preview", "chat", "content", "latex-preview", "message-attachments", "message-content", "office-preview", "pdf-preview", "user-plan-attachment", "voice-message", "workspace-attachment"]
assert "gpt-image-loading" in plan("apps/desktop/src/features/conversation/ImageLoading.tsx")["suites"]
assert "image-preview" in plan("apps/desktop/src/features/conversation/ImagePreview.tsx")["suites"]
assert "image-preview" in plan("packages/demo/browser/image-preview-gestures.ts")["suites"]
assert "message-attachments" in plan("packages/demo/visual/upload-progress.css")["suites"]
assert "workspace-attachment" in plan("apps/desktop/src/ui/Workspace.tsx")["suites"]
assert "media-generation" in plan("apps/desktop/src/ui/Workspace.tsx")["suites"]
assert "fork-website" in plan("apps/desktop/src/features/conversation/ForkWebsiteDialog.tsx")["suites"]
assert {"fork-website", "fork-workspace"} <= set(plan("scripts/verify_fork_workspace.py")["suites"])
assert {"media-generation", "media-canvas-generator", "media-canvas-states", "media-canvas-tablet", "media-canvas-snapping", "media-canvas-text"} <= set(plan("scripts/verify_media_generation.py")["suites"])
for path in ("packages/demo/browser/image-canvas-tools.ts", "packages/demo/browser/image-canvas-upscale.ts", "packages/demo/browser/image-canvas-archive.ts", "packages/demo/browser/image-canvas-text.ts", "packages/demo/conversation/image-text.ts"):
    assert {"media-generation", "media-canvas-generator", "media-canvas-snapping"} <= set(plan(path)["suites"])
assert "media-canvas-text" in plan("packages/demo/browser/image-canvas-text.ts")["suites"]
assert {"workspace-attachment", "message-attachments", "user-plan-attachment"} <= set(plan("apps/mobile/components/web/AttachmentDownload.vue")["suites"])
assert "video-reference" in plan("apps/desktop/src/features/conversation/VideoReference.tsx")["suites"]
assert "answer-link-preview" in plan("apps/desktop/src/features/conversation/AnswerLinkCard.tsx")["suites"]
assert "voice-message" in plan("apps/desktop/src/features/conversation/VoiceMessage.tsx")["suites"]
assert plan("packages/demo/markdown.ts")["suites"] == ["content", "message-content", "message-inline", "plan-card"]
assert {"chat", "chat-editor", "flow-polish", "plan-card"} <= set(plan("packages/demo/browser/chat-editor.ts")["suites"])
assert plan("apps/mobile/components/web/ChatEditor.vue")["suites"] == ["chat", "chat-editor", "polish", "ui-detail"]
assert plan("apps/mobile/components/web/SheetTransition.vue")["suites"] == ["motion", "ui-detail", "ui-states"]
assert plan("packages/demo/visual/design.json")["visual_scope"] == "full"
assert plan("packages/demo/icons.ts")["visual_scope"] == "full"
assert plan("apps/desktop/src/theme.css")["visual_scope"] == "full"
assert plan("tests/fixtures/chat-brief.txt")["suites"] == ["chat", "content"]
assert plan("tests/visual/baseline/desktop-task-light.png")["visual_scope"] == "full"
assert plan("scripts/verify_content_recovery.py")["suites"] == ["content-recovery"]
assert plan("scripts/verify_targeted.py")["suites"] == ["motion"]
assert plan("scripts/verify_demo.py")["smoke"] is True
assert plan("scripts/verify_demo.py")["suites"] == ["content-recovery"]
assert plan("scripts/verify_demo.py")["visual_scope"] == "full"
assert plan("scripts/verify_full_sharded.py")["full"] is True
assert plan("scripts/verify_helpers.py")["suites"] == ["motion"]
assert plan("scripts/verify_changed.py")["suites"] == []
assert plan("scripts/verify_changed.py")["smoke"] is False
assert plan("scripts/verify_changed.py")["build"] is False
assert set(SUITE_BY_FILE.values()) <= set(SUITE_NAMES), "targeted runner must implement every mapped suite"
assert "expense-replay" in plan("packages/demo/mock/expense-replay.ts")["suites"]
assert "mobile-reset" in plan("apps/mobile/composables/useConversationController.ts")["suites"]
assert "mobile-reset" in plan("apps/mobile/components/Workspace.uvue")["suites"]
assert plan("scripts/verify_mobile_reset.py")["suites"] == ["mobile-reset"]
assert "expense-checkpoint" in plan("scripts/fixtures/expense-checkpoint.ts")["suites"]
assert "expense-workbench" in plan("scripts/expense_workbench.py")["suites"]
assert "expense-workbench" in plan("scripts/expense_workbench_automation.py")["suites"]
assert "expense-components" in plan("apps/mobile/components/conversation/QuestionPreview.uvue")["suites"]
assert {"expense-components","expense-preview","expense-checkpoint"} <= set(plan("packages/demo/mock/recorded-expense-plan.ts")["suites"])
assert {"expense-components","workspace-interactions"} <= set(plan("apps/mobile/components/conversation/QuestionDocument.uvue")["suites"])
assert "expense-components" in plan("scripts/verify_workspace_interactions.py")["suites"]
for name in SUITE_NAMES:
    assert callable(load_suite(name)), "missing targeted suite loader: " + name
assert parallel_batches([1, 2, 3, 4, 5], 2) == [[1, 2], [3, 4], [5]]
assert all(len(batch) <= 2 for batch in parallel_batches([1, 2, 3, 4, 5], 2))
assert SCOPE_CONTRACTS == {"full": (96, 24), "conversation": (16, 4)}
assert DESKTOP_VISUAL_SCOPE_CONTRACTS == {"full": (48, 12), "conversation": (8, 2)}
manifest=json.loads((ROOT/"tests/visual/baseline/manifest.json").read_text())
assert len(manifest["screenshots"]) == 24
assert len({item["file"] for item in manifest["screenshots"]}) == 24
try:
    compare_baselines(["missing-baseline.png"])
except AssertionError as error:
    assert "missing from manifest" in str(error)
else:
    raise AssertionError("missing visual baseline must fail")
from verify_manus_reference import write_png
import verify_visual_baselines as visual_baselines
import hashlib
import tempfile
with tempfile.TemporaryDirectory(prefix='desktop-baseline-contract-') as temporary:
    root=Path(temporary);baseline=root/'tests/visual/baseline';baseline.mkdir(parents=True)
    actual=root/'actual';actual.mkdir()
    write_png(baseline/'test.png',10,10,[bytearray([0,0,0]*10) for _ in range(10)])
    rows=[bytearray([0,0,0]*10) for _ in range(10)];rows[0][0]=17;rows[0][3]=17
    write_png(actual/'test.png',10,10,rows)
    (baseline/'manifest.json').write_text(json.dumps({'screenshots':[{'file':'test.png','sha256':hashlib.sha256((baseline/'test.png').read_bytes()).hexdigest()}]}))
    previous=visual_baselines.ROOT;visual_baselines.ROOT=root
    try:
        try:visual_baselines.run(['test.png'],root/'comparison.json',actual)
        except visual_baselines.VisualBaselineMismatch:pass
        else:raise AssertionError('pixel mismatch must report a completed failed comparison')
        assert json.loads((root/'comparison.json').read_text())[0]['pass'] is False
    finally:visual_baselines.ROOT=previous
assert parallel_batches([1, 2], 0) == [[1], [2]]
print("PASS changed-file verification plan maps modules, tools, docs and visual baselines; targeted jobs stay bounded")

assert set(plan("packages/demo/capabilities.ts")["suites"]) == {"connectors", "workspace-navigation"}
assert set(plan("apps/mobile/components/Capabilities.uvue")["suites"]) == {"connectors", "workspace-navigation"}

assert set(plan("packages/demo/conversation/history.ts")["suites"]) == {"history", "reading"}
assert set(plan("apps/mobile/composables/useSettingsController.ts")["suites"]) == {"settings", "workspace-navigation", "connectors"}

assert set(plan("packages/demo/web-ui.ts")["suites"]) == {"chat", "history", "reading", "motion", "navigation", "expense-components"}

assert plan("scripts/verify_ui_states.py")["suites"] == ["ui-states"]
assert "ui-states" in plan("apps/desktop/src/ui/Select.tsx")["suites"]
assert "ui-states" in plan("apps/mobile/components/Select.uvue")["suites"]
assert "ui-states" in plan("apps/desktop/src/ui/WorkspaceNavigation.tsx")["suites"]
assert plan("apps/desktop/src/ui/Select.module.css")["visual_scope"] == "full"
assert "ui-states" in plan("apps/desktop/src/ui/Select.module.css")["suites"]

# Evidence archives must not overwrite an earlier cycle or escape reports/.
import subprocess
import tempfile
with tempfile.TemporaryDirectory(prefix="ui-evidence-contract-", dir=ROOT / "reports") as directory:
    report_path = Path(directory) / "existing.json"
    report_path.write_text('{"sentinel":"prior evidence"}\n')
    result = subprocess.run([sys.executable, str(ROOT / "scripts/verify_targeted.py"), "--suite", "ui-states", "--archive-screenshots", "--report", str(report_path.relative_to(ROOT / "reports"))], capture_output=True, text=True)
    assert result.returncode != 0 and "already exists" in result.stderr
    assert json.loads(report_path.read_text()) == {"sentinel": "prior evidence"}
    report_path.unlink()
    archive = report_path.with_suffix('') / 'screenshots'
    archive.mkdir(parents=True)
    result = subprocess.run([sys.executable, str(ROOT / "scripts/verify_targeted.py"), "--suite", "ui-states", "--archive-screenshots", "--report", str(report_path.relative_to(ROOT / "reports"))], capture_output=True, text=True)
    assert result.returncode != 0 and "already exists" in result.stderr
    assert archive.is_dir() and not report_path.exists()
result = subprocess.run([sys.executable, str(ROOT / "scripts/verify_targeted.py"), "--suite", "ui-states", "--report", "../outside.json"], capture_output=True, text=True)
assert result.returncode != 0 and "within reports/" in result.stderr

# An archived capture must never overwrite a prior shared screenshot, and the
# report must point to the actual archived image rather than a stale path.
import verify_targeted as targeted
from unittest.mock import patch
targeted.CLIENTS=('desktop',)
try:targeted.mobile()
except RuntimeError as error:assert 'Desktop-only' in str(error)
else:raise AssertionError('desktop-only verification must reject mobile navigation')
result=subprocess.run([sys.executable,str(ROOT/'scripts/verify_targeted.py'),'--client','desktop','--suite','ui-states'],capture_output=True,text=True)
assert result.returncode and 'Desktop-only mode does not support' in result.stderr, 'unsupported suites must fail before launching a browser'
result=subprocess.run([sys.executable,str(ROOT/'scripts/verify_targeted.py'),'--client','desktop','--suite','expense-replay'],capture_output=True,text=True)
assert result.returncode and 'requires --archive-screenshots' in result.stderr, 'desktop runs must preserve prior screenshot evidence'
with tempfile.TemporaryDirectory(prefix='desktop-delivery-contract-') as directory:
    delivery=Path(directory); (delivery/'desktop').mkdir()
    entry=delivery/'desktop/index.html';entry.write_text('original')
    stamp={'version':targeted.CACHE_VERSION,'clients':['desktop'],'digest':'source','outputs':targeted.output_digest(delivery)}
    (delivery/'.build-stamp.json').write_text(json.dumps(stamp))
    with patch.object(targeted,'source_digest',return_value='source'):
        assert targeted.verified_delivery(delivery)==stamp
        entry.write_text('modified')
        try:targeted.verified_delivery(delivery)
        except ValueError:pass
        else:raise AssertionError('a modified desktop delivery must fail verification')
        entry.write_text('original');stamp['version']='unexpected'
        (delivery/'.build-stamp.json').write_text(json.dumps(stamp))
        try:targeted.verified_delivery(delivery)
        except ValueError:pass
        else:raise AssertionError('an incompatible build stamp must fail verification')
    stamp['version']=targeted.CACHE_VERSION
    (delivery/'.build-stamp.json').write_text(json.dumps(stamp))
    with patch.object(targeted,'source_digest',return_value='changed source'):
        try:targeted.verified_delivery(delivery)
        except ValueError:pass
        else:raise AssertionError('changed desktop source must invalidate the delivery')
with tempfile.TemporaryDirectory(prefix="ui-screenshot-contract-", dir=ROOT / "reports") as directory:
    base=Path(directory)
    prior=base/'example'/'state.png'
    prior.parent.mkdir()
    prior.write_bytes(b'prior evidence')
    targeted.REPORTS=base
    targeted.archive_root=base/'current'/'screenshots'
    targeted.report={"screenshots":[]}
    targeted.wait=lambda _expression: None
    targeted.command=lambda _action,path: Path(path).write_bytes(b'new evidence')
    targeted.evaluate=lambda _expression: {"width":390,"height":844}
    captured=targeted.screenshot('example/state.png')
    assert prior.read_bytes()==b'prior evidence'
    assert captured.read_bytes()==b'new evidence'
    assert targeted.report['screenshots']==['current/screenshots/example/state.png']
    assert targeted.report['screenshot_evidence'][0]['file']==targeted.report['screenshots'][0]
    targeted.verify_screenshot_evidence()
    try:targeted.screenshot('example/state.png')
    except FileExistsError:pass
    else:raise AssertionError('a duplicate archive screenshot must be rejected')
    assert captured.read_bytes()==b'new evidence' and len(targeted.report['screenshots'])==1
    captured.write_bytes(b'changed after capture')
    try:targeted.verify_screenshot_evidence()
    except ValueError:pass
    else:raise AssertionError('a changed screenshot must invalidate archived evidence')
    try:targeted.screenshot('../outside.png')
    except ValueError:pass
    else:raise AssertionError('a screenshot must not escape its archive')
print("PASS evidence archives preserve prior cycles and screenshots, and reject report path traversal before browser launch")

# Documentation checks must not descend into reports while another check creates
# or removes short-lived evidence directories there.
import os
from unittest.mock import patch
from check_docs import markdown_paths
with tempfile.TemporaryDirectory(prefix='team-harness-doc-walk-') as directory:
    root=Path(directory)
    for name in ('docs','reports','node_modules','dist','.cache'):
        (root/name).mkdir();(root/name/'sample.md').write_text('# Sample\n')
    real_scandir=os.scandir
    def checked_scandir(path):
        assert Path(path).name not in {'reports','node_modules','dist','.cache'}, 'excluded directory was traversed'
        return real_scandir(path)
    errors=[]
    with patch('os.scandir',side_effect=checked_scandir):
        paths=markdown_paths(root,errors)
    assert paths==[root/'docs'/'sample.md'] and not errors
print('PASS documentation scan prunes evidence, dependency and generated trees before walking')

# An existing local report cannot make a versioned link pass unless Git will
# include it in a fresh checkout. Explicitly allowed source indexes remain valid.
from check_docs import check_report_links
with tempfile.TemporaryDirectory(prefix='team-harness-doc-ignore-') as directory:
    root=Path(directory)
    subprocess.run(['git','init','-q',str(root)],check=True)
    (root/'reports').mkdir()
    (root/'.gitignore').write_text('/reports/*\n!/reports/source-index.md\n')
    for name in ('private.json','source-index.md'):(root/'reports'/name).write_text('local')
    errors=[]
    check_report_links(root,{'reports/private.json','reports/source-index.md'},errors)
    assert len(errors)==1 and 'reports/private.json' in errors[0],errors
print('PASS documentation links reject ignored local evidence while allowing tracked source indexes')
