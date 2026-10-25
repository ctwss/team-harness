#!/usr/bin/env python3
"""Source asset changes invalidate delivery; generated assets do not invalidate themselves."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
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
print("PASS delivery cache tracks mobile source asset edits/removals and excludes generated assets")
