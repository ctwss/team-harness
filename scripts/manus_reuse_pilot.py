#!/usr/bin/env python3
"""Build a pruned, iframe-ready pilot of one recovered Manus component.

Reads the `__lazy` dependency closure of the target module from the read-only recovery
checkout, emits a minimal registry entry, bundles it with the delivery's esbuild and
copies the recovered Tailwind/tokens styles. The output is a local reference page, not a
product build artifact; the recovered source stays in its own checkout.
"""
import argparse
import json
import re
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_RECOVERY = Path('/data/code/personal/research/forma/working/manus-source-recovery')
TARGET = {'module': 358947, 'component': 'ImageGalleryPreview'}


def closure(recovery: Path, start: int) -> list[int]:
    modules = recovery / 'recovered/modules'
    seen: set[int] = set()
    stack = [start]
    while stack:
        current = stack.pop()
        if current in seen:
            continue
        file = modules / f'module-{current}.tsx'
        if not file.is_file():
            continue
        seen.add(current)
        stack.extend(int(value) for value in re.findall(r'__lazy\((\d+)\)', file.read_text(errors='ignore')) if int(value) not in seen)
    return sorted(seen)


def entry_source(recovery: Path, ids: list[int]) -> str:
    modules = recovery / 'recovered/modules'
    lines = [
        "import * as React from 'react'",
        "import {createRoot} from 'react-dom/client'",
        f"import {{register}} from {json.dumps(str(recovery / 'recovered/runtime/modules.ts'))}",
    ]
    for module in ids:
        lines.append(f"import * as m{module} from {json.dumps(str(modules / f'module-{module}.tsx'))}")
    lines.append(f"import * as RR from {json.dumps(str(modules / 'module-995868.tsx'))}")
    lines.append(f"import {{{TARGET['component']}}} from {json.dumps(str(recovery / 'recovered/components' / (TARGET['component'] + '.tsx')))}")
    lines.append('''
const makeState:any=()=>new Proxy(function(){}, {get(_t,k){if(k===Symbol.toPrimitive)return()=> 'state';if(k==='then')return undefined;return makeState()},apply(){return makeState()}})
const state=makeState()
;(globalThis as any).__FAKE_STORE__={getState:()=>state,dispatch:(a:any)=>a,subscribe:()=>()=>undefined,replaceReducer:()=>undefined}
register(936538,{store:{getState:()=>state,dispatch:()=>undefined,subscribe:()=>()=>undefined},useSelector:(s:any)=>{try{return s(state)}catch{return undefined}},useAppSelector:(s:any)=>{try{return s(state)}catch{return undefined}},useDispatch:()=>()=>undefined,useAppDispatch:()=>()=>undefined} as any)
register(89160,{useTheme:()=>({theme:'light'})} as any)
const pixel='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#f3f3f2"/><text x="320" y="180" font-size="28" text-anchor="middle" fill="#858481">Pilot</text></svg>')
createRoot(document.getElementById('root')!).render(<RR.Provider store={(globalThis as any).__FAKE_STORE__}><div style={{padding:24,background:'#fff'}}><ImageGalleryPreview images={[{thumbnail:pixel,raw:pixel},{thumbnail:pixel,raw:pixel}]} currentIndex={0}/></div></RR.Provider>)
;(window as any).__READY__=true;(window as any).__READY_MS__=performance.now()
''')
    return '\n'.join(lines)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--recovery', type=Path, default=DEFAULT_RECOVERY)
    parser.add_argument('--out', type=Path, default=ROOT / 'reports/manus-reuse/image-gallery-preview')
    args = parser.parse_args()
    if not (args.recovery / 'recovered/modules').is_dir():
        raise SystemExit(f'recovery checkout not found: {args.recovery}')
    ids = closure(args.recovery, TARGET['module'])
    args.out.mkdir(parents=True, exist_ok=True)
    entry = args.out / 'entry.tsx'
    entry.write_text(entry_source(args.recovery, ids))
    esbuild = ROOT / 'apps/desktop/node_modules/.bin/esbuild'
    subprocess.run([
        str(esbuild), str(entry), '--bundle', '--format=esm', '--outfile=' + str(args.out / 'bundle.js'),
        '--jsx=automatic', '--loader:.tsx=tsx',
        '--alias:react=' + str(ROOT / 'node_modules/react'),
        '--alias:react-dom=' + str(ROOT / 'node_modules/react-dom'),
        '--log-level=warning',
    ], check=True)
    for name in ('tailwind.css', 'tokens.css'):
        shutil.copy2(args.recovery / 'recovered/gallery/dist' / name, args.out / name)
    (args.out / 'index.html').write_text('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Manus component pilot · ImageGalleryPreview</title><link rel="stylesheet" href="./tailwind.css"><link rel="stylesheet" href="./tokens.css"><style>body{margin:0;background:#fff;font-family:system-ui,sans-serif}</style></head><body><div id="root"></div><script type="module" src="./bundle.js"></script></body></html>\n')
    (args.out / 'iframe-host.html').write_text("""<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>iframe host · ImageGalleryPreview</title><style>body{margin:0;padding:24px;background:#f8f8f7;font:14px/20px system-ui,sans-serif;color:#1a1a19}.card{border:1px solid #e6e5e3;border-radius:12px;background:#fff;overflow:hidden;max-width:620px}.head{display:flex;gap:8px;align-items:center;padding:12px 16px;border-bottom:1px solid #e6e5e3}.head strong{font-weight:600}.head small{color:#858481;margin-left:auto}.note{padding:10px 16px;color:#858481;font-size:12px}iframe{display:block;width:100%;height:560px;border:0;border-top:1px solid #e6e5e3}</style></head><body><section class="card"><div class="head"><strong>参考组件预览</strong><small>ImageGalleryPreview · 恢复源码裁剪</small></div><iframe id="pilot" src="./index.html" title="ImageGalleryPreview 参考渲染"></iframe><p class="note">本地参考渲染，不进入产品构建；样式来自恢复工程的 Tailwind 与 tokens。</p></section><script>window.__FRAME_READY__=false;document.getElementById('pilot').addEventListener('load',()=>{window.__FRAME_READY__=true})</script></body></html>""")
    bundle = args.out / 'bundle.js'
    metrics = {
        'target': TARGET,
        'closureModules': len(ids),
        'bundleBytes': bundle.stat().st_size,
        'gzipBytes': len(subprocess.run(['gzip', '-c', str(bundle)], capture_output=True, check=True).stdout),
        'tailwindBytes': (args.out / 'tailwind.css').stat().st_size,
        'tokensBytes': (args.out / 'tokens.css').stat().st_size,
    }
    (args.out / 'metrics.json').write_text(json.dumps(metrics, ensure_ascii=False, indent=1) + '\n')
    print(json.dumps(metrics, ensure_ascii=False))


if __name__ == '__main__':
    main()
