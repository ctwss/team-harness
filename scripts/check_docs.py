#!/usr/bin/env python3
"""Check local documentation without reading reference repos or using the network."""
import argparse
from collections import Counter
from datetime import datetime
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import unquote, urlsplit

LINK = re.compile(r"!?\[[^\]\n]+\]\((<[^>\n]+>|[^)\s]+)(?:\s+\"[^\"]*\")?\)")
HEADING = re.compile(r"^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$")
FENCE = re.compile(r"^ {0,3}(`{3,}|~{3,})(.*)$")
REQUIREMENT = re.compile(r"^\|\s*(R\d{2})\s*\|", re.MULTILINE)


def body_and_metadata(path, text, errors):
    if path.name == "AGENTS.md":
        return text
    lines = text.splitlines()
    if not lines or lines[0] != "---":
        errors.append(f"{path}: missing frontmatter")
        return text
    try:
        end = lines.index("---", 1)
    except ValueError:
        errors.append(f"{path}: unclosed frontmatter")
        return text
    metadata = {}
    for line in lines[1:end]:
        key, separator, value = line.partition(":")
        if not separator or key in metadata:
            errors.append(f"{path}: invalid or duplicate metadata field")
        metadata[key] = value.strip()
    if metadata.get("kind") not in {"tutorial", "reference"}:
        errors.append(f"{path}: kind must be tutorial or reference")
    if metadata.get("status") not in {"docs-only", "design", "implemented"}:
        errors.append(f"{path}: status must be docs-only, design or implemented")
    return "\n".join(lines[end + 1:])


def visible_text(path, body, errors):
    """Exclude fenced examples from links/headings, and validate JSON examples."""
    visible, payload = [], []
    marker, language = None, ""
    for number, line in enumerate(body.splitlines(), 1):
        match = FENCE.match(line)
        if marker is not None:
            if match and match[1][0] == marker[0] and len(match[1]) >= len(marker) and not match[2].strip():
                if language == "json":
                    try:
                        json.loads("\n".join(payload))
                    except ValueError as exc:
                        errors.append(f"{path}: invalid fenced JSON near line {number}: {exc}")
                marker = None
            else:
                payload.append(line)
            visible.append("")
        elif match:
            marker, language = match[1], match[2].strip().lower()
            payload = []
            visible.append("")
        else:
            visible.append(line)
    if marker is not None:
        errors.append(f"{path}: unclosed code fence")
    return "\n".join(visible)


def heading_anchors(text):
    anchors, counts = set(), Counter()
    for line in text.splitlines():
        match = HEADING.match(line)
        if not match:
            continue
        title = match[2].lower().replace("`", "")
        slug = re.sub(r"[^\w\- ]", "", title, flags=re.UNICODE).replace(" ", "-")
        occurrence = counts[slug]
        counts[slug] += 1
        anchors.add(slug if occurrence == 0 else f"{slug}-{occurrence}")
    anchors.update(re.findall(r'<a\s+(?:id|name)=["\']([^"\']+)["\']', text))
    return anchors


def check_snapshot(root, errors):
    path = root / "docs/reference-snapshot.json"
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if data["schemaVersion"] != 1:
            raise ValueError("unsupported schemaVersion")
        captured = datetime.fromisoformat(data["capturedAt"])
        if captured.utcoffset() is None:
            raise ValueError("capturedAt must include timezone")
        repositories = data["repositories"]
        extracted = data["extractedReferences"]
        if not isinstance(repositories, list) or not repositories:
            raise ValueError("repositories must be a nonempty list")
        if not isinstance(extracted, list):
            raise ValueError("extractedReferences must be a list")
        ids = set()
        for entry in repositories + extracted:
            if not isinstance(entry["id"], str) or not entry["id"] or entry["id"] in ids:
                raise ValueError("reference IDs must be nonempty and unique")
            ids.add(entry["id"])
            if not Path(entry["path"]).is_absolute():
                raise ValueError("reference paths must be absolute metadata")
            files = entry["selectedFiles"]
            if not isinstance(files, list) or not files:
                raise ValueError("selectedFiles must be a nonempty list")
            file_paths = set()
            for item in files:
                selected = Path(item["path"])
                if selected.is_absolute() or ".." in selected.parts or item["path"] in file_paths:
                    raise ValueError("selected file paths must be unique and relative")
                file_paths.add(item["path"])
                if not re.fullmatch(r"[0-9a-f]{64}", item["sha256"]):
                    raise ValueError("invalid SHA-256")
        for entry in repositories:
            if not re.fullmatch(r"[0-9a-f]{40}", entry["head"]):
                raise ValueError("invalid Git HEAD")
            count = entry["trackedChangedFiles"]
            if type(count) is not int or count < 0:
                raise ValueError("invalid trackedChangedFiles")
    except (OSError, ValueError, KeyError, TypeError, AttributeError) as exc:
        errors.append(f"{path}: invalid reference snapshot: {exc}")


def markdown_paths(root, errors):
    """Prune excluded trees before walking so concurrent evidence cleanup is safe."""
    paths = []
    for directory, subdirectories, files in os.walk(root, onerror=lambda error: errors.append(f"{error.filename}: cannot scan documentation: {error}")):
        subdirectories[:] = [name for name in subdirectories if not name.startswith(".") and name not in {"node_modules", "dist", "reports"}]
        paths.extend(Path(directory) / name for name in files if name.endswith(".md") and not name.startswith("."))
    return sorted(paths)


def check_report_links(root, paths, errors):
    """Local reports may contain private data; versioned docs must not link ignored files."""
    if not paths or not (root / '.git').exists():
        return
    result = subprocess.run(
        ['git', '-C', str(root), 'check-ignore', '--no-index', '--stdin', '-z'],
        input='\0'.join(sorted(paths)) + '\0', text=True, capture_output=True,
    )
    if result.returncode not in (0, 1):
        errors.append('could not check whether report links are ignored by Git')
        return
    for path in result.stdout.split('\0'):
        if path:
            errors.append(f'report link points to ignored local evidence: {path}')


def check(root):
    errors = []
    paths = markdown_paths(root, errors)
    documents, anchors, graph = {}, {}, {}
    for path in paths:
        try:
            text = path.read_text(encoding="utf-8")
        except (OSError, UnicodeError) as exc:
            errors.append(f"{path}: cannot read Markdown: {exc}")
            continue
        body = body_and_metadata(path, text, errors)
        visible = visible_text(path, body, errors)
        documents[path] = visible
        anchors[path] = heading_anchors(visible)
        graph[path] = set()
        titles = [line for line in visible.splitlines() if HEADING.match(line) and len(HEADING.match(line)[1]) == 1]
        if len(titles) != 1:
            errors.append(f"{path}: expected exactly one H1, found {len(titles)}")
    checked_links = 0
    report_links = set()
    for path, visible in documents.items():
        for match in LINK.finditer(visible):
            target = match[1].strip("<>")
            parsed = urlsplit(target)
            if parsed.scheme or parsed.netloc:
                continue
            checked_links += 1
            linked = (path.parent / unquote(parsed.path)).resolve() if parsed.path else path
            try:
                linked.relative_to(root)
            except ValueError:
                errors.append(f"{path}: local link escapes project: {target}")
                continue
            if not linked.exists():
                errors.append(f"{path}: missing local link: {target}")
                continue
            if linked.is_relative_to(root / 'reports'):
                report_links.add(str(linked.relative_to(root)))
            if linked in documents:
                graph[path].add(linked)
                fragment = unquote(parsed.fragment)
                if fragment and fragment not in anchors[linked]:
                    errors.append(f"{path}: missing anchor: {target}")
    check_report_links(root, report_links, errors)
    start = root / "README.md"
    pending, reached = [start], set()
    while pending:
        path = pending.pop()
        if path in reached:
            continue
        reached.add(path)
        pending.extend(graph.get(path, set()) - reached)
    if start not in documents:
        errors.append(f"{start}: root README is required")
    for path in documents.keys() - reached:
        errors.append(f"{path}: unreachable from root README")
    requirements = {}
    for relative in ("docs/product.md", "docs/testing.md"):
        path = root / relative
        counts = Counter(REQUIREMENT.findall(documents.get(path, "")))
        requirements[relative] = set(counts)
        if not counts:
            errors.append(f"{path}: no requirement mappings")
        if any(count != 1 for count in counts.values()):
            errors.append(f"{path}: duplicate requirement mappings")
    if requirements["docs/product.md"] != requirements["docs/testing.md"]:
        missing = requirements["docs/product.md"] - requirements["docs/testing.md"]
        extra = requirements["docs/testing.md"] - requirements["docs/product.md"]
        errors.append(f"requirement acceptance mismatch: missing={sorted(missing)}, extra={sorted(extra)}")
    check_snapshot(root, errors)
    return errors, len(documents), checked_links, len(requirements["docs/product.md"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    errors, documents, links, requirements = check(args.root.resolve())
    if errors:
        for error in errors:
            print(f"FAIL {error}", file=sys.stderr)
        return 1
    print(f"PASS {documents} Markdown documents; {links} local links; {requirements} requirements mapped; reference snapshot valid")
    return 0


if __name__ == "__main__":
    sys.exit(main())

