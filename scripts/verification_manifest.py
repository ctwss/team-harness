#!/usr/bin/env python3
"""Single authority for verification suite ownership and scope contracts."""
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
FULL_SUITES = (
    "chat",
    "content",
    "context",
    "complete-project",
    "visual",
    "long-details",
    "polish",
    "reading",
    "refinement",
    "showcase",
    "development",
    "connectors",
    "collaboration",
    "workspace-navigation",
    "ui-detail",
    "motion",
    "navigation",
    "content-recovery",
)
SUITE_NAMES = FULL_SUITES
VISUAL_SCOPE_CONTRACTS = {"full": (96, 24), "conversation": (16, 4)}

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
    full = False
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
            elif name == "verify_full_sharded.py":
                full = True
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
        "full": full,
        "suites": sorted(suites),
        "visual_scope": visual_scope,
        "unknown": unknown,
    }

