#!/usr/bin/env python3
"""Compile local clients and assemble their independent static delivery."""
from pathlib import Path
import shutil
import subprocess
ROOT = Path(__file__).resolve().parents[1]
subprocess.run(["node", "scripts/build_visual_assets.mjs"], cwd=ROOT, check=True)
subprocess.run(["python3", "scripts/collect_licenses.py"], cwd=ROOT, check=True)
subprocess.run(["node", "scripts/typecheck.mjs"], cwd=ROOT / "apps/desktop", check=True)
subprocess.run(["node", "scripts/build.mjs"], cwd=ROOT / "apps/desktop", check=True)
subprocess.run(["bash", "build.sh"], cwd=ROOT / "apps/mobile", check=True)
for source, name in ((ROOT / "apps/desktop/dist", "desktop"), (ROOT / "apps/mobile/unpackage/dist/build/web", "mobile")):
    target = ROOT / "dist" / name
    # This directory is generated exclusively by this script.
    if target.exists():
        shutil.rmtree(target)
    shutil.copytree(source, target)
    shutil.copyfile(ROOT / "THIRD_PARTY_NOTICES.txt", target / "THIRD_PARTY_NOTICES.txt")
print("PASS static delivery assembled: dist/desktop and dist/mobile")

