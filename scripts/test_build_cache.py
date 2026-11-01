#!/usr/bin/env python3
"""Source asset changes invalidate delivery; generated assets do not invalidate themselves."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
import os
import subprocess
import sys
import build_demo

with TemporaryDirectory(prefix="team-harness-build-cache-") as directory:
    root = Path(directory)
    for entry in build_demo.INPUTS:
        path = root / entry
        if entry == "apps/mobile/static":
            path.mkdir(parents=True)
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(entry)
    source = root / "apps/mobile/static/build-previews/website.webp"
    source.parent.mkdir(parents=True)
    source.write_bytes(b"preview version one")
    with patch.object(build_demo, "ROOT", root), patch.dict(build_demo.os.environ, {"HBUILDER_DIR": str(root / "hbuilder")}):
        initial = build_demo.source_digest()
        source.write_bytes(b"preview version two")
        changed = build_demo.source_digest()
        assert changed != initial, "mobile source assets must invalidate the delivery cache"
        for name in ["icons/generated.svg", "visual/generated.css"]:
            generated = root / "apps/mobile/static" / name
            generated.parent.mkdir(parents=True)
            generated.write_text("regenerated output")
        assert build_demo.source_digest() == changed, "generated mobile assets must not invalidate their own build"
        source.unlink()
        assert build_demo.source_digest() != changed, "removing a mobile source asset must invalidate delivery"
    shared = root / "dist"
    shared.mkdir()
    (shared / "keep.txt").write_text("shared preview")
    isolated = root / "isolated" / "dist"
    isolated.parent.mkdir()
    staging = isolated.parent / "staging"
    staging.mkdir()
    (staging / "new.txt").write_text("isolated build")
    build_demo.install_staging(staging, isolated)
    assert (shared / "keep.txt").read_text() == "shared preview" and (isolated / "new.txt").read_text() == "isolated build", "an isolated build must not replace the shared preview"
    replacement = isolated.parent / "replacement"
    replacement.mkdir()
    (replacement / "new.txt").write_text("replacement")
    build_demo.install_staging(replacement, isolated)
    assert (isolated / "new.txt").read_text() == "replacement" and (shared / "keep.txt").exists(), "rebuilding an isolated delivery replaces only that delivery"
    unknown = root / "unknown"
    unknown.mkdir()
    (unknown / "keep.txt").write_text("not a build")
    result = subprocess.run([sys.executable, str(Path(build_demo.__file__))], env={**os.environ, "TEAM_BUILD_OUTPUT": str(unknown)}, capture_output=True, text=True)
    assert result.returncode and "Refusing to replace" in result.stderr and (unknown / "keep.txt").read_text() == "not a build", "a custom build cannot replace an unrelated existing directory"
print("PASS delivery cache tracks mobile source asset edits/removals and excludes generated assets")
