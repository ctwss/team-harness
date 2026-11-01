#!/usr/bin/env python3
"""Retain local dependency license texts without changing reference checkouts."""
import hashlib
import json
import os
import subprocess
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
DSH = ROOT.parents[2] / "references/upstream/deepseek-ai/deepseek-harness"
HBUILDER = Path(os.environ.get("HBUILDER_DIR", "/opt/HBuilderX")) / "plugins/uniapp-cli-vite/node_modules"
rows, texts = [], []
# These monorepo npm tarballs omit the release's root MIT license.
license_overrides = {(name, version): ROOT / "packages/demo/licenses/remark-math-MIT.txt" for name, version in [("rehype-katex", "7.0.1"), ("remark-math", "6.0.0")]}
# qrcode-generator 2.0.4 omits the root license from its npm tarball; the
# retained text is from upstream tag js2.0.4 (83b7e8fe3fddd3b0368dbafd6ce56995bd25e3c8).
license_overrides[("qrcode-generator", "2.0.4")] = ROOT / "packages/demo/licenses/qrcode-generator-MIT.txt"
def add(name, version, directory):
    candidates = sorted(path for path in directory.iterdir() if path.is_file() and path.name.lower() in {"license", "license.txt", "license.md", "license-mit", "license-mit.txt"})
    license_path = next((path for path in candidates if path.is_file()), license_overrides.get((name, version)))
    if not license_path:
        raise RuntimeError("Missing runtime license text: " + name)
    content = license_path.read_text()
    rows.append({"name": name, "version": version, "license_sha256": hashlib.sha256(content.encode()).hexdigest()})
    notice = next((path for path in directory.iterdir() if path.is_file() and path.name.lower() in {"notice", "notice.txt", "notice.md"}), None)
    if notice:
        notice_content = notice.read_text()
        rows[-1]["notice_sha256"] = hashlib.sha256(notice_content.encode()).hexdigest()
        content += "\n\nNOTICE\n" + notice_content
    texts.append("\n\n" + "=" * 72 + "\n" + name + " @ " + version + "\n" + content)
add("DeepSeek Harness", subprocess.check_output(["git", "-C", str(DSH), "rev-parse", "HEAD"], text=True).strip(), DSH)
for directory in sorted((DSH / "vendor").iterdir()):
    if directory.is_dir() and (directory / "LICENSE").is_file():
        add("DSH vendor/" + directory.name, "pinned checkout", directory)
desktop = ROOT / "apps/desktop/node_modules"
for name in ["react", "react-dom", "scheduler", "zustand", "immer", "clsx", "use-sync-external-store", "@standard-schema/spec"]:
    directory = desktop / name
    if not (directory / "package.json").is_file():
        # pnpm's transitive scheduler is adjacent to react-dom in the locked cache.
        directory = (desktop / "react-dom").resolve().parent.parent / "node_modules" / name
    manifest = json.loads((directory / "package.json").read_text())
    add(name, manifest["version"], directory)
# Root lock owns Markdown runtime dependencies used by both clients and DSH.
locked = json.loads((ROOT / "package-lock.json").read_text())
for relative, package in sorted(locked["packages"].items()):
    if not relative or package.get("dev"):
        continue
    # PDF.js uses this optional native canvas only on Node, never in either browser delivery.
    if package.get("optional") and relative.startswith("node_modules/@napi-rs/canvas"):
        continue
    directory = ROOT / relative
    manifest = json.loads((directory / "package.json").read_text())
    add(manifest["name"], manifest["version"], directory)
for name in ["vue", "@vue/runtime-core", "@vue/runtime-dom", "@vue/reactivity", "@vue/shared", "@dcloudio/uni-h5", "@dcloudio/uni-shared", "@dcloudio/uni-components"]:
    directory = HBUILDER / name
    manifest = json.loads((directory / "package.json").read_text())
    add(name, manifest["version"], directory)
visual = ROOT / "packages/demo/visual"
for name, version, filename in [("Lucide", "SVG path geometry", "Lucide-ISC.txt"), ("lottie-web", "5.13.0/svg", "LICENSE-lottie-web.txt")]:
    content = (visual / "licenses" / filename).read_text()
    rows.append({"name": name, "version": version, "license_sha256": hashlib.sha256(content.encode()).hexdigest()})
    texts.append("\n\n" + "=" * 72 + "\n" + name + " @ " + version + "\n" + content)
header = """Team Harness static demo — third-party notices
DSH and its vendored framework are read-only source references.
Independent UI primitives and dock sizing are built from that pinned checkout.
React/Vue/uni-app x runtime code is compiled into local static resources.
Lucide SVG paths (ISC) and lottie-web (MIT) are local resources.
Home illustration layers, the reference-derived Manus mark, the Manus Studio
promo artwork, two typing animations and two image-loading animations are
extracted assets for this private demonstration. No redistribution rights to those assets are asserted.
Source paths and SHA-256 values: visual/asset-sources.json (desktop),
static/visual/asset-sources.json (mobile). Reference-derived assets remain private demonstration resources.
Product layouts, mock data and the ST★RLIGHT example are reconstructed locally.
License entries include the referenced framework's vendor declarations, even
where tree shaking excludes code. They do not imply real Agent integration.
"""
(ROOT / "THIRD_PARTY_NOTICES.txt").write_text(header + "".join(texts))
(ROOT / "reports").mkdir(exist_ok=True)
(ROOT / "reports/licenses.json").write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n")
print("PASS retained license texts:", len(rows))

