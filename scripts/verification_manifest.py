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
    "expense-components",
    "expense-checkpoint",
    "expense-workbench",
    "expense-preview",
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
SUITE_NAMES = FULL_SUITES + ("thought", "chat-editor", "job-groups", "wide-research", "skill-tool", "connector-inspection", "approval", "resource-access", "trace-status", "media-generation", "media-canvas-tablet", "media-canvas-states", "media-canvas-generator", "new-task-suggestion", "queue-card", "integration-read", "secret-request", "email-drafts", "calendar-cards", "memory-update", "data-control", "touchpoint", "slides", "fork-event", "markdown-write", "plan-card", "scheduled-task", "payment-request", "feature-plan", "workflow-cards", "interaction-cards", "service-notices", "client-auth", "meeting-record", "shopify-delete", "video-approval", "session-events", "config-suggestion", "browser-choice", "addon-card", "quality-advice", "browser-suggestion", "social-search", "social-post", "marketing", "marketing-mode", "project-card", "workspace-attachment", "reply-create", "latex-preview", "website-suggestion", "response-feedback", "terminal-confirmation", "message-attachments", "response-survey", "mobile-project", "project-integration", "pdf-preview", "archive-preview", "office-preview", "agent-email", "tool-presentation", "file-batch", "inline-audio", "voice-message", "answer-link", "answer-skill", "message-references", "search-sources", "inline-html", "document-cover", "task-files-dialog", "game-template", "execution-target", "message-inline", "video-settings", "inline-session", "image-annotation", "user-plan-attachment", "inline-quote", "project-instructions", "answer-link-preview", "fork-workspace", "video-reference", "gpt-image-loading", "time-tooltip", "image-preview")
SUITE_NAMES += ("expense-replay", "mobile-reset")
SUITE_NAMES += ("video-editor",)
# Desktop-only suites with verified client selection. Approval is included by
# workspace-interactions, so the core run does not execute it twice.
DESKTOP_TARGETED_SUITES = ('expense-workbench','expense-replay','expense-components','expense-checkpoint','expense-preview','workspace-interactions','approval','reading','history','motion','visual','work-trace','mobile-project','calendar-cards','secret-request','meeting-record')
DESKTOP_CORE_SUITES = tuple(name for name in DESKTOP_TARGETED_SUITES if name not in ('approval','motion','visual','work-trace','mobile-project','calendar-cards','secret-request','meeting-record'))
VISUAL_SCOPE_CONTRACTS = {"full": (96, 24), "conversation": (16, 4)}
DESKTOP_VISUAL_SCOPE_CONTRACTS = {"full": (48, 12), "conversation": (8, 2)}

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
    "packages/demo/conversation/video-editor.ts": {"video-editor"},
    "apps/desktop/src/features/conversation/VideoEditorWorkspace.tsx": {"video-editor"},
    "apps/desktop/src/features/conversation/VideoEditorWorkspace.module.css": {"video-editor"},
    "apps/mobile/components/conversation/VideoEditorWorkspace.vue": {"video-editor"},
    "scripts/expense_workbench.py": {"expense-workbench"},
    "scripts/expense_workbench_automation.py": {"expense-workbench"},
    "apps/mobile/composables/useConversationController.ts": {"mobile-reset"},
    "apps/mobile/components/Workspace.uvue": {"mobile-reset"},
    "apps/desktop/src/ui/GlobalSearch.module.css": {"ui-detail", "workspace-navigation"},
    "apps/desktop/src/ui/WorkspaceMenu.tsx": {"ui-states", "workspace-navigation", "motion"},
    "apps/desktop/src/ui/WorkspaceMenu.module.css": {"ui-states", "workspace-navigation", "motion"},
    "apps/mobile/components/WorkspaceMenu.uvue": {"ui-states", "workspace-navigation", "motion"},
    "packages/demo/browser/floating.ts": {"settings", "ui-detail", "flow-polish", "motion", "wide-research", "terminal-confirmation"},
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
    **{path: {"workspace-interactions", "file-batch"} for path in (
        "packages/demo/browser/file-library.ts", "packages/demo/browser/download.ts",
        "apps/desktop/src/features/conversation/ConversationFiles.tsx", "apps/mobile/components/conversation/ConversationFiles.uvue",
    )},
    "packages/demo/browser/download.ts": {"workspace-interactions", "file-batch", "inline-audio"},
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

    "packages/demo/web-ui.ts": {"chat", "history", "reading", "motion", "navigation", "expense-components"},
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
    "packages/demo/conversation/work-trace.ts": {"work-trace", "chat", "workspace-interactions", "job-groups", "connector-inspection"},
    "packages/demo/conversation/wide-research.ts": {"wide-research"},
    "packages/demo/conversation/tool-presentation.ts": {"tool-presentation"},
    "packages/demo/conversation/agent-email.ts": {"agent-email"},
    "apps/desktop/src/features/conversation/AgentEmailPreview.tsx": {"agent-email"},
    "apps/mobile/components/web/AgentEmailPreview.vue": {"agent-email"},
    "apps/desktop/src/features/conversation/WideResearch.tsx": {"wide-research"},
    "apps/mobile/components/conversation/WideResearch.vue": {"wide-research"},
    "packages/demo/conversation/tool-label.ts": {"work-trace", "skill-tool", "workspace-interactions"},
    "packages/demo/conversation/connector-inspection.ts": {"work-trace", "connector-inspection"},
    "packages/demo/conversation/resource-access.ts": {"work-trace", "resource-access"},
    "apps/desktop/src/features/conversation/ResourceAccess.tsx": {"work-trace", "resource-access"},
    "apps/mobile/components/conversation/ResourceAccess.vue": {"work-trace", "resource-access"},
    "apps/desktop/src/features/conversation/ConnectorInspection.tsx": {"work-trace", "connector-inspection"},
    "apps/mobile/components/conversation/ConnectorInspection.vue": {"work-trace", "connector-inspection"},
    "apps/mobile/components/conversation/ApprovalCard.vue": {"workspace-interactions", "approval"},
    "apps/mobile/components/conversation/ApprovalDetails.vue": {"workspace-interactions", "approval"},
    "apps/desktop/src/features/conversation/WorkTrace.tsx": {"work-trace", "chat", "workspace-interactions", "job-groups"},
    "apps/mobile/components/conversation/WorkTrace.uvue": {"work-trace", "chat", "workspace-interactions", "job-groups"},
    "apps/desktop/src/features/conversation/JobSummary.tsx": {"work-trace", "workspace-interactions"},
    "apps/mobile/components/conversation/JobSummary.vue": {"work-trace", "workspace-interactions"},
    "apps/mobile/components/web/BuildTypePicker.vue": {"work-trace", "chat", "ui-detail"},
    "packages/demo/artifacts/family-game.ts": {"complete-project", "development"},
    "packages/demo/artifacts/content.ts": {"content", "refinement", "reading"},
    "packages/demo/artifacts/presentation.ts": {"context", "reading"},
    "packages/demo/artifacts/queries.ts": {"context", "reading"},
    "packages/demo/attachments.ts": {"chat", "content", "message-content"},
    "packages/demo/markdown.ts": {"content", "message-content"},
    "apps/desktop/src/features/conversation/ReferenceList.tsx": {"context", "chat"},
    "apps/desktop/src/features/conversation/ReferenceList.module.css": {"context", "chat"},
    "apps/mobile/components/conversation/ReferenceList.uvue": {"context", "chat"},
    "packages/demo/conversation/context.ts": {"context", "chat"},
    "packages/demo/conversation/data-view.ts": {"content", "reading"},
    "packages/demo/conversation/queries.ts": {"chat", "polish"},
    "packages/demo/browser/files.ts": {"chat", "message-content"},
    "packages/demo/browser/local-files.ts": {"content", "message-content"},
    "packages/demo/browser/media-player.ts": {"message-content"},
    "apps/desktop/src/features/conversation/MediaPreview.tsx": {"message-content", "inline-audio"},
    "apps/desktop/src/features/conversation/AttachmentPreview.tsx": {"message-content", "content", "reading"},
    "apps/desktop/src/features/conversation/HtmlPreview.tsx": {"message-content"},
    "apps/mobile/components/web/HtmlPreview.vue": {"message-content"},
    "packages/demo/conversation/html-preview.ts": {"message-content"},
    "apps/mobile/components/web/MediaPreview.vue": {"message-content", "inline-audio"},
    **{path: {"message-content", "message-attachments", "inline-audio"} for path in (
        "packages/demo/browser/local-audio.ts", "apps/desktop/src/features/conversation/InlineAudio.tsx",
        "apps/mobile/components/conversation/InlineAudio.vue", "apps/desktop/src/features/conversation/AttachmentList.tsx",
        "apps/desktop/src/features/conversation/MessageAttachments.tsx", "apps/mobile/components/conversation/MessageAttachments.vue",
    )},
    "apps/mobile/components/conversation/JobCard.vue": {"work-trace", "workspace-interactions", "job-groups"},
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
    "packages/demo/showcase-catalog.ts": {"showcase"},
    "packages/demo/showcase-types.ts": {"showcase"},
    "apps/mobile/components/web/ChatEditor.vue": {"chat", "polish", "ui-detail"},
    "apps/mobile/components/web/ChatFileInput.vue": {"chat", "polish", "message-content"},
    "apps/mobile/components/web/TextInput.vue": {"ui-detail"},
    "apps/mobile/components/web/SheetTransition.vue": {"ui-states", "motion", "ui-detail"},
    "apps/mobile/components/web/AttachmentReader.vue": {"content", "reading", "message-content"},
}
for _path in (
    "packages/demo/conversation/search-sources.ts", "packages/demo/conversation/search-source-reader.ts", "packages/demo/visual/search-sources.css",
    "apps/desktop/src/features/conversation/SearchSources.tsx", "apps/mobile/components/conversation/SearchSources.vue",
    "apps/desktop/src/features/conversation/Chat.tsx", "apps/mobile/components/conversation/ConversationTurn.uvue",
    "apps/desktop/src/features/conversation/ConversationContext.tsx", "apps/mobile/components/conversation/ConversationContext.uvue",
    "packages/demo/conversation/workspace-resources.ts",
):
    FILE_SUITES.setdefault(_path, set()).add("search-sources")
for _path in ("packages/demo/conversation/answer-blocks.ts", "packages/demo/conversation/attachment-grid.ts", "packages/demo/conversation/file-action-menu.ts", "packages/demo/conversation/project-files.ts", "apps/desktop/src/features/conversation/InlineHtml.tsx", "apps/mobile/components/conversation/InlineHtml.vue"):
    FILE_SUITES.setdefault(_path, set()).add("inline-html")
for _path in ("packages/demo/conversation/context.ts", "packages/demo/conversation/file-annotation.ts", "packages/demo/conversation/file-action-menu.ts", "packages/demo/conversation/project-files.ts", "packages/demo/visual/document-cover.css", "packages/demo/visual/project-files.css", "apps/desktop/src/framework/ui-face.ts", "apps/desktop/src/ui/Workspace.tsx", "apps/desktop/src/ui/ConversationActions.tsx", "apps/desktop/src/features/conversation/ConversationPage.tsx", "apps/desktop/src/features/conversation/DocumentCover.tsx", "apps/desktop/src/features/conversation/AnswerContent.tsx", "apps/desktop/src/features/conversation/Chat.module.css", "apps/desktop/src/features/conversation/ConversationFilesDialog.tsx", "apps/mobile/components/Workspace.uvue", "apps/mobile/components/conversation/DocumentCover.vue", "apps/mobile/components/conversation/ConversationFilesDialog.vue", "apps/mobile/components/conversation/ConversationTurn.uvue"):
    FILE_SUITES.setdefault(_path, set()).add("document-cover")
for _path in ("apps/desktop/src/features/conversation/ConversationFilesDialog.tsx", "apps/desktop/src/features/conversation/ConversationFilesDialog.module.css", "apps/desktop/src/features/conversation/useConversationFileActions.ts", "apps/mobile/components/conversation/ConversationFilesDialog.vue"):
    FILE_SUITES.setdefault(_path, set()).add("task-files-dialog")
for _path in ("apps/desktop/src/features/conversation/MessageFile.tsx", "apps/mobile/components/conversation/MessageFile.vue", "packages/demo/visual/upload-progress.css"):
    FILE_SUITES.setdefault(_path, set()).add("message-attachments")
for _path in ("packages/demo/attachments.ts", "packages/demo/conversation/attachment-grid.ts", "packages/demo/conversation/voice-message.ts", "packages/demo/browser/local-audio.ts", "apps/desktop/src/features/conversation/MessageAttachments.tsx", "apps/mobile/components/conversation/MessageAttachments.vue", "apps/desktop/src/features/conversation/VoiceMessage.tsx", "apps/mobile/components/conversation/VoiceMessage.vue"):
    FILE_SUITES.setdefault(_path, set()).add("voice-message")
for _path in ("packages/demo/conversation/answer-link.ts", "packages/demo/conversation/answer-link-reader.ts", "packages/demo/conversation/answer-text.ts", "packages/demo/conversation/answer-blocks.ts", "apps/desktop/src/features/conversation/AnswerLinkCard.tsx", "apps/desktop/src/features/conversation/AnswerLinkWorkspace.tsx", "apps/desktop/src/features/conversation/AnswerContent.tsx", "apps/desktop/src/features/conversation/ConversationLinkRow.tsx", "apps/mobile/components/conversation/AnswerLinkCard.vue", "apps/mobile/components/conversation/AnswerLinkWorkspace.vue", "apps/mobile/components/conversation/ConversationLinkRow.vue", "apps/mobile/components/conversation/ConversationTurn.uvue"):
    FILE_SUITES.setdefault(_path, set()).add("answer-link")
for _path in ("packages/demo/conversation/tool-detail.ts", "packages/demo/browser/file-library.ts", "apps/desktop/src/features/conversation/ConversationFiles.tsx", "apps/desktop/src/features/conversation/ConversationFilesDialog.tsx", "apps/mobile/components/conversation/ConversationFiles.uvue", "apps/mobile/components/conversation/ConversationFilesDialog.vue"):
    FILE_SUITES.setdefault(_path, set()).add("answer-link")
for _path in ("packages/demo/conversation/answer-skill.ts", "packages/demo/conversation/answer-skill-reader.ts", "packages/demo/conversation/answer-text.ts", "packages/demo/conversation/attachment-reader.ts", "packages/demo/conversation/tool-detail.ts", "apps/desktop/src/features/conversation/AnswerSkillActions.tsx", "apps/desktop/src/features/conversation/AnswerSkillCard.tsx", "apps/desktop/src/features/conversation/AnswerContent.tsx", "apps/desktop/src/features/conversation/AttachmentWorkspace.tsx", "apps/desktop/src/features/conversation/tryAnswerSkill.ts", "apps/mobile/components/conversation/AnswerSkillActions.vue", "apps/mobile/components/conversation/AnswerSkillCard.vue", "apps/mobile/components/conversation/FileSkillActions.vue", "apps/mobile/components/conversation/ConversationContext.uvue", "apps/mobile/components/conversation/ConversationTurn.uvue"):
    FILE_SUITES.setdefault(_path, set()).add("answer-skill")
ANSWER_SKILL_TRY_FILES={"packages/demo/browser/composers.ts", "apps/desktop/src/features/conversation/ConversationPage.tsx", "apps/desktop/src/features/conversation/Chat.tsx", "apps/desktop/src/features/conversation/TurnContent.tsx", "apps/mobile/components/Workspace.uvue", "apps/mobile/components/conversation/ConversationPage.uvue", "apps/mobile/components/conversation/Chat.uvue"}
for _path in ("packages/demo/browser/reference-hover.ts", "packages/demo/visual/reference-hover.css", "apps/desktop/src/features/conversation/ReferenceList.tsx", "apps/desktop/src/features/conversation/ReferenceList.module.css", "apps/mobile/components/conversation/ReferenceList.uvue"):
    FILE_SUITES.setdefault(_path, set()).add("message-references")
FEATURE_EXTRA_SUITES={
 "file-brief": {"packages/demo/model.ts", "packages/demo/conversation/file-record.ts", "packages/demo/conversation/file-brief.ts", "packages/demo/visual/file-brief.css", "apps/desktop/src/features/conversation/AttachmentWorkspace.tsx", "apps/desktop/src/features/conversation/FileBrief.tsx", "apps/mobile/components/conversation/ConversationContext.uvue", "apps/mobile/components/web/FileBrief.vue", "scripts/test_file_brief.ts"},
 "file-history": {"apps/desktop/src/features/conversation/AttachmentWorkspace.tsx", "packages/demo/conversation/file-record.ts", "packages/demo/conversation/file-history.ts", "packages/demo/visual/file-history.css", "apps/desktop/src/features/conversation/FileHistory.tsx", "apps/mobile/components/web/FileHistory.vue", "apps/desktop/src/features/conversation/AttachmentMore.tsx", "apps/mobile/components/web/AttachmentMore.vue", "apps/desktop/src/features/conversation/ConversationContext.tsx", "apps/mobile/components/conversation/ConversationContext.uvue", "apps/mobile/components/Workspace.uvue", "scripts/test_file_history.ts"},
 "file-actions": {"apps/desktop/src/features/conversation/AttachmentWorkspace.tsx", "packages/demo/conversation/file-record.ts", "packages/demo/conversation/file-favorite.ts", "packages/demo/conversation/file-actions.ts", "packages/demo/browser/details-menu.ts", "packages/demo/visual/file-actions.css", "apps/desktop/src/features/conversation/AttachmentMore.tsx", "apps/mobile/components/web/AttachmentMore.vue", "apps/desktop/src/features/conversation/ConversationContext.tsx", "apps/mobile/components/conversation/ConversationContext.uvue", "apps/mobile/components/Workspace.uvue"},
 "file-navigator": {"apps/desktop/src/features/conversation/AttachmentWorkspace.tsx", "packages/demo/conversation/file-navigator.ts", "packages/demo/browser/file-navigator.ts", "packages/demo/visual/file-navigator.css", "apps/desktop/src/features/conversation/FileNavigator.tsx", "apps/mobile/components/web/FileNavigator.vue", "apps/desktop/src/features/conversation/ConversationContext.tsx", "apps/mobile/components/conversation/ConversationContext.uvue", "apps/mobile/components/Workspace.uvue"},
 "file-share": {"apps/desktop/src/features/conversation/AttachmentWorkspace.tsx", "packages/demo/browser/radio-group.ts", "packages/demo/conversation/file-share.ts", "packages/demo/visual/file-share.css", "apps/desktop/src/features/conversation/AttachmentShare.tsx", "apps/mobile/components/web/AttachmentShare.vue", "apps/desktop/src/features/conversation/ConversationContext.tsx", "apps/mobile/components/conversation/ConversationContext.uvue", "apps/mobile/components/Workspace.uvue", "apps/desktop/src/framework/ui-face.ts", "scripts/test_file_share.ts"},
 "image-preview": {"packages/demo/browser/image-preview-gestures.ts", "packages/demo/browser/image-preview-gallery.ts", "packages/demo/conversation/image-preview-gallery.ts", "packages/demo/visual/image-preview.css", "apps/desktop/src/features/conversation/ImagePreview.tsx", "apps/desktop/src/features/conversation/AttachmentPreview.tsx", "apps/desktop/src/features/conversation/AttachmentWorkspace.tsx", "apps/mobile/components/conversation/ConversationContext.uvue", "apps/mobile/components/web/AttachmentContent.vue", "apps/mobile/components/web/ImagePreview.vue", "scripts/test_image_gallery.ts"},
 "time-tooltip": {"packages/demo/browser/time-tooltip.ts", "packages/demo/visual/time-tooltip.css", "apps/desktop/src/features/conversation/Chat.tsx", "apps/mobile/components/conversation/Chat.uvue", "apps/mobile/components/conversation/ConversationTurn.uvue"},
 "gpt-image-loading": {"packages/demo/typing.ts", "packages/demo/visual/animations/image_generation_light.json", "packages/demo/visual/animations/image_generation_dark.json", "apps/desktop/src/features/conversation/ImageGeneration.tsx", "apps/desktop/src/features/conversation/ImageGenerationWorkspace.tsx", "apps/desktop/src/features/conversation/ImageLoading.tsx", "apps/mobile/components/conversation/ImageGeneration.vue", "apps/mobile/components/conversation/ImageGenerationWorkspace.vue", "apps/mobile/components/conversation/GeneratedImage.vue", "apps/mobile/components/conversation/ImageLoading.vue"},
 "video-reference": {"packages/demo/conversation/video-reference.ts", "packages/demo/conversation/message-inline.ts", "packages/demo/browser/video-reference.ts", "packages/demo/visual/video-reference.css", "apps/desktop/src/features/conversation/VideoReference.tsx", "apps/desktop/src/features/conversation/InlineMessageReference.tsx", "apps/mobile/components/conversation/VideoReference.vue", "apps/mobile/components/conversation/InlineMessageReference.vue"},
 "fork-workspace": {"packages/demo/conversation/fork-workspace.ts", "packages/demo/conversation/branch.ts", "packages/demo/browser/composers.ts", "packages/demo/visual/fork-workspace.css", "apps/desktop/src/features/conversation/ForkWorkspaceDialog.tsx", "apps/desktop/src/framework/ui-face.ts", "apps/desktop/src/features/conversation/MessageActions.tsx", "apps/desktop/src/features/conversation/ConversationPage.tsx", "apps/desktop/src/features/conversation/Chat.tsx", "apps/desktop/src/features/conversation/Composer.tsx", "apps/mobile/components/conversation/ForkWorkspaceDialog.vue", "apps/mobile/components/conversation/Chat.uvue", "apps/mobile/components/conversation/MessageActions.uvue", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/conversation/ConversationPage.uvue", "apps/mobile/components/Workspace.uvue", "apps/mobile/components/conversation/Composer.uvue"},
 "answer-link-preview": {"packages/demo/conversation/answer-link.ts", "packages/demo/visual/visual.css", "apps/desktop/src/features/conversation/AnswerLinkCard.tsx", "apps/desktop/src/features/conversation/AnswerLinkWorkspace.tsx", "apps/mobile/components/conversation/AnswerLinkCard.vue", "apps/mobile/components/conversation/AnswerLinkWorkspace.vue"},
 "project-instructions": {"packages/demo/conversation/project-instructions.ts", "packages/demo/visual/project-instructions.css", "apps/desktop/src/features/conversation/ProjectInstructionHistory.tsx", "apps/desktop/src/features/conversation/ConversationPage.tsx", "apps/desktop/src/features/conversation/Chat.tsx", "apps/mobile/components/conversation/ProjectInstructionHistory.vue", "apps/mobile/components/conversation/ConversationPage.uvue", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/Workspace.uvue"},
 "inline-quote": {"packages/demo/conversation/message-inline.ts", "packages/demo/conversation/message-inline-render.ts", "packages/demo/conversation/context.ts", "packages/demo/browser/reference-hover.ts", "apps/desktop/src/features/conversation/InlineMessageReference.tsx", "apps/desktop/src/features/conversation/MessageText.tsx", "apps/desktop/src/features/conversation/Chat.tsx", "apps/mobile/components/conversation/InlineMessageReference.vue", "apps/mobile/components/conversation/MessageText.uvue", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/web/MarkdownNodes.vue"},
 "user-plan-attachment": {"packages/demo/attachments.ts", "packages/demo/conversation/attachment-grid.ts", "packages/demo/visual/user-plan-attachment.css", "apps/desktop/src/features/conversation/UserPlanAttachments.tsx", "apps/desktop/src/features/conversation/MessageAttachments.tsx", "apps/desktop/src/features/conversation/Chat.tsx", "apps/mobile/components/conversation/UserPlanAttachments.vue", "apps/mobile/components/conversation/MessageAttachments.vue", "apps/mobile/components/conversation/ConversationTurn.uvue"},
 "image-annotation": {"packages/demo/conversation/message-inline.ts", "packages/demo/conversation/message-inline-render.ts", "packages/demo/browser/reference-hover.ts", "packages/demo/visual/reference-hover.css", "packages/demo/visual/image-annotation.css", "apps/desktop/src/features/conversation/ImageAnnotationReference.tsx", "apps/desktop/src/features/conversation/InlineMessageReference.tsx", "apps/mobile/components/conversation/ImageAnnotationReference.vue", "apps/mobile/components/conversation/InlineMessageReference.vue", "apps/desktop/src/features/conversation/MessageText.tsx", "apps/mobile/components/conversation/MessageText.uvue", "apps/mobile/components/web/MarkdownNodes.vue"},
 "game-template": {"packages/demo/conversation/game-template.ts", "packages/demo/visual/game-template.css", "packages/demo/browser/reference-hover.ts", "packages/demo/visual/reference-hover.css", "apps/desktop/src/features/conversation/GameTemplateReference.tsx", "apps/mobile/components/conversation/GameTemplateReference.vue", "apps/desktop/src/features/conversation/MessageText.tsx", "apps/mobile/components/conversation/MessageText.uvue"},
 "execution-target": {"packages/demo/conversation/execution-target.ts", "packages/demo/visual/execution-target.css", "packages/demo/browser/reference-hover.ts", "packages/demo/visual/reference-hover.css", "apps/desktop/src/features/conversation/ExecutionTargetRequest.tsx", "apps/mobile/components/conversation/ExecutionTargetRequest.vue", "apps/desktop/src/features/conversation/MessageText.tsx", "apps/mobile/components/conversation/MessageText.uvue"},
 "message-inline": {"packages/demo/markdown.ts", "packages/demo/conversation/message-inline.ts", "packages/demo/conversation/message-inline-render.ts", "packages/demo/visual/message-inline.css", "packages/demo/browser/reference-hover.ts", "packages/demo/visual/reference-hover.css", "apps/desktop/src/features/conversation/InlineMessageReference.tsx", "apps/mobile/components/conversation/InlineMessageReference.vue", "apps/desktop/src/features/conversation/MessageText.tsx", "apps/mobile/components/conversation/MessageText.uvue", "apps/mobile/components/web/MarkdownNodes.vue"},
 "video-settings": {"packages/demo/conversation/video-settings.ts", "packages/demo/visual/video-settings.css", "apps/desktop/src/features/conversation/VideoSettings.tsx", "apps/mobile/components/conversation/VideoSettings.vue", "apps/desktop/src/features/conversation/MessageText.tsx", "apps/mobile/components/conversation/MessageText.uvue"},
 "inline-session": {"packages/demo/conversation/message-inline.ts", "packages/demo/conversation/message-inline-render.ts", "apps/desktop/src/features/conversation/InlineMessageReference.tsx", "apps/desktop/src/features/conversation/MessageText.tsx", "apps/desktop/src/features/conversation/ConversationPage.tsx", "apps/mobile/components/conversation/InlineMessageReference.vue", "apps/mobile/components/conversation/MessageText.uvue", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/web/MarkdownNodes.vue", "apps/mobile/components/Workspace.uvue"},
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

for path in ("packages/demo/artifacts/expense-demo.ts", "packages/demo/mock/recorded-expense-conversation.ts", "packages/demo/mock/expense-replay.ts", "packages/demo/conversation/project-code.ts", "packages/demo/mock/recorded-expense-tool.ts", "packages/demo/mock/recorded-expense-job.ts", "packages/demo/conversation/job-detail.ts", "packages/demo/conversation/question-preview.ts", "packages/demo/conversation/workspace-resources.ts", "apps/desktop/src/features/artifacts/ExpenseDemo.tsx", "apps/mobile/components/artifacts/ExpenseDemo.vue", "apps/desktop/src/features/conversation/JobDetail.tsx", "apps/mobile/components/conversation/JobDetail.uvue", "apps/desktop/src/features/conversation/ProjectCodeWorkspace.tsx", "apps/mobile/components/conversation/ProjectCodeWorkspace.vue", "apps/desktop/src/features/conversation/QuestionCard.tsx", "apps/mobile/components/conversation/QuestionCard.uvue"):
    FILE_SUITES.setdefault(path,set()).add("expense-components")
for path in ("packages/demo/mock/expense-replay.ts", "packages/demo/conversation/project-code.ts", "apps/desktop/src/features/conversation/Composer.tsx", "apps/mobile/components/conversation/Composer.uvue", "scripts/verify_expense_replay.py"):
    FILE_SUITES.setdefault(path,set()).add("expense-replay")
for path in ("packages/demo/mock/expense-replay.ts", "packages/demo/mock/recorded-expense-conversation.ts", "scripts/fixtures/expense-checkpoint.ts", "scripts/fixtures/render-expense-checkpoint.mjs", "scripts/verify_expense_checkpoint.py"):
    FILE_SUITES.setdefault(path,set()).add("expense-checkpoint")
for path in ("packages/demo/mock/recorded-expense-conversation.ts", "scripts/fixtures/expense-checkpoint.ts", "scripts/fixtures/render-expense-checkpoint.mjs"):
    FILE_SUITES.setdefault(path,set()).add("expense-workbench")
FILE_SUITES.setdefault("apps/mobile/components/conversation/QuestionPreview.uvue",set()).add("expense-components")
FILE_SUITES.setdefault("packages/demo/mock/recorded-expense-plan.ts",set()).update({"expense-components","expense-preview","expense-checkpoint"})
for path in ("apps/desktop/src/features/conversation/ToolDetail.tsx", "apps/mobile/components/conversation/ToolDetail.uvue"):
    FILE_SUITES.setdefault(path,set()).update({"expense-components","expense-replay"})
for path in ("packages/demo/conversation/question.ts", "apps/desktop/src/features/conversation/QuestionDocument.tsx", "apps/mobile/components/conversation/QuestionDocument.uvue"):
    FILE_SUITES.setdefault(path,set()).update({"expense-components","workspace-interactions"})
for path in ("packages/demo/browser/question-drafts.ts", "apps/mobile/components/web/TextArea.vue"):
    FILE_SUITES.setdefault(path,set()).add("expense-components")
for path in ("packages/demo/conversation/answer-text.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "packages/demo/conversation/message-text.ts", "packages/demo/conversation/attempts.ts", "packages/demo/composer.ts"):
    FILE_SUITES.setdefault(path,set()).add("answer-errors")
for path in ("packages/demo/artifacts/project-admin.ts", "apps/desktop/src/features/artifacts/ProjectAdminWorkspace.tsx", "apps/desktop/src/features/artifacts/ProjectAdminWorkspace.module.css", "apps/mobile/components/artifacts/ProjectAdminWorkspace.vue", "apps/desktop/src/features/artifacts/ProjectVersionHistory.tsx", "apps/desktop/src/features/artifacts/ProjectVersionHistory.module.css", "apps/mobile/components/artifacts/ProjectVersionHistory.vue", "apps/desktop/src/features/artifacts/ArtifactWorkspace.tsx", "apps/mobile/components/artifacts/ArtifactWorkspace.uvue", "apps/desktop/src/features/artifacts/DevelopmentToolbar.tsx", "apps/mobile/components/artifacts/DevelopmentToolbar.uvue", "packages/demo/artifacts/expense-demo.ts", "packages/demo/artifacts/content.ts", "packages/demo/artifacts/view-state.ts", "packages/demo/mock/recorded-expense-conversation.ts", "packages/demo/mock/expense-replay.ts", "packages/demo/conversation/project-code.ts", "packages/demo/mock/recorded-expense-tool.ts", "apps/desktop/src/features/conversation/ProjectCodeWorkspace.tsx", "apps/mobile/components/conversation/ProjectCodeWorkspace.vue", "apps/desktop/src/features/artifacts/DevelopmentWorkspace.tsx", "apps/mobile/components/artifacts/DevelopmentWorkspace.uvue", "apps/desktop/src/features/artifacts/ExpenseDemo.tsx", "apps/desktop/src/features/artifacts/ContentDiff.tsx", "apps/mobile/components/artifacts/ExpenseDemo.vue", "apps/mobile/components/web/ContentDiff.vue", "packages/demo/development.ts"):
    FILE_SUITES.setdefault(path,set()).add("expense-preview")

MODEL_FILES = {"packages/demo/model.ts", "packages/demo/seed.ts"}
# Conversation polish shares rendering and lifecycle contracts across both clients.
for path in ("packages/demo/artifacts/presentation.ts", "apps/desktop/src/features/artifacts/TaskResult.tsx", "apps/mobile/components/artifacts/TaskResult.uvue", "apps/desktop/src/features/conversation/MessageActions.tsx", "apps/mobile/components/conversation/MessageActions.uvue", "apps/desktop/src/features/conversation/TurnContent.tsx"):
    FILE_SUITES.setdefault(path,set()).update({"chat","work-trace","conversation-tools"})

for path in ("packages/demo/conversation/question.ts", "apps/desktop/src/features/conversation/QuestionCard.tsx", "apps/desktop/src/features/conversation/Composer.tsx", "apps/mobile/components/conversation/QuestionCard.uvue", "apps/mobile/components/conversation/Composer.uvue", "apps/mobile/composables/useConversationController.ts"):
    FILE_SUITES.setdefault(path,set()).add("approval")
for path in ("apps/desktop/src/features/conversation/WorkTrace.tsx", "apps/mobile/components/conversation/WorkTrace.uvue"):
    FILE_SUITES.setdefault(path,set()).update({"job-groups", "skill-tool", "connector-inspection", "resource-access", "trace-status", "media-generation"})
for path in ("packages/demo/conversation/job-panel.ts", "packages/demo/browser/job-panel-focus.ts", "apps/desktop/src/features/conversation/JobPanelList.tsx", "apps/desktop/src/features/conversation/JobPanelSummary.tsx", "apps/mobile/components/conversation/JobPanelList.vue", "apps/mobile/components/conversation/JobPanelSummary.vue"):
    FILE_SUITES.setdefault(path,set()).update({"workflow-cards", "job-groups", "workspace-interactions"})
for path in ("packages/demo/conversation/media-generation.ts", "packages/demo/conversation/image-generation.ts", "packages/demo/browser/image-canvas.ts", "packages/demo/browser/image-canvas-layout.ts", "packages/demo/browser/image-canvas-comments.ts", "packages/demo/browser/image-canvas-clipboard.ts", "packages/demo/browser/image-canvas-settings.ts", "packages/demo/browser/image-canvas-preview.ts", "packages/demo/visual/image-canvas.css", "apps/desktop/src/features/conversation/MediaGeneration.tsx", "apps/desktop/src/features/conversation/ImageGeneration.tsx", "apps/desktop/src/features/conversation/ImageGenerationWorkspace.tsx", "apps/mobile/components/conversation/MediaGeneration.vue", "apps/mobile/components/conversation/ImageGeneration.vue", "apps/mobile/components/conversation/ImageGenerationWorkspace.vue", "apps/mobile/components/conversation/GeneratedImage.vue"):
    FILE_SUITES.setdefault(path,set()).update({"media-generation", "media-canvas-tablet", "media-canvas-states"})
for path in ("packages/demo/conversation/image-generation.ts", "packages/demo/browser/image-canvas.ts", "packages/demo/browser/image-canvas-generator.ts", "packages/demo/browser/image-canvas-snapping.ts", "packages/demo/visual/image-canvas.css", "apps/desktop/src/features/conversation/ImageGenerationWorkspace.tsx", "apps/mobile/components/conversation/ImageGenerationWorkspace.vue"):
    FILE_SUITES.setdefault(path,set()).add("media-canvas-generator")
FILE_SUITES.setdefault("apps/desktop/src/ui/Workspace.tsx",set()).add("media-generation")
FILE_SUITES.setdefault("packages/demo/browser/image-canvas-snapping.ts",set()).add("media-generation")
for path in ("packages/demo/browser/image-canvas-snapping.ts", "packages/demo/browser/image-canvas.ts", "packages/demo/visual/image-canvas.css"):
    FILE_SUITES.setdefault(path,set()).add("media-canvas-snapping")
for path in ("packages/demo/browser/image-canvas-tools.ts", "packages/demo/browser/image-canvas-upscale.ts", "packages/demo/browser/image-canvas-archive.ts", "packages/demo/browser/image-canvas-text.ts", "packages/demo/conversation/image-text.ts"):
    FILE_SUITES.setdefault(path,set()).update({"media-generation", "media-canvas-generator", "media-canvas-snapping"})
for path in ("packages/demo/browser/image-canvas.ts", "packages/demo/browser/image-canvas-tools.ts", "packages/demo/browser/image-canvas-text.ts", "packages/demo/conversation/image-text.ts", "packages/demo/conversation/image-generation.ts", "packages/demo/visual/image-canvas.css"):
    FILE_SUITES.setdefault(path,set()).add("media-canvas-text")
for path in ("packages/demo/conversation/presentation.ts", "packages/demo/conversation/context.ts", "packages/demo/visual/fork-website.css", "apps/desktop/src/features/conversation/ForkWebsiteDialog.tsx", "apps/desktop/src/features/conversation/MessageActions.tsx", "apps/desktop/src/features/conversation/Chat.tsx", "apps/desktop/src/features/conversation/ConversationPage.tsx", "apps/desktop/src/features/artifacts/DevelopmentToolbar.tsx", "apps/desktop/src/features/artifacts/DevelopmentWorkspace.tsx", "apps/desktop/src/features/artifacts/ProjectAdminWorkspace.tsx", "apps/mobile/components/conversation/ForkWebsiteDialog.vue", "apps/mobile/components/conversation/MessageActions.uvue", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/Workspace.uvue", "apps/mobile/components/artifacts/DevelopmentToolbar.uvue", "apps/mobile/components/artifacts/DevelopmentWorkspace.uvue", "apps/mobile/components/artifacts/ProjectAdminWorkspace.vue"):
    FILE_SUITES.setdefault(path,set()).add("fork-website")
FILE_SUITES.setdefault("apps/mobile/components/Workspace.uvue",set()).add("media-canvas-tablet")
for path in ("apps/desktop/src/features/conversation/NewTaskSuggestion.tsx", "apps/mobile/components/conversation/NewTaskSuggestion.vue"):
    FILE_SUITES.setdefault(path,set()).add("new-task-suggestion")
for path in ("packages/demo/conversation/question.ts", "apps/desktop/src/features/conversation/QueueCard.tsx", "apps/mobile/components/conversation/QueueCard.vue"):
    FILE_SUITES.setdefault(path,set()).add("queue-card")
for path in ("apps/desktop/src/features/conversation/ToolDetail.tsx", "apps/mobile/components/conversation/ToolDetail.uvue"):
    FILE_SUITES.setdefault(path,set()).add("skill-tool")
for path in ("packages/demo/conversation/integration-read.ts", "apps/desktop/src/features/conversation/IntegrationRead.tsx", "apps/mobile/components/conversation/IntegrationRead.vue", "apps/desktop/src/features/conversation/ToolDetail.tsx", "apps/mobile/components/conversation/ToolDetail.uvue", "apps/desktop/src/features/conversation/WorkTrace.tsx", "apps/mobile/components/conversation/WorkTrace.uvue"):
    FILE_SUITES.setdefault(path,set()).add("integration-read")
for path in ("packages/demo/conversation/question.ts", "packages/demo/browser/question-drafts.ts", "apps/desktop/src/features/conversation/SecretRequestCard.tsx", "apps/mobile/components/conversation/SecretRequestCard.vue", "apps/desktop/src/features/conversation/QuestionCard.tsx", "apps/mobile/components/conversation/QuestionCard.uvue", "apps/mobile/composables/useConversationController.ts"):
    FILE_SUITES.setdefault(path,set()).add("secret-request")
for path in ("packages/demo/conversation/email-drafts.ts", "apps/desktop/src/features/conversation/EmailDrafts.tsx", "apps/mobile/components/conversation/EmailDraft.vue", "apps/mobile/components/conversation/EmailDrafts.vue", "apps/desktop/src/features/conversation/WorkTrace.tsx", "apps/mobile/components/conversation/WorkTrace.uvue"):
    FILE_SUITES.setdefault(path,set()).add("email-drafts")
for path in ("packages/demo/conversation/calendar-cards.ts", "packages/demo/conversation/work-card-action.ts", "apps/desktop/src/features/conversation/CalendarCards.tsx", "apps/desktop/src/features/conversation/CalendarSearch.tsx", "packages/demo/visual/calendar-search.css", "apps/mobile/components/conversation/CalendarCard.vue", "apps/mobile/components/conversation/CalendarCards.vue", "apps/mobile/components/conversation/CalendarRepeat.vue", "apps/desktop/src/features/conversation/WorkTrace.tsx", "apps/mobile/components/conversation/WorkTrace.uvue"):
    FILE_SUITES.setdefault(path,set()).update({"calendar-cards", "email-drafts"})
for path in ("packages/demo/conversation/memory-update.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/ConversationContent.tsx", "apps/mobile/components/conversation/ConversationContent.uvue", "apps/desktop/src/features/conversation/MemoryUpdate.tsx", "apps/mobile/components/conversation/MemoryUpdate.vue"):
    FILE_SUITES.setdefault(path,set()).add("memory-update")
for path in ("packages/demo/conversation/question.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/QuestionCard.tsx", "apps/mobile/components/conversation/QuestionCard.uvue", "apps/desktop/src/features/conversation/ConversationContent.tsx", "apps/mobile/components/conversation/ConversationContent.uvue", "apps/desktop/src/features/conversation/DataControlCard.tsx", "apps/mobile/components/conversation/DataControlCard.vue"):
    FILE_SUITES.setdefault(path,set()).add("data-control")
for path in ("packages/demo/conversation/question.ts", "packages/demo/browser/details-menu.ts", "apps/desktop/src/features/conversation/QuestionCard.tsx", "apps/mobile/components/conversation/QuestionCard.uvue", "apps/desktop/src/features/conversation/TouchpointCard.tsx", "apps/mobile/components/conversation/TouchpointCard.vue"):
    FILE_SUITES.setdefault(path,set()).add("touchpoint")
for path in ("packages/demo/conversation/slides.ts", "packages/demo/conversation/slides-view.ts", "packages/demo/conversation/structured-slide.ts", "packages/demo/conversation/structured-slide-render.ts", "packages/demo/conversation/structured-chart.ts", "packages/demo/browser/slide-html-preview.ts", "packages/demo/browser/slides-presenter.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/work-trace.ts", "packages/demo/conversation/tool-detail.ts", "apps/desktop/src/features/conversation/SlidesCard.tsx", "apps/desktop/src/features/conversation/SlidesPreview.tsx", "apps/desktop/src/features/conversation/SlidesPresentation.tsx", "apps/desktop/src/features/conversation/SlideSurface.tsx", "apps/desktop/src/features/conversation/HtmlSlidePreview.tsx", "apps/desktop/src/features/conversation/ToolDetail.tsx", "apps/mobile/components/conversation/SlidesCard.vue", "apps/mobile/components/conversation/SlidesPreview.vue", "apps/mobile/components/conversation/SlidesPresentation.vue", "apps/mobile/components/conversation/SlideSurface.vue", "apps/mobile/components/conversation/StructuredSlidePreview.vue", "apps/mobile/components/conversation/HtmlSlidePreview.vue", "apps/mobile/components/conversation/ToolDetail.uvue"):
    FILE_SUITES.setdefault(path,set()).add("slides")
for path in ("packages/demo/conversation/slide-edit.ts", "packages/demo/conversation/slide-chart-data.ts", "packages/demo/conversation/slide-crop-geometry.ts", "packages/demo/conversation/slide-table-format.ts", "packages/demo/conversation/slide-table-dimensions.ts", "packages/demo/conversation/slide-table-layout.ts", "packages/demo/browser/slide-editor.ts", "packages/demo/browser/slide-context-menu.ts", "packages/demo/browser/slide-text-toolbar.ts", "packages/demo/browser/slide-shape-toolbar.ts", "packages/demo/browser/slide-chart-toolbar.ts", "packages/demo/browser/slide-chart-dialog.ts", "packages/demo/browser/slide-image-crop.ts", "packages/demo/browser/slide-image-toolbar.ts", "packages/demo/browser/slide-table-toolbar.ts", "packages/demo/browser/slide-cell-toolbar.ts", "packages/demo/browser/slide-color-picker.ts", "packages/demo/visual/slide-editor.css", "apps/desktop/src/features/conversation/SlideEditor.tsx", "apps/mobile/components/conversation/SlideEditor.vue"):
    FILE_SUITES.setdefault(path,set()).add("slides")
FILE_SUITES.setdefault("packages/demo/conversation/slide-snap.ts",set()).add("slides")
FILE_SUITES.setdefault("packages/demo/browser/slide-stream.ts",set()).add("slides")
for path in ("packages/demo/visual/file-type-icon.css", "apps/desktop/src/features/conversation/FileTypeIcon.tsx", "apps/mobile/components/conversation/FileTypeIcon.vue"):
    FILE_SUITES.setdefault(path,set()).add("work-trace")
for path in ("packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "packages/demo/conversation/text-stream.ts", "packages/demo/visual/visual.css", "apps/desktop/src/features/conversation/ThoughtProcess.tsx", "apps/desktop/src/features/conversation/TurnContent.tsx", "apps/mobile/components/conversation/ThoughtProcess.vue", "apps/mobile/components/conversation/ConversationTurn.uvue"):
    FILE_SUITES.setdefault(path,set()).add("thought")
for path in ("packages/demo/conversation/branch.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/Chat.tsx", "apps/desktop/src/features/conversation/TurnContent.tsx", "apps/desktop/src/features/conversation/BranchOrigin.tsx", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/conversation/BranchOrigin.vue"):
    FILE_SUITES.setdefault(path,set()).add("fork-event")
for path in ("packages/demo/conversation/markdown-write.ts", "packages/demo/conversation/work-trace.ts", "packages/demo/conversation/content-stream.ts", "apps/desktop/src/features/conversation/MarkdownWriteCard.tsx", "apps/desktop/src/features/conversation/WorkTrace.tsx", "apps/mobile/components/conversation/MarkdownWriteCard.vue", "apps/mobile/components/conversation/WorkTrace.uvue"):
    FILE_SUITES.setdefault(path,set()).add("markdown-write")
for path in ("packages/demo/markdown.ts", "packages/demo/conversation/plan-card.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/work-trace.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/browser/download.ts", "packages/demo/browser/chat-editor.ts", "apps/desktop/src/features/conversation/PlanEditor.tsx", "apps/desktop/src/features/conversation/PlanCard.tsx", "apps/desktop/src/features/conversation/ToolDetail.tsx", "apps/desktop/src/features/conversation/ConversationContext.tsx", "apps/mobile/components/conversation/PlanEditor.vue", "apps/mobile/components/conversation/PlanCard.vue", "apps/mobile/components/conversation/ToolDetail.uvue", "apps/mobile/components/conversation/ConversationContext.uvue"):
    FILE_SUITES.setdefault(path,set()).add("plan-card")
for path in ("packages/demo/browser/chat-editor.ts", "apps/desktop/src/features/conversation/ChatEditor.tsx", "apps/mobile/components/web/ChatEditor.vue"):
    FILE_SUITES.setdefault(path,set()).add("chat-editor")
for path in ("packages/demo/conversation/scheduled-task.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/work-trace.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/ScheduledTask.tsx", "apps/desktop/src/features/conversation/TurnContent.tsx", "apps/desktop/src/features/conversation/WorkTrace.tsx", "apps/desktop/src/features/conversation/ToolDetail.tsx", "apps/mobile/components/conversation/ScheduledTask.vue", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/conversation/WorkTrace.uvue", "apps/mobile/components/conversation/ToolDetail.uvue"):
    FILE_SUITES.setdefault(path,set()).add("scheduled-task")
for path in ("packages/demo/conversation/payment-request.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/PaymentRequest.tsx", "apps/desktop/src/features/conversation/TurnContent.tsx", "apps/mobile/components/conversation/PaymentRequest.vue", "apps/mobile/components/conversation/ConversationTurn.uvue"):
    FILE_SUITES.setdefault(path,set()).add("payment-request")
for path in ("packages/demo/attachments.ts", "packages/demo/browser/files.ts", "packages/demo/browser/local-files.ts", "packages/demo/browser/archive-preview.ts", "packages/demo/browser/office-preview.ts", "packages/demo/browser/office-state.ts", "apps/desktop/src/features/conversation/OfficePreview.tsx", "apps/desktop/src/features/conversation/OfficePresenter.tsx", "apps/desktop/src/features/conversation/AttachmentPreview.tsx", "apps/desktop/src/features/conversation/AttachmentWorkspace.tsx", "apps/mobile/components/web/OfficePreview.vue", "apps/mobile/components/web/OfficePresenterMenu.vue", "apps/mobile/components/web/OfficePresentation.vue", "apps/mobile/components/web/AttachmentContent.vue", "apps/mobile/components/web/AttachmentReader.vue", "apps/mobile/components/conversation/ConversationContext.uvue"):
    FILE_SUITES.setdefault(path,set()).add("office-preview")
for path in ("packages/demo/attachments.ts", "packages/demo/browser/files.ts", "packages/demo/browser/local-files.ts", "packages/demo/browser/archive-preview.ts", "packages/demo/browser/archive-tree.ts", "packages/demo/browser/zip-native.d.ts", "apps/desktop/src/features/conversation/ArchivePreview.tsx", "apps/desktop/src/features/conversation/AttachmentPreview.tsx", "apps/mobile/components/web/ArchivePreview.vue", "apps/mobile/components/web/AttachmentContent.vue"):
    FILE_SUITES.setdefault(path,set()).add("archive-preview")
for path in ("packages/demo/attachments.ts", "packages/demo/browser/local-files.ts", "packages/demo/browser/pdf-preview.ts", "packages/demo/pdf-assets.d.ts", "apps/desktop/src/features/conversation/PdfPreview.tsx", "apps/desktop/src/features/conversation/AttachmentPreview.tsx", "apps/desktop/src/features/conversation/AttachmentWorkspace.tsx", "apps/mobile/components/web/PdfPreview.vue", "apps/mobile/components/web/PdfPagination.vue", "apps/mobile/components/web/AttachmentContent.vue", "apps/mobile/components/web/AttachmentReader.vue", "apps/mobile/components/conversation/ConversationContext.uvue"):
    FILE_SUITES.setdefault(path,set()).add("pdf-preview")
for path in ("packages/demo/local-image.ts", "packages/demo/conversation/feature-plan.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/work-trace.ts", "apps/desktop/src/features/conversation/FeaturePlan.tsx", "apps/desktop/src/features/conversation/WorkTrace.tsx", "apps/mobile/components/conversation/FeaturePlan.vue", "apps/mobile/components/conversation/WorkTrace.uvue"):
    FILE_SUITES.setdefault(path,set()).add("feature-plan")
for path in ("packages/demo/conversation/workflow.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/WorkflowCards.tsx", "apps/desktop/src/features/conversation/WorkflowConfirmation.tsx", "apps/desktop/src/features/conversation/JobCard.tsx", "apps/desktop/src/features/conversation/TurnContent.tsx", "apps/mobile/components/conversation/JobCard.vue", "apps/mobile/components/conversation/WorkflowConfirmation.vue", "apps/mobile/components/conversation/WorkflowDelivery.vue", "apps/mobile/components/conversation/ConversationTurn.uvue"):
    FILE_SUITES.setdefault(path,set()).add("workflow-cards")
for path in ("packages/demo/conversation/job-status.ts", "packages/demo/conversation/job-detail.ts", "packages/demo/browser/job-assignment.ts", "apps/desktop/src/features/conversation/JobCard.tsx", "apps/desktop/src/features/conversation/JobStatusIcon.tsx", "apps/desktop/src/features/conversation/JobDetail.tsx", "apps/desktop/src/features/conversation/ConversationContext.tsx", "apps/desktop/src/features/conversation/WorkspaceResources.tsx", "apps/mobile/components/conversation/JobStatusIcon.vue", "apps/mobile/components/conversation/JobOutput.vue", "apps/mobile/components/conversation/JobDetail.uvue", "apps/mobile/components/conversation/ConversationContext.uvue"):
    FILE_SUITES.setdefault(path,set()).update({"job-groups", "expense-components"})
for path in ("packages/demo/conversation/work-card-action.ts", "apps/desktop/src/features/conversation/JobGroupDetail.tsx", "apps/mobile/components/conversation/JobGroupDetail.vue"):
    FILE_SUITES.setdefault(path,set()).add("job-groups")
for path in ("packages/demo/conversation/interaction-request.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/InteractionRequest.tsx", "apps/desktop/src/features/conversation/TurnContent.tsx", "apps/mobile/components/conversation/InteractionRequest.vue", "apps/mobile/components/conversation/ConversationTurn.uvue"):
    FILE_SUITES.setdefault(path,set()).add("interaction-cards")
for path in ("packages/demo/conversation/service-notice.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/ServiceNotice.tsx", "apps/desktop/src/features/conversation/TurnContent.tsx", "apps/mobile/components/conversation/ServiceNotice.vue", "apps/mobile/components/conversation/ConversationTurn.uvue"):
    FILE_SUITES.setdefault(path,set()).add("service-notices")
for path in ("packages/demo/conversation/client-authorization.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/ClientAuthorization.tsx", "apps/desktop/src/features/conversation/TurnContent.tsx", "apps/mobile/components/conversation/ClientAuthorization.vue", "apps/mobile/components/conversation/ConversationTurn.uvue"):
    FILE_SUITES.setdefault(path,set()).add("client-auth")
for path in ("packages/demo/conversation/meeting-record.ts", "packages/demo/browser/meeting-waveform.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/content-stream.ts", "apps/desktop/src/features/conversation/MeetingRecord.tsx", "apps/desktop/src/features/conversation/MeetingWaveform.tsx", "apps/desktop/src/features/conversation/Chat.tsx", "apps/mobile/components/conversation/MeetingRecord.vue", "apps/mobile/components/conversation/MeetingWaveform.vue", "apps/mobile/components/conversation/ConversationTurn.uvue"):
    FILE_SUITES.setdefault(path,set()).add("meeting-record")
for path in ("packages/demo/conversation/shopify-delete.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/work-trace.ts", "apps/desktop/src/features/conversation/ShopifyDelete.tsx", "apps/desktop/src/features/conversation/WorkTrace.tsx", "apps/mobile/components/conversation/ShopifyDelete.vue", "apps/mobile/components/conversation/WorkTrace.uvue"):
    FILE_SUITES.setdefault(path,set()).add("shopify-delete")
for path in ("packages/demo/conversation/video-approval.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/VideoRequest.tsx", "apps/desktop/src/features/conversation/TurnContent.tsx", "apps/mobile/components/conversation/VideoRequest.vue", "apps/mobile/components/conversation/ConversationTurn.uvue"):
    FILE_SUITES.setdefault(path,set()).add("video-approval")
for path in ("packages/demo/conversation/session-events.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/SessionEvent.tsx", "apps/desktop/src/features/conversation/TurnContent.tsx", "apps/mobile/components/conversation/SessionEvent.vue", "apps/mobile/components/conversation/ConversationTurn.uvue"):
    FILE_SUITES.setdefault(path,set()).add("session-events")
for path in ("packages/demo/conversation/config-suggestion.ts", "packages/demo/conversation/config-diff.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/ConfigSuggestion.tsx", "apps/desktop/src/features/conversation/TurnContent.tsx", "apps/mobile/components/conversation/ConfigSuggestion.vue", "apps/mobile/components/conversation/ConversationTurn.uvue"):
    FILE_SUITES.setdefault(path,set()).add("config-suggestion")
for path in ("packages/demo/conversation/browser-choice.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/work-trace.ts", "apps/desktop/src/features/conversation/BrowserChoice.tsx", "apps/desktop/src/features/conversation/WorkTrace.tsx", "apps/mobile/components/conversation/BrowserChoice.vue", "apps/mobile/components/conversation/WorkTrace.uvue"):
    FILE_SUITES.setdefault(path,set()).add("browser-choice")
for path in ("packages/demo/conversation/addon-card.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/work-trace.ts", "packages/demo/conversation/presentation.ts", "packages/demo/conversation/tool-detail.ts", "apps/desktop/src/features/conversation/AddonCard.tsx", "apps/desktop/src/features/conversation/WorkTrace.tsx", "apps/desktop/src/features/conversation/TurnContent.tsx", "apps/desktop/src/features/conversation/ToolDetail.tsx", "apps/mobile/components/conversation/AddonCard.vue", "apps/mobile/components/conversation/WorkTrace.uvue", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/conversation/ToolDetail.uvue"):
    FILE_SUITES.setdefault(path,set()).add("addon-card")
for path in ("packages/demo/conversation/quality-advice.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/work-trace.ts", "apps/desktop/src/features/conversation/QualityAdvice.tsx", "apps/desktop/src/features/conversation/WorkTrace.tsx", "apps/mobile/components/conversation/QualityAdvice.vue", "apps/mobile/components/conversation/WorkTrace.uvue"):
    FILE_SUITES.setdefault(path,set()).add("quality-advice")
for path in ("packages/demo/conversation/browser-suggestion.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/BrowserSuggestion.tsx", "apps/desktop/src/features/conversation/TurnContent.tsx", "apps/mobile/components/conversation/BrowserSuggestion.vue", "apps/mobile/components/conversation/ConversationTurn.uvue"):
    FILE_SUITES.setdefault(path,set()).add("browser-suggestion")
for path in ("packages/demo/conversation/social-search.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/work-trace.ts", "apps/desktop/src/features/conversation/SocialSearch.tsx", "apps/desktop/src/features/conversation/WorkTrace.tsx", "apps/mobile/components/conversation/SocialSearch.vue", "apps/mobile/components/conversation/WorkTrace.uvue"):
    FILE_SUITES.setdefault(path,set()).add("social-search")
for path in ("packages/demo/conversation/social-post.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/work-trace.ts", "apps/desktop/src/features/conversation/SocialPost.tsx", "apps/desktop/src/features/conversation/WorkTrace.tsx", "apps/mobile/components/conversation/SocialPost.vue", "apps/mobile/components/conversation/WorkTrace.uvue"):
    FILE_SUITES.setdefault(path,set()).add("social-post")
for path in ("packages/demo/conversation/marketing.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/work-trace.ts", "apps/desktop/src/features/conversation/MarketingCard.tsx", "apps/desktop/src/features/conversation/WorkTrace.tsx", "apps/mobile/components/conversation/MarketingCard.vue", "apps/mobile/components/conversation/WorkTrace.uvue"):
    FILE_SUITES.setdefault(path,set()).add("marketing")
for path in ("packages/demo/conversation/marketing-mode.ts", "packages/demo/browser/marketing-countdown.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/MarketingMode.tsx", "apps/desktop/src/features/conversation/TurnContent.tsx", "apps/mobile/components/conversation/MarketingMode.vue", "apps/mobile/components/conversation/ConversationTurn.uvue"):
    FILE_SUITES.setdefault(path,set()).add("marketing-mode")
for path in ("packages/demo/conversation/project-card.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/WorkTrace.tsx", "apps/desktop/src/features/conversation/TurnContent.tsx", "apps/mobile/components/conversation/WorkTrace.uvue", "apps/mobile/components/conversation/ConversationTurn.uvue"):
    FILE_SUITES.setdefault(path,set()).add("project-card")
WEBSITE_SUGGESTION_FILES={"packages/demo/conversation/reply-create.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/WebsiteSuggestion.tsx", "apps/desktop/src/features/conversation/Chat.tsx", "apps/desktop/src/features/conversation/ConversationPage.tsx", "apps/mobile/components/conversation/WebsiteSuggestion.vue", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/conversation/Chat.uvue", "apps/mobile/components/conversation/ConversationPage.uvue", "apps/mobile/components/Workspace.uvue"}
LATEX_PREVIEW_FILES={"packages/demo/attachments.ts", "packages/demo/conversation/latex-preview.ts", "apps/desktop/src/features/conversation/LatexPreview.tsx", "apps/desktop/src/features/conversation/AttachmentPreview.tsx", "apps/mobile/components/web/LatexPreview.vue", "apps/mobile/components/web/AttachmentContent.vue"}
REPLY_CREATE_FILES={"packages/demo/conversation/reply-create.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/ReplyCreate.tsx", "apps/desktop/src/features/conversation/Chat.tsx", "apps/desktop/src/features/conversation/ConversationPage.tsx", "apps/mobile/components/conversation/ReplyCreate.vue", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/conversation/Chat.uvue", "apps/mobile/components/conversation/ConversationPage.uvue", "apps/mobile/components/Workspace.uvue"}
RESPONSE_FEEDBACK_FILES={"packages/demo/conversation/response-feedback.ts", "packages/demo/conversation/attempts.ts", "apps/desktop/src/features/conversation/MessageActions.tsx", "apps/desktop/src/features/conversation/Chat.tsx", "apps/desktop/src/features/conversation/ConversationPage.tsx", "apps/desktop/src/framework/ui-face.ts", "apps/mobile/components/conversation/MessageActions.uvue", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/conversation/Chat.uvue", "apps/mobile/components/conversation/ConversationPage.uvue", "apps/mobile/components/Workspace.uvue"}
PROJECT_INTEGRATION_FILES={"packages/demo/conversation/project-integration.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/work-trace.ts", "packages/demo/conversation/work-card-action.ts", "packages/demo/conversation/tool-detail.ts", "packages/demo/conversation/workspace-resources.ts", "apps/desktop/src/features/conversation/ProjectIntegration.tsx", "apps/desktop/src/features/conversation/ProjectIntegrationDetail.tsx", "apps/desktop/src/features/conversation/ToolDetail.tsx", "apps/desktop/src/features/conversation/WorkTrace.tsx", "apps/mobile/components/conversation/ProjectIntegration.vue", "apps/mobile/components/conversation/ProjectIntegrationDetail.vue", "apps/mobile/components/conversation/ToolDetail.uvue", "apps/mobile/components/conversation/WorkTrace.uvue"}
MOBILE_PROJECT_FILES={"packages/demo/local-image.ts", "packages/demo/conversation/project-delivery.ts", "packages/demo/conversation/web-publish.ts", "packages/demo/conversation/presentation.ts", "packages/demo/mock/recorded-expense-conversation.ts", "apps/desktop/src/features/conversation/ProjectDeliveryCard.tsx", "apps/desktop/src/features/conversation/WebPublishPanel.tsx", "apps/desktop/src/features/conversation/ConversationContent.tsx", "apps/desktop/src/features/conversation/ConversationPage.tsx", "apps/desktop/src/framework/ui-face.ts", "apps/mobile/components/conversation/ProjectDeliveryCard.vue", "apps/mobile/components/conversation/WebPublishPanel.vue", "apps/mobile/components/conversation/ConversationContent.uvue", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/conversation/Chat.uvue", "apps/mobile/components/conversation/ConversationPage.uvue", "apps/mobile/components/Workspace.uvue"}
MOBILE_PROJECT_FILES.update({"apps/desktop/src/features/conversation/WebPublishSuccess.tsx", "apps/mobile/components/conversation/WebPublishSuccess.vue", "packages/demo/artifacts/project-dashboard.ts", "packages/demo/artifacts/view-state.ts", "packages/demo/conversation/context.ts", "packages/demo/browser/details-menu.ts", "apps/desktop/src/features/artifacts/ProjectDashboard.tsx", "apps/desktop/src/features/artifacts/DevelopmentWorkspace.tsx", "apps/desktop/src/features/artifacts/DevelopmentToolbar.tsx", "apps/mobile/components/artifacts/ProjectDashboard.vue", "apps/mobile/components/artifacts/DevelopmentWorkspace.uvue", "apps/mobile/components/artifacts/DevelopmentToolbar.uvue", "apps/mobile/composables/useArtifactPreview.ts"})
RESPONSE_SURVEY_FILES={"packages/demo/conversation/response-survey.ts", "packages/demo/conversation/delivery.ts", "packages/demo/conversation/presentation.ts", "packages/demo/conversation/attempts.ts", "apps/desktop/src/features/conversation/ResponseSurvey.tsx", "apps/desktop/src/features/conversation/MessageActions.tsx", "apps/desktop/src/features/conversation/Chat.tsx", "apps/desktop/src/features/conversation/ConversationPage.tsx", "apps/desktop/src/framework/ui-face.ts", "apps/mobile/components/conversation/ResponseSurvey.vue", "apps/mobile/components/conversation/SurveyStars.vue", "apps/mobile/components/conversation/MessageActions.uvue", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/conversation/Chat.uvue", "apps/mobile/components/conversation/ConversationPage.uvue", "apps/mobile/components/Workspace.uvue"}
TERMINAL_CONFIRMATION_FILES={"packages/demo/conversation/question.ts", "packages/demo/browser/question-drafts.ts", "packages/demo/conversation/work-trace.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/TerminalConfirmation.tsx", "apps/desktop/src/features/conversation/QuestionCard.tsx", "apps/desktop/src/features/conversation/ConversationContent.tsx", "apps/desktop/src/features/conversation/ConversationPage.tsx", "apps/mobile/components/conversation/TerminalConfirmation.vue", "apps/mobile/components/conversation/QuestionCard.uvue", "apps/mobile/components/conversation/ConversationContent.uvue", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/conversation/Chat.uvue", "apps/mobile/components/conversation/ConversationPage.uvue", "apps/mobile/components/Workspace.uvue"}
MESSAGE_ATTACHMENTS_FILES={"packages/demo/attachments.ts", "packages/demo/conversation/attachment-grid.ts", "packages/demo/browser/local-files.ts", "apps/desktop/src/features/conversation/MarkdownResource.tsx", "apps/desktop/src/features/conversation/MessageAttachments.tsx", "apps/desktop/src/features/conversation/Chat.tsx", "apps/mobile/components/web/MarkdownResource.vue", "apps/mobile/components/conversation/MessageMedia.vue", "apps/mobile/components/conversation/MessageAttachments.vue", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/conversation/Chat.uvue"}
ATTACHMENT_WORKSPACE_FILES={"packages/demo/attachments.ts", "packages/demo/conversation/markdown-resources.ts", "packages/demo/conversation/attachment-reader.ts", "packages/demo/conversation/workspace-resources.ts", "apps/desktop/src/features/conversation/AttachmentPreview.tsx", "apps/desktop/src/features/conversation/Chat.tsx", "apps/desktop/src/features/conversation/ConversationPage.tsx", "apps/desktop/src/features/conversation/ConversationContext.tsx", "apps/desktop/src/features/conversation/ConversationFiles.tsx", "apps/desktop/src/features/conversation/RelatedContent.tsx", "apps/desktop/src/features/conversation/ToolDetail.tsx", "apps/desktop/src/features/conversation/WorkspaceResources.tsx", "apps/desktop/src/framework/ui-face.ts", "apps/mobile/composables/useConversationContext.ts", "apps/mobile/components/Workspace.uvue", "apps/mobile/components/conversation/Chat.uvue", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/conversation/ConversationContext.uvue", "apps/mobile/components/conversation/ConversationFiles.uvue", "apps/mobile/components/conversation/ToolDetail.uvue", "apps/mobile/components/web/AttachmentContent.vue", "apps/mobile/components/web/AttachmentReader.vue"}
ATTACHMENT_WORKSPACE_FILES.update({"apps/desktop/src/ui/Workspace.tsx", "apps/desktop/src/ui/Workspace.module.css", "packages/demo/browser/download.ts", "apps/desktop/src/features/conversation/AttachmentDownload.tsx", "apps/mobile/components/web/AttachmentDownload.vue"})
MESSAGE_ATTACHMENTS_FILES.update({"packages/demo/browser/download.ts", "apps/desktop/src/features/conversation/AttachmentDownload.tsx", "apps/mobile/components/web/AttachmentDownload.vue"})
MESSAGE_ATTACHMENTS_FILES.update({"packages/demo/visual/file-type-icon.css", "apps/desktop/src/features/conversation/FileTypeIcon.tsx", "apps/mobile/components/conversation/FileTypeIcon.vue", "apps/desktop/src/features/conversation/MessageFile.tsx", "apps/mobile/components/conversation/MessageFile.vue"})
FEATURE_EXTRA_SUITES["user-plan-attachment"].update({"packages/demo/browser/download.ts", "apps/desktop/src/features/conversation/AttachmentDownload.tsx", "apps/mobile/components/web/AttachmentDownload.vue"})
MODEL_SUITES = {"expense-components","expense-preview","conversation-tools","workspace-interactions", "message-content", "chat", "work-trace", "job-groups", "skill-tool", "connector-inspection", "approval", "resource-access", "trace-status", "media-generation", "new-task-suggestion", "queue-card", "integration-read", "secret-request", "email-drafts", "calendar-cards", "memory-update", "data-control", "touchpoint", "slides", "fork-event", "markdown-write", "plan-card", "scheduled-task", "payment-request", "feature-plan", "workflow-cards", "interaction-cards", "service-notices", "client-auth", "meeting-record", "shopify-delete", "polish", "collaboration", "context", "content", "reading", "development", "navigation", "workspace-navigation", "showcase", "complete-project", "connectors", "refinement", "long-details"}
MODEL_SUITES.update({"video-approval", "session-events", "config-suggestion", "browser-choice", "addon-card", "quality-advice", "browser-suggestion", "social-search", "social-post", "marketing", "marketing-mode", "project-card", "workspace-attachment", "reply-create", "latex-preview", "website-suggestion", "response-feedback", "terminal-confirmation", "message-attachments", "response-survey", "mobile-project", "project-integration", "pdf-preview", "archive-preview", "office-preview"})
MODEL_SUITES.add("thought")
FILE_SUITES.setdefault("packages/demo/conversation/quote-preview.ts",set()).add("inline-quote")
SUITE_NAMES += ("voice-input",)
SUITE_NAMES += ("project-qr",)
SUITE_NAMES += ("answer-errors",)
MODEL_SUITES.add("answer-errors")
MODEL_SUITES.add("project-qr")
for _path in ("packages/demo/browser/project-qr.ts", "packages/demo/conversation/project-delivery.ts", "packages/demo/visual/project-qr.css", "apps/desktop/src/features/conversation/WebPublishLink.tsx", "apps/desktop/src/features/conversation/WebPublishPanel.tsx", "apps/mobile/components/conversation/WebPublishLink.vue", "apps/mobile/components/conversation/WebPublishPanel.vue"):
    FILE_SUITES.setdefault(_path,set()).add("project-qr")
for _path in ("packages/demo/browser/voice-simulation.ts", "packages/demo/visual/voice-input.css", "apps/desktop/src/features/conversation/VoiceCapture.tsx", "apps/desktop/src/features/conversation/Composer.tsx", "apps/mobile/components/web/VoiceCapture.vue", "apps/mobile/components/conversation/Composer.uvue", "scripts/test_voice_simulation.ts"):
    FILE_SUITES.setdefault(_path,set()).add("voice-input")
MODEL_SUITES.update({"game-template", "execution-target", "message-inline", "video-settings", "inline-session", "image-annotation", "user-plan-attachment", "inline-quote", "project-instructions", "answer-link-preview", "fork-workspace", "video-reference", "gpt-image-loading", "time-tooltip"})
SUITE_NAMES += ("file-share","file-navigator","file-actions","file-history","file-brief","file-annotation","code-selection","fork-website","media-canvas-snapping","media-canvas-text","media-canvas-video","media-canvas-video-generator","media-canvas-marks")
SUITE_NAMES += ("credit-notice",)
MODEL_SUITES.add("credit-notice")
for _path in ("packages/demo/conversation/credit-notice.ts", "packages/demo/conversation/attempts.ts", "packages/demo/visual/credit-notice.css", "apps/desktop/src/features/conversation/CreditNotice.tsx", "apps/mobile/components/conversation/CreditNotice.vue", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "apps/desktop/src/features/conversation/Chat.tsx", "apps/desktop/src/features/conversation/TurnContent.tsx", "apps/desktop/src/features/conversation/WorkTrace.tsx", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/conversation/WorkTrace.uvue"):
    FILE_SUITES.setdefault(_path,set()).add("credit-notice")
SUITE_NAMES += ("automation-trigger",)
MODEL_SUITES.add("automation-trigger")
for _path in ("packages/demo/conversation/automation-trigger.ts", "packages/demo/visual/automation-trigger.css", "packages/demo/conversation/tool-detail.ts", "packages/demo/conversation/tool-presentation.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/presentation.ts", "packages/demo/conversation/work-trace.ts", "packages/demo/conversation/attempts.ts", "apps/desktop/src/features/conversation/AutomationTrigger.tsx", "apps/desktop/src/features/conversation/TurnContent.tsx", "apps/desktop/src/features/conversation/WorkTrace.tsx", "apps/desktop/src/features/conversation/ToolDetail.tsx", "apps/mobile/components/conversation/AutomationTrigger.vue", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/conversation/WorkTrace.uvue", "apps/mobile/components/conversation/ToolDetail.uvue"):
    FILE_SUITES.setdefault(_path,set()).add("automation-trigger")
MODEL_SUITES.update({"file-share","file-navigator","file-actions","file-history","file-brief","file-annotation","code-selection","fork-website","media-canvas-snapping","media-canvas-text","media-canvas-video","media-canvas-video-generator","media-canvas-marks"})
for path in ("packages/demo/browser/canvas-video.ts", "packages/demo/browser/image-canvas.ts", "packages/demo/conversation/media-generation.ts", "packages/demo/conversation/content-stream.ts", "packages/demo/conversation/tool-detail.ts", "apps/desktop/src/features/conversation/ImageGenerationWorkspace.tsx", "apps/desktop/src/features/conversation/ToolDetail.tsx", "apps/mobile/components/conversation/ImageGenerationWorkspace.vue", "apps/mobile/components/conversation/ToolDetail.uvue"):
    FILE_SUITES.setdefault(path,set()).add("media-canvas-video")
for path in ("packages/demo/conversation/canvas-video-generation.ts","packages/demo/browser/image-canvas-generator.ts","packages/demo/browser/image-canvas-reference-picker.ts","packages/demo/browser/image-canvas.ts","apps/desktop/src/features/conversation/ImageGenerationWorkspace.tsx","apps/mobile/components/conversation/ImageGenerationWorkspace.vue"):
    FILE_SUITES.setdefault(path,set()).add("media-canvas-video-generator")
for path in ("packages/demo/conversation/canvas-mark.ts","packages/demo/browser/image-canvas-marks.ts","packages/demo/browser/chat-editor.ts","packages/demo/browser/composers.ts","packages/demo/browser/image-canvas.ts","apps/desktop/src/features/conversation/Composer.tsx","apps/desktop/src/features/conversation/ConversationContext.tsx","apps/mobile/composables/useConversationController.ts","apps/mobile/components/Workspace.uvue"):
    FILE_SUITES.setdefault(path,set()).add("media-canvas-marks")
for _path in ("packages/demo/conversation/context.ts", "packages/demo/browser/code-selection.ts", "packages/demo/visual/code-selection.css", "apps/desktop/src/features/artifacts/CodePreview.tsx", "apps/desktop/src/features/artifacts/DevelopmentWorkspace.tsx", "apps/desktop/src/features/artifacts/ArtifactWorkspace.tsx", "apps/mobile/components/web/CodePreview.vue", "apps/mobile/components/artifacts/DevelopmentWorkspace.uvue", "apps/mobile/components/artifacts/ArtifactWorkspace.uvue"):
    FILE_SUITES.setdefault(_path,set()).add("code-selection")
for _path in ("packages/demo/conversation/ancestry.ts", "packages/demo/conversation/context.ts", "packages/demo/conversation/attachment-reader.ts", "packages/demo/conversation/file-annotation.ts", "packages/demo/conversation/markdown-resources.ts", "packages/demo/browser/file-annotation.ts", "packages/demo/browser/code-selection.ts", "packages/demo/visual/file-annotation.css", "packages/demo/visual/code-selection.css", "apps/desktop/src/features/artifacts/CodePreview.tsx", "apps/desktop/src/features/conversation/FileAnnotationEditor.tsx", "apps/desktop/src/features/conversation/HtmlPreview.tsx", "apps/desktop/src/features/conversation/useFileAnnotation.ts", "apps/desktop/src/features/conversation/AttachmentWorkspace.tsx", "apps/desktop/src/features/conversation/AttachmentPreview.tsx", "apps/desktop/src/features/conversation/ConversationContext.tsx", "apps/desktop/src/features/conversation/ConversationPage.tsx", "apps/desktop/src/features/conversation/Chat.tsx", "apps/desktop/src/framework/ui-face.ts", "apps/mobile/components/web/CodePreview.vue", "apps/mobile/components/web/HtmlPreview.vue", "apps/mobile/components/web/FileAnnotationEditor.vue", "apps/mobile/components/web/AttachmentContent.vue", "apps/mobile/components/conversation/ConversationContext.uvue", "apps/mobile/components/conversation/ConversationTurn.uvue", "apps/mobile/components/conversation/Chat.uvue", "apps/mobile/components/conversation/ConversationPage.uvue", "apps/mobile/components/Workspace.uvue", "apps/mobile/composables/useConversationContext.ts", "apps/mobile/composables/useArtifactPreview.ts", "scripts/test_conversation_tools.ts"):
    FILE_SUITES.setdefault(_path,set()).add("file-annotation")
for _path in ("packages/demo/attachments.ts", "apps/desktop/src/features/conversation/AttachmentWorkspace.tsx", "apps/desktop/src/features/conversation/AttachmentPreview.tsx", "apps/mobile/components/conversation/ConversationContext.uvue", "apps/mobile/components/web/AttachmentReader.vue"):
    FILE_SUITES.setdefault(_path,set()).add("agent-email")
SUITE_BY_FILE = {
    "verify_video_editor.py": "video-editor",
    "verify_expense_workbench.py": "expense-workbench",
    "verify_mobile_reset.py": "mobile-reset",
    "verify_expense_checkpoint.py": "expense-checkpoint",
    "verify_project_qr.py": "project-qr",
    "verify_voice_input.py": "voice-input",
    "verify_thought.py": "thought",
    "verify_game_template.py": "game-template",
    "verify_message_inline.py": "message-inline",
    "verify_video_settings.py": "video-settings",
    "verify_inline_session.py": "inline-session",
    "verify_image_annotation.py": "image-annotation",
    "verify_user_plan_attachment.py": "user-plan-attachment",
    "verify_inline_quote.py": "inline-quote",
    "verify_project_instructions.py": "project-instructions",
    "verify_answer_link_preview.py": "answer-link-preview",
    "verify_fork_workspace.py": "fork-workspace",
    "verify_video_reference.py": "video-reference",
    "verify_gpt_image_loading.py": "gpt-image-loading",
    "verify_time_tooltip.py": "time-tooltip",
    "verify_image_preview.py": "image-preview",
    "verify_execution_target.py": "execution-target",
    "verify_calendar_cards.py": "calendar-cards",
    "verify_memory_update.py": "memory-update",
    "verify_data_control.py": "data-control",
    "verify_touchpoint.py": "touchpoint",
    "verify_slides.py": "slides",
    "verify_fork_event.py": "fork-event",
    "verify_markdown_write.py": "markdown-write",
    "verify_plan_card.py": "plan-card",
    "verify_scheduled_task.py": "scheduled-task",
    "verify_credit_notice.py": "credit-notice",
    "verify_automation_trigger.py": "automation-trigger",
    "verify_payment_request.py": "payment-request",
    "verify_feature_plan.py": "feature-plan",
    "verify_pdf_preview.py": "pdf-preview",
    "verify_answer_errors.py": "answer-errors",
    "verify_archive_preview.py": "archive-preview",
    "verify_office_preview.py": "office-preview",
    "verify_workflow_cards.py": "workflow-cards",
    "verify_interaction_cards.py": "interaction-cards",
    "verify_service_notices.py": "service-notices",
    "verify_client_auth.py": "client-auth",
    "verify_meeting_record.py": "meeting-record",
    "verify_shopify_delete.py": "shopify-delete",
    "verify_video_approval.py": "video-approval",
    "verify_session_events.py": "session-events",
    "verify_config_suggestion.py": "config-suggestion",
    "verify_browser_choice.py": "browser-choice",
    "verify_addon_card.py": "addon-card",
    "verify_quality_advice.py": "quality-advice",
    "verify_browser_suggestion.py": "browser-suggestion",
    "verify_social_search.py": "social-search",
    "verify_social_post.py": "social-post",
    "verify_marketing.py": "marketing",
    "verify_marketing_mode.py": "marketing-mode",
    "verify_project_card.py": "project-card",
    "verify_workspace_attachment.py": "workspace-attachment",
    "verify_file_share.py": "file-share",
    "verify_file_navigator.py": "file-navigator",
    "verify_file_actions.py": "file-actions",
    "verify_file_history.py": "file-history",
    "verify_file_brief.py": "file-brief",
    "verify_file_annotation.py": "file-annotation",
    "verify_code_selection.py": "code-selection",
    "verify_reply_create.py": "reply-create",
    "verify_latex_preview.py": "latex-preview",
    "verify_website_suggestion.py": "website-suggestion",
    "verify_email_drafts.py": "email-drafts",
    "verify_secret_request.py": "secret-request",
    "verify_integration_read.py": "integration-read",
    "verify_queue_card.py": "queue-card",
    "verify_new_task_suggestion.py": "new-task-suggestion",
    "verify_media_generation.py": "media-generation",
    "verify_approval.py": "approval",
    "verify_message_content.py": "message-content",
    "verify_history.py": "history",
    "verify_assistant_ui.py": "assistant-ui",
    "verify_ui_states.py": "ui-states",
    "verify_chat.py": "chat",
    "verify_conversation_tools.py": "conversation-tools",
    "verify_work_trace.py": "work-trace",
    "verify_workspace_interactions.py": "workspace-interactions",
    "verify_file_batch.py": "file-batch",
    "verify_inline_audio.py": "inline-audio",
    "verify_voice_message.py": "voice-message",
    "verify_answer_link.py": "answer-link",
    "verify_answer_skill.py": "answer-skill",
    "verify_search_sources.py": "search-sources",
    "verify_inline_html.py": "inline-html",
    "verify_document_cover.py": "document-cover",
    "verify_task_files_dialog.py": "task-files-dialog",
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
        suites.update(name for name,files in FEATURE_EXTRA_SUITES.items() if path in files)
        if path in ATTACHMENT_WORKSPACE_FILES:
            suites.add("workspace-attachment")
        if path in ANSWER_SKILL_TRY_FILES:
            suites.add("answer-skill")
        if path in REPLY_CREATE_FILES:
            suites.add("reply-create")
        if path in RESPONSE_FEEDBACK_FILES:
            suites.add("response-feedback")
        if path in PROJECT_INTEGRATION_FILES:
            suites.add("project-integration")
        if path in MOBILE_PROJECT_FILES:
            suites.add("mobile-project")
        if path in RESPONSE_SURVEY_FILES:
            suites.add("response-survey")
        if path in TERMINAL_CONFIRMATION_FILES:
            suites.add("terminal-confirmation")
        if path in MESSAGE_ATTACHMENTS_FILES:
            suites.add("message-attachments")
        if path in LATEX_PREVIEW_FILES:
            suites.add("latex-preview")
        if path in WEBSITE_SUGGESTION_FILES:
            suites.add("website-suggestion")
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
                if name == "verify_workspace_interactions.py":
                    suites.add("expense-components")
                    suites.add("expense-preview")
                if name == "verify_media_generation.py":
                    suites.update({"media-canvas-generator", "media-canvas-states", "media-canvas-tablet", "media-canvas-snapping", "media-canvas-text"})
                if name == "verify_fork_workspace.py":
                    suites.add("fork-website")
            elif name in {"verify_visual.py", "verify_visual_baselines.py", "verify_manus_reference.py", "verify_manus_conversation.py"}:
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
            if name in {"Chat.tsx", "Chat.uvue"} or path == "apps/mobile/components/Workspace.uvue":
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
    # work-trace already invokes job-groups for both desktop and mobile.
    if "work-trace" in suites:
        suites.discard("job-groups")
    return {
        "fast": "all" if code_changed else "docs",
        "build": needs_build or smoke or bool(suites) or visual_scope is not None,
        "smoke": smoke,
        "full": full,
        "suites": sorted(suites),
        "visual_scope": visual_scope,
        "unknown": unknown,
    }

