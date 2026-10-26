#!/usr/bin/env python3
"""Keep the changed-file verification map and targeted suite registry honest."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from verify_changed import parallel_batches
from verification_manifest import SUITE_BY_FILE, SUITE_NAMES, VISUAL_SCOPE_CONTRACTS as SCOPE_CONTRACTS, plan_for
from verify_targeted import load_suite
from verify_visual_baselines import run as compare_baselines
from verify_helpers import is_local_resource
import json

resource_base='http://127.0.0.1:3004'
for url in [resource_base+'/asset.js','blob:'+resource_base+'/file','data:image/svg+xml,%3Csvg/%3E','data:font/woff2;base64,d09GMg==']:
    assert is_local_resource(url,resource_base),url
for url in ['https://example.com/asset.js',resource_base+'.example.com/asset.js','blob:https://example.com/file','data:text/html,remote']:
    assert not is_local_resource(url,resource_base),url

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
assert model_plan["smoke"] is True
assert model_plan["visual_scope"] == "full"
assert {"chat","complete-project","connectors","showcase"} <= set(model_plan["suites"])
assert plan("packages/demo/i18n.ts")["visual_scope"] == "full"
assert plan("packages/demo/i18n.ts")["suites"] == ["chat", "polish"]
assert plan("apps/mobile/components/Workspace.uvue")["visual_scope"] == "conversation"
assert plan("packages/demo/showcase-types.ts")["visual_scope"] == "full"
assert plan("apps/mobile/components/conversation/Chat.uvue")["suites"] == ["chat", "history", "polish"]
assert plan("apps/mobile/components/conversation/Chat.uvue")["visual_scope"] == "conversation"
assert plan("apps/mobile/components/artifacts/ResultCard.uvue")["suites"] == ["context", "reading"]
assert plan("packages/demo/development.ts")["suites"] == ["development"]
assert plan("packages/demo/connectors.ts")["suites"] == ["connectors"]
assert plan("packages/demo/collaboration.ts")["suites"] == ["chat", "collaboration"]
assert plan("packages/demo/workspace-navigation.ts")["suites"] == ["ui-detail", "ui-states", "workspace-navigation"]
assert plan("packages/demo/showcases/business.ts")["suites"] == ["complete-project", "showcase"]
assert plan("packages/demo/artifacts/family-game.ts")["suites"] == ["complete-project", "development"]
assert plan("packages/demo/artifacts/content.ts")["suites"] == ["content", "reading", "refinement"]
assert plan("packages/demo/conversation/context.ts")["suites"] == ["chat", "context", "conversation-tools"]
assert plan("packages/demo/attachments.ts")["suites"] == ["chat", "content"]
assert plan("packages/demo/markdown.ts")["suites"] == ["content", "message-content"]
assert plan("apps/mobile/components/web/ChatEditor.vue")["suites"] == ["chat", "polish", "ui-detail"]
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
for name in SUITE_NAMES:
    assert callable(load_suite(name)), "missing targeted suite loader: " + name
assert parallel_batches([1, 2, 3, 4, 5], 2) == [[1, 2], [3, 4], [5]]
assert all(len(batch) <= 2 for batch in parallel_batches([1, 2, 3, 4, 5], 2))
assert SCOPE_CONTRACTS == {"full": (96, 24), "conversation": (16, 4)}
manifest=json.loads((ROOT/"tests/visual/baseline/manifest.json").read_text())
assert len(manifest["screenshots"]) == 24
assert len({item["file"] for item in manifest["screenshots"]}) == 24
try:
    compare_baselines(["missing-baseline.png"])
except AssertionError as error:
    assert "missing from manifest" in str(error)
else:
    raise AssertionError("missing visual baseline must fail")
assert parallel_batches([1, 2], 0) == [[1], [2]]
print("PASS changed-file verification plan maps modules, tools, docs and visual baselines; targeted jobs stay bounded")

assert set(plan("packages/demo/capabilities.ts")["suites"]) == {"connectors", "workspace-navigation"}
assert set(plan("apps/mobile/components/Capabilities.uvue")["suites"]) == {"connectors", "workspace-navigation"}

assert set(plan("packages/demo/conversation/history.ts")["suites"]) == {"history", "reading"}
assert set(plan("apps/mobile/composables/useSettingsController.ts")["suites"]) == {"settings", "workspace-navigation", "connectors"}

assert set(plan("packages/demo/web-ui.ts")["suites"]) == {"chat", "history", "reading", "motion"}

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
print("PASS evidence archives preserve prior cycles and reject report path traversal before browser launch")
