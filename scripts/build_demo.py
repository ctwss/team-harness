#!/usr/bin/env python3
"""Compile local clients and atomically assemble their independent static delivery."""
from pathlib import Path
import argparse
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
import time

ROOT = Path(__file__).resolve().parents[1]
CACHE_VERSION = "3"
STAMP_NAME = ".build-stamp.json"
SKIP_DIRS = {".git", "__pycache__", "dist", "node_modules", "reports", "unpackage"}
IGNORE_FILES = {"apps/desktop/public/boot-graph.json", "apps/desktop/public/reference.json"}
IGNORE_PREFIXES = ("apps/desktop/public/plugins/", "apps/desktop/public/visual/", "apps/mobile/static/icons/", "apps/mobile/static/visual/")
OPTIONAL_INPUTS = {"apps/desktop/public"}
INPUTS = [
    "THIRD_PARTY_NOTICES.txt",
    "package.json",
    "package-lock.json",
    "apps/desktop/index.html",
    "apps/desktop/package.json",
    "apps/desktop/public",
    "apps/desktop/pnpm-lock.yaml",
    "apps/desktop/pnpm-workspace.yaml",
    "apps/desktop/scripts",
    "apps/desktop/src",
    "apps/desktop/vite.config.ts",
    "apps/mobile/App.uvue",
    "apps/mobile/build.sh",
    "apps/mobile/components",
    "apps/mobile/composables",
    "apps/mobile/index.html",
    "apps/mobile/main.ts",
    "apps/mobile/vite.config.mjs",
    "apps/mobile/manifest.json",
    "apps/mobile/model.ts",
    "apps/mobile/pages",
    "apps/mobile/pages.json",
    "apps/mobile/static",
    "packages/demo",
    "scripts/build_demo.py",
    "scripts/build_visual_assets.mjs",
    "scripts/collect_licenses.py",
]


def hash_file(digest, path):
    digest.update(str(path.relative_to(ROOT)).encode())
    digest.update(path.read_bytes())


def source_digest(clients=('desktop', 'mobile')):
    digest = hashlib.sha256(CACHE_VERSION.encode())
    hbuilder = Path(os.environ.get("HBUILDER_DIR", "/opt/HBuilderX"))
    if clients == ('desktop',):
        digest.update(b'desktop-only')
    else:
        digest.update(str(hbuilder).encode())
    node = subprocess.run(["node", "--version"], capture_output=True, text=True, check=True)
    digest.update(node.stdout.strip().encode())
    for name in (() if clients == ('desktop',) else ("vue", "@vue/runtime-core", "@vue/runtime-dom", "@vue/reactivity", "@vue/shared", "@dcloudio/uni-h5", "@dcloudio/uni-shared", "@dcloudio/uni-components", "@dcloudio/vite-plugin-uni")):
        relative = "plugins/uniapp-cli-vite/node_modules/" + name + "/package.json"
        manifest = hbuilder / relative
        if manifest.is_file():
            digest.update(str(manifest).encode())
            digest.update(manifest.read_bytes())
    for relative in ("apps/desktop/node_modules/.modules.yaml", "apps/desktop/node_modules/react/package.json", "apps/desktop/node_modules/react-dom/package.json"):
        manifest = ROOT / relative
        if manifest.is_file():
            hash_file(digest, manifest)
    for entry in INPUTS:
        if clients == ('desktop',) and entry.startswith('apps/mobile/'):
            continue
        path = ROOT / entry
        if not path.exists():
            if entry in OPTIONAL_INPUTS:
                continue
            raise SystemExit("Missing build input: " + entry)
        if path.is_file():
            hash_file(digest, path)
        else:
            for file in sorted(path.rglob("*")):
                relative = file.relative_to(path)
                full = str(file.relative_to(ROOT))
                if not file.is_file() or any(part in SKIP_DIRS for part in relative.parts) or full in IGNORE_FILES or full.startswith(IGNORE_PREFIXES):
                    continue
                hash_file(digest, file)
    return digest.hexdigest()


def output_digest(directory):
    digest = hashlib.sha256()
    for file in sorted(directory.rglob("*")):
        if not file.is_file() or file.name == STAMP_NAME:
            continue
        digest.update(str(file.relative_to(directory)).encode())
        digest.update(file.read_bytes())
    return digest.hexdigest()


def cache_matches(digest, destination=None, clients=('desktop', 'mobile')):
    destination = destination or ROOT / "dist"
    stamp = destination / STAMP_NAME
    if os.environ.get("TEAM_BUILD_FORCE") == "1":
        return False
    if not stamp.is_file() or not all((destination / client / 'index.html').is_file() for client in clients):
        return False
    try:
        cache = json.loads(stamp.read_text())
    except (ValueError, OSError):
        return False
    return (
        cache.get("version") == CACHE_VERSION
        and tuple(cache.get('clients', ('desktop', 'mobile'))) == clients
        and cache.get("digest") == digest
        and cache.get("outputs") == output_digest(destination)
    )


def check_reference():
    subprocess.run(
        ["node", "--input-type=module", "-e", "import {checkReference} from './apps/desktop/scripts/reference.mjs';checkReference()"],
        cwd=ROOT,
        check=True,
    )


def assemble(staging, clients=('desktop', 'mobile')):
    for source, name in ((ROOT / "apps/desktop/dist", "desktop"), (ROOT / "apps/mobile/unpackage/dist/build/web", "mobile")):
        if name not in clients:
            continue
        target = staging / name
        shutil.copytree(source, target)
        shutil.copyfile(ROOT / "THIRD_PARTY_NOTICES.txt", target / "THIRD_PARTY_NOTICES.txt")


def install_staging(staging, destination):
    previous = Path(tempfile.mkdtemp(prefix="." + destination.name + "-previous-", dir=destination.parent))
    previous.rmdir()
    if destination.exists():
        destination.rename(previous)
    try:
        staging.rename(destination)
    except Exception:
        if previous.exists() and not destination.exists():
            previous.rename(destination)
        raise
    if previous.exists():
        shutil.rmtree(previous)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--client', choices=('both', 'desktop'), default='both')
    args = parser.parse_args()
    clients = ('desktop',) if args.client == 'desktop' else ('desktop', 'mobile')
    requested = os.environ.get("TEAM_BUILD_OUTPUT")
    if clients == ('desktop',) and not requested:
        raise SystemExit('Desktop-only builds require an explicit isolated TEAM_BUILD_OUTPUT')
    destination = Path(requested) if requested else ROOT / "dist"
    if not destination.is_absolute() or destination.name in ("", ".", ".."):
        raise SystemExit("TEAM_BUILD_OUTPUT must be an absolute delivery directory")
    if destination.is_symlink() or destination.exists() and not destination.is_dir():
        raise SystemExit("Delivery destination must be a directory, not a file or symbolic link")
    if requested and destination.exists() and not (destination / STAMP_NAME).is_file():
        raise SystemExit("Refusing to replace an existing directory without a Team Harness build stamp")
    if clients == ('desktop',) and destination.exists():
        existing = json.loads((destination / STAMP_NAME).read_text())
        if tuple(existing.get('clients', ('desktop', 'mobile'))) != clients:
            raise SystemExit('Refusing to replace a delivery with a different client scope')
    destination.parent.mkdir(parents=True, exist_ok=True)
    digest = source_digest(clients)
    if cache_matches(digest, destination, clients):
        check_reference()
        print("PASS static delivery reused: " + str(destination) + " (source unchanged)")
        raise SystemExit(0)

    check_reference()
    staging = Path(tempfile.mkdtemp(prefix="." + destination.name + "-staging-", dir=destination.parent))
    try:
        subprocess.run(["node", "scripts/build_visual_assets.mjs", *(['--desktop-only'] if clients == ('desktop',) else [])], cwd=ROOT, check=True)
        subprocess.run(["python3", "scripts/collect_licenses.py"], cwd=ROOT, check=True)
        prepared_digest = source_digest(clients)
        if os.environ.get("TEAM_BUILD_SKIP_TYPECHECK") != "1":
            subprocess.run(["node", "scripts/typecheck.mjs"], cwd=ROOT / "apps/desktop", check=True)
        subprocess.run(["node", "scripts/build.mjs"], cwd=ROOT / "apps/desktop", check=True)
        if 'mobile' in clients:
            subprocess.run(["bash", "build.sh"], cwd=ROOT / "apps/mobile", check=True)
        assemble(staging, clients)
        final_digest = source_digest(clients)
        if final_digest != prepared_digest:
            raise RuntimeError("Build inputs changed during compilation; rerun make build-demo before verification.")
        outputs = output_digest(staging)
        (staging / STAMP_NAME).write_text(json.dumps({"version": CACHE_VERSION, "digest": final_digest, "outputs": outputs, "clients": clients, "created": int(time.time())}, indent=2) + "\n")
        install_staging(staging, destination)
    finally:
        if staging.exists():
            shutil.rmtree(staging, ignore_errors=True)
    print("PASS static delivery assembled: " + str(destination))


if __name__ == "__main__":
    main()
