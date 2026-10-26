#!/usr/bin/env python3
"""Single authority for verification suite ownership and scope contracts."""
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
FULL_SUITES = (
    "chat",
    "conversation-tools",
    "work-trace",
    "workspace-interactions",
    "assistant-ui",
    "ui-states",
    "flow-polish",
    "content",
    "message-content",
    "context",
    "complete-project",
    "visual",
    "long-details",
    "polish",
    "reading",
    "history",
    "refinement",
    "showcase",
    "development",
    "connectors",
    "settings",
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
BUILD_FILES = {"Makefile", "scripts/build_demo.py", "scripts/build_visual_assets.mjs", "scripts/collect_licenses.py", "scripts/test_build_cache.py", "apps/desktop/scripts/build.mjs", "apps/mobile/build.sh", "apps/mobile/vite.config.mjs", "THIRD_PARTY_NOTICES.txt", "package.json", "package-lock.json"}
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
    "apps/desktop/src/ui/GlobalSearch.module.css": {"ui-detail", "workspace-navigation"},
    "apps/desktop/src/ui/WorkspaceMenu.tsx": {"ui-states", "workspace-navigation", "motion"},
    "apps/desktop/src/ui/WorkspaceMenu.module.css": {"ui-states", "workspace-navigation", "motion"},
    "apps/mobile/components/WorkspaceMenu.uvue": {"ui-states", "workspace-navigation", "motion"},
    "packages/demo/browser/floating.ts": {"settings", "ui-detail", "flow-polish", "motion"},
    "packages/demo/browser/layout-lock.ts": {"work-trace", "reading", "history", "motion"},
    "packages/demo/visual/motion.ts": {"work-trace", "motion"},
    "apps/desktop/src/framework/Menu.tsx": {"settings", "connectors", "ui-detail", "motion"},
    "apps/desktop/src/framework/Modal.tsx": {"settings", "ui-detail", "motion"},
    "apps/mobile/components/web/TraceTransition.vue": {"work-trace", "reading", "motion"},
    **{path: {"workspace-interactions"} for path in (
        "packages/demo/conversation/workspace-resources.ts", "packages/demo/browser/workspace-tabs.ts",
        "apps/desktop/src/features/conversation/WorkspaceResources.tsx", "apps/mobile/components/conversation/ResourceTabs.uvue",
        "apps/desktop/src/features/conversation/ToolHistory.tsx", "apps/mobile/components/conversation/ToolHistory.uvue",
        "scripts/test_workspace_resources.ts",
        "packages/demo/browser/question-drafts.ts", "packages/demo/browser/file-library.ts", "packages/demo/browser/download.ts",
        "apps/desktop/src/features/conversation/question-drafts.ts", "apps/mobile/composables/useQuestionDraft.ts", "apps/mobile/composables/usePreviewLayout.ts",
        "packages/demo/conversation/question.ts", "packages/demo/mock/question.ts", "packages/demo/conversation/tool-detail.ts",
        "apps/desktop/src/features/conversation/QuestionCard.tsx", "apps/mobile/components/conversation/QuestionCard.uvue",
        "apps/desktop/src/features/conversation/ConversationFiles.tsx", "apps/mobile/components/conversation/ConversationFiles.uvue",
        "apps/desktop/src/features/conversation/ToolDetail.tsx", "apps/mobile/components/conversation/ToolDetail.uvue",
        "apps/desktop/src/ui/ConversationActions.tsx",
        "apps/mobile/composables/useConversationContext.ts",
        "apps/desktop/src/features/conversation/ConversationContext.tsx", "apps/mobile/components/conversation/ConversationContext.uvue",
    )},
    "packages/demo/mock/replies.ts": {"chat", "message-content"},
    "packages/demo/conversation/markdown-stream.ts": {"chat", "message-content"},
    "packages/demo/visual/message-content.css": {"message-content"},
    'apps/mobile/components/web/MarkdownNodes.vue': {"message-content", "chat", "content"},
    'apps/mobile/components/web/MarkdownResource.vue': {"message-content", "chat", "content"},
    'apps/mobile/components/web/CodeFence.vue': {"message-content", "chat", "content"},
    'apps/mobile/components/web/MathFormula.vue': {"message-content", "chat", "content"},
    'packages/demo/browser/code-highlight.ts': {"message-content", "chat", "content"},
    'packages/demo/browser/message-collapse.ts': {"message-content", "chat", "content"},
    'packages/demo/conversation/markdown-resources.ts': {"message-content", "chat", "content"},
    'apps/desktop/src/features/conversation/MessageText.tsx': {"message-content", "chat", "content"},
    'apps/desktop/src/features/conversation/ChatMarkdown.tsx': {"message-content", "chat", "content"},
    'apps/desktop/src/features/conversation/MarkdownResource.tsx': {"message-content", "chat", "content"},
    'apps/mobile/components/conversation/MessageText.uvue': {"message-content", "chat", "content"},
    'apps/mobile/components/conversation/ConversationTurn.uvue': {"message-content", "chat", "content"},

    "packages/demo/web-ui.ts": {"chat", "history", "reading", "motion"},
    "apps/desktop/src/features/conversation/Chat.tsx": {"chat", "history", "polish"},
    "apps/mobile/components/conversation/Chat.uvue": {"chat", "history", "polish"},
    "apps/desktop/src/features/conversation/useChatHistory.ts": {"history", "reading"},
    "packages/demo/conversation/history.ts": {"history", "reading"},
    "packages/demo/conversation/disclosure.ts": {"history", "work-trace"},
    "packages/demo/artifacts/workspace.ts": {"reading", "content"},
    "apps/desktop/src/ui/SettingsContent.tsx": {"settings"},
    "apps/desktop/src/ui/WorkspaceSettings.tsx": {"settings", "workspace-navigation", "connectors"},
    "apps/mobile/composables/useSettingsController.ts": {"settings", "workspace-navigation", "connectors"},
    "packages/demo/settings.ts": {"settings", "connectors", "workspace-navigation"},
    "packages/demo/browser/settings-navigation.ts": {"settings", "connectors", "motion"},
    "apps/mobile/components/Settings.uvue": {"settings", "connectors", "workspace-navigation"},
    "apps/mobile/components/Capabilities.uvue": {"settings", "connectors", "workspace-navigation"},
    "packages/demo/browser/chat-editor.ts": {"chat", "flow-polish"},
    "packages/demo/browser/process-motion.ts": {"work-trace", "flow-polish", "reading", "motion", "history"},
    "packages/demo/composer-suggestion.ts": {"chat"},
    "apps/mobile/components/web/ChatEditor.vue": {"chat", "flow-polish"},
    "apps/mobile/components/web/MarkdownBody.vue": {"chat", "content", "message-content"},
    "apps/mobile/components/web/useStreamingText.ts": {"chat", "flow-polish"},
    "packages/demo/browser/chat-motion.ts": {"flow-polish", "motion"},
    "apps/mobile/composables/useArtifactPreview.ts": {"flow-polish", "reading"},
    "apps/mobile/components/Select.uvue": {"ui-states", "flow-polish", "settings"},
    "packages/demo/assistant-home.ts": {"assistant-ui"},
    "apps/desktop/src/features/conversation/TaskActivity.tsx": {"assistant-ui", "work-trace"},
    "apps/mobile/components/conversation/TaskActivity.uvue": {"assistant-ui", "work-trace"},
    "packages/demo/mock/work-trace.ts": {"work-trace", "chat"},
    "packages/demo/conversation/work-trace.ts": {"work-trace", "chat"},
    "apps/desktop/src/features/conversation/WorkTrace.tsx": {"work-trace", "chat", "workspace-interactions"},
    "apps/mobile/components/conversation/WorkTrace.uvue": {"work-trace", "chat", "workspace-interactions"},
    "apps/mobile/components/web/BuildTypePicker.vue": {"work-trace", "chat", "ui-detail"},
    "packages/demo/artifacts/family-game.ts": {"complete-project", "development"},
    "packages/demo/artifacts/content.ts": {"content", "refinement", "reading"},
    "packages/demo/artifacts/presentation.ts": {"context", "reading"},
    "packages/demo/artifacts/queries.ts": {"context", "reading"},
    "packages/demo/attachments.ts": {"chat", "content"},
    "packages/demo/markdown.ts": {"content", "message-content"},
    "apps/desktop/src/features/conversation/ReferenceList.tsx": {"context", "chat"},
    "apps/desktop/src/features/conversation/ReferenceList.module.css": {"context", "chat"},
    "apps/mobile/components/conversation/ReferenceList.uvue": {"context", "chat"},
    "packages/demo/conversation/context.ts": {"context", "chat"},
    "packages/demo/conversation/data-view.ts": {"content", "reading"},
    "packages/demo/conversation/queries.ts": {"chat", "polish"},
    "packages/demo/browser/files.ts": {"chat"},
    "packages/demo/browser/image-files.ts": {"content"},
    "packages/demo/browser/showcase-drafts.ts": {"showcase", "navigation"},
    "packages/demo/development.ts": {"development"},
    "packages/demo/connectors.ts": {"connectors"},
    "packages/demo/capabilities.ts": {"connectors", "workspace-navigation"},
    "apps/desktop/src/ui/Capabilities.tsx": {"connectors", "settings", "workspace-navigation"},
    "apps/mobile/components/Capabilities.uvue": {"connectors", "workspace-navigation"},
    "apps/desktop/src/ui/ConnectorDirectory.tsx": {"connectors"},
    "apps/mobile/components/ConnectorDirectory.uvue": {"connectors"},
    "apps/desktop/src/ui/Connections.tsx": {"connectors"},
    "apps/mobile/components/Connections.uvue": {"connectors"},
    "apps/mobile/components/web/TextArea.vue": {"connectors", "refinement"},
    "apps/mobile/pages/customize/index.uvue": {"workspace-navigation"},
    "apps/desktop/src/ui/Settings.tsx": {"settings", "ui-detail"},
    "apps/desktop/src/ui/Settings.module.css": {"settings", "visual"},
    "apps/desktop/src/ui/WorkspaceNavigation.tsx": {"ui-states", "settings", "workspace-navigation"},
    "packages/demo/collaboration.ts": {"collaboration", "chat"},
    "packages/demo/workspace-navigation.ts": {"ui-states", "workspace-navigation", "ui-detail"},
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
    "apps/mobile/components/web/SheetTransition.vue": {"ui-states", "motion", "ui-detail"},
    "apps/mobile/components/web/AttachmentReader.vue": {"content", "reading"},
}
# Shared surface owners must run state checks as well as the visual matrix.
for path in (
    "apps/desktop/src/ui/Select.tsx", "apps/desktop/src/ui/Select.module.css",
    "apps/desktop/src/ui/Workspace.module.css", "apps/desktop/src/features/conversation/RelatedContent.module.css",
    "apps/desktop/src/features/conversation/RelatedContent.tsx",
    "apps/desktop/src/features/conversation/ConversationParticipants.tsx", "apps/mobile/components/conversation/ConversationParticipants.uvue",
    "apps/desktop/src/features/conversation/TurnNavigator.tsx", "apps/desktop/src/features/conversation/TurnNavigator.module.css",
    "apps/mobile/components/conversation/TurnNavigator.uvue", "apps/mobile/components/web/workspace-controls.css",
    "apps/mobile/components/web/workspace-overlay.css", "packages/demo/visual/visual.css",
):
    FILE_SUITES.setdefault(path, set()).add("ui-states")

for path in ("packages/demo/browser/conversation-tools.ts", "packages/demo/conversation/branch.ts", "packages/demo/conversation/attempts.ts", "packages/demo/conversation/context.ts", "packages/demo/conversation/search.ts", "packages/demo/conversation/message-text.ts", "apps/desktop/src/ui/GlobalSearch.tsx", "apps/mobile/components/GlobalSearch.uvue"):
    FILE_SUITES.setdefault(path,set()).add("conversation-tools")

MODEL_FILES = {"packages/demo/model.ts", "packages/demo/seed.ts"}
# Conversation polish shares rendering and lifecycle contracts across both clients.
for path in ("packages/demo/artifacts/presentation.ts", "apps/desktop/src/features/artifacts/TaskResult.tsx", "apps/mobile/components/artifacts/TaskResult.uvue", "apps/desktop/src/features/conversation/MessageActions.tsx", "apps/mobile/components/conversation/MessageActions.uvue", "apps/desktop/src/features/conversation/TurnContent.tsx"):
    FILE_SUITES.setdefault(path,set()).update({"chat","work-trace","conversation-tools"})

MODEL_SUITES = {"conversation-tools","workspace-interactions", "message-content", "chat", "work-trace", "polish", "collaboration", "context", "content", "reading", "development", "navigation", "workspace-navigation", "showcase", "complete-project", "connectors", "refinement", "long-details"}
SUITE_BY_FILE = {
    "verify_message_content.py": "message-content",
    "verify_history.py": "history",
    "verify_assistant_ui.py": "assistant-ui",
    "verify_ui_states.py": "ui-states",
    "verify_chat.py": "chat",
    "verify_conversation_tools.py": "conversation-tools",
    "verify_work_trace.py": "work-trace",
    "verify_workspace_interactions.py": "workspace-interactions",
    "verify_polish.py": "polish",
    "verify_connectors.py": "connectors",
    "verify_settings.py": "settings",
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
            if path == 'apps/mobile/vite.config.mjs':
                suites.add('workspace-navigation')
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
            suites.update(FILE_SUITES.get(path, ()))
            visual_scope = "full"
            needs_build = True
            continue
        if path in FILE_SUITES:
            suites.update(FILE_SUITES[path])
            if name in {"Chat.tsx", "Chat.uvue"}:
                visual_scope = visual_scope or "conversation"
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

