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
import json

def plan(path):
    return plan_for([path])

assert plan("docs/demo.md")["fast"] == "docs"
assert plan("README.md")["fast"] == "docs"
assert plan("CHANGELOG.md")["fast"] == "docs"
assert plan("THIRD_PARTY_NOTICES.txt")["build"] is True
assert plan("package-lock.json")["build"] is True
assert plan("package.json")["build"] is True
model_plan=plan("packages/demo/model.ts")
assert model_plan["smoke"] is True
assert model_plan["visual_scope"] == "full"
assert {"chat","complete-project","connectors","showcase"} <= set(model_plan["suites"])
assert plan("packages/demo/i18n.ts")["visual_scope"] == "full"
assert plan("packages/demo/i18n.ts")["suites"] == ["chat", "polish"]
assert plan("apps/mobile/components/Workspace.uvue")["visual_scope"] == "conversation"
assert plan("packages/demo/showcase-types.ts")["visual_scope"] == "full"
assert plan("apps/mobile/components/conversation/Chat.uvue")["suites"] == ["chat", "polish"]
assert plan("apps/mobile/components/conversation/Chat.uvue")["visual_scope"] == "conversation"
assert plan("apps/mobile/components/artifacts/ResultCard.uvue")["suites"] == ["context", "reading"]
assert plan("packages/demo/development.ts")["suites"] == ["development"]
assert plan("packages/demo/connectors.ts")["suites"] == ["connectors"]
assert plan("packages/demo/collaboration.ts")["suites"] == ["chat", "collaboration"]
assert plan("packages/demo/workspace-navigation.ts")["suites"] == ["ui-detail", "workspace-navigation"]
assert plan("packages/demo/showcases/business.ts")["suites"] == ["complete-project", "showcase"]
assert plan("packages/demo/artifacts/family-game.ts")["suites"] == ["complete-project", "development"]
assert plan("packages/demo/artifacts/content.ts")["suites"] == ["content", "reading", "refinement"]
assert plan("packages/demo/conversation/context.ts")["suites"] == ["chat", "context"]
assert plan("packages/demo/attachments.ts")["suites"] == ["chat", "content"]
assert plan("packages/demo/markdown.ts")["suites"] == ["content"]
assert plan("apps/mobile/components/web/ChatEditor.vue")["suites"] == ["chat", "polish", "ui-detail"]
assert plan("apps/mobile/components/web/SheetTransition.vue")["suites"] == ["motion", "ui-detail"]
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
