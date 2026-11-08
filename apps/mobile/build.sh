#!/usr/bin/env bash
set -euo pipefail
project_dir="$(cd "$(dirname "$0")" && pwd)"
hbuilder_dir="${HBUILDER_DIR:-/opt/HBuilderX}"
compiler_dir="$hbuilder_dir/plugins/uniapp-cli-vite"
cd "$compiler_dir"
export UNI_HBUILDERX_PLUGINS="$hbuilder_dir/plugins"
export UNI_INPUT_DIR="$project_dir"
export UNI_OUTPUT_DIR="$project_dir/unpackage/dist/build/web"
export UNI_APP_X=true
node "$compiler_dir/node_modules/@dcloudio/vite-plugin-uni/bin/uni.js" build -p h5 --assetsInlineLimit 0
test -f "$UNI_OUTPUT_DIR/index.html"
node "$project_dir/../../scripts/mobile_tag_shim.mjs" "$UNI_OUTPUT_DIR/assets"

