#!/usr/bin/env python3
"""Serve recorded expense checkpoints on an isolated loopback origin."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import subprocess
import sys
import threading
import uuid
from urllib.parse import urlsplit

from build_demo import CACHE_VERSION, output_digest, source_digest

ROOT = Path(__file__).resolve().parents[1]
FIXTURE = ROOT / 'scripts/fixtures/render-expense-checkpoint.mjs'
CLOCK_KEY = 'team-harness.checkpoint.clock'
CLOCK_SCRIPT = ("<script>(()=>{const t=sessionStorage.getItem('" + CLOCK_KEY +
                "');if(t!==null&&Number.isFinite(Number(t)))Date.now=()=>{const v=sessionStorage.getItem('" + CLOCK_KEY +
                "');return v!==null&&Number.isFinite(Number(v))?Number(v):Number(t)}})()</script>")

# Presets select existing checkpoints; panel state is reached through the UI.
PRESETS = [
    {'id':'question','label':'未回答的问题','turn':'initial','event':'accounting-question','phase':'present','instruction':'打开后保持问题未回答。'},
    {'id':'plan-preview','label':'问题方案预览','turn':'initial','event':'accounting-question','phase':'present','instruction':'打开后点击问题中的方案预览。'},
    {'id':'plan-source','label':'问题方案源码','turn':'initial','event':'accounting-question','phase':'present','instruction':'打开方案预览，再点击显示代码。'},
    {'id':'child-running','label':'收据子任务运行中','turn':'travel','event':'receipt-example','phase':'running','instruction':'打开后点击收据子任务；运行状态为本地模拟。'},
    {'id':'child-succeeded','label':'收据子任务已完成','turn':'travel','event':'receipt-example','phase':'succeeded','instruction':'打开后点击收据子任务，查看完成结果。'},
    {'id':'travel-failed','label':'出差轮次失败','turn':'travel','event':None,'phase':'done','instruction':'查看失败信息及本轮可用的重试入口。'},
    {'id':'travel-retry','label':'出差轮次重试失败','turn':'travel','event':None,'phase':'done','instruction':'重试失败轮次并保留第一次尝试；进度为本地模拟。'},
    {'id':'travel-tool-summary','label':'出差工具记录展开','turn':'travel','event':'travel-1','phase':'present','instruction':'展开已记录的工具操作组。'},
    {'id':'travel-tool-detail','label':'出差工具文件详情','turn':'travel','event':'travel-1','phase':'present','instruction':'展开工具组并打开已记录的策略文件片段。'},
    {'id':'recovery-running-check','label':'恢复轮次检查过程','turn':'recovery','event':'recovery-1','phase':'present','instruction':'查看本地模拟运行中的检查片段；未采集完整终端输出。'},
    {'id':'recovery-complete','label':'恢复轮次已完成','turn':'recovery','event':None,'phase':'done','instruction':'查看恢复轮次及其第三版成果。'},
    {'id':'recovery-preview','label':'第三版成果预览','turn':'recovery','event':None,'phase':'done','instruction':'打开本轮成果预览。'},
    {'id':'recovery-version2','label':'第二版成果预览','turn':'recovery','event':None,'phase':'done','instruction':'打开成果版本历史并切换到第二版。'},
    {'id':'recovery-todo','label':'第三版文件树与清单','turn':'recovery','event':None,'phase':'done','instruction':'打开成果代码、展开 lib 并选择 TODO.md。'},
    {'id':'recovery-todo-reading','label':'第三版清单阅读位置','turn':'recovery','event':None,'phase':'done','instruction':'打开 TODO.md 并定位到最后一条清单。'},
]

PAGE = '''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>报销对照状态工作台</title>
<style>body{margin:0;background:#f7f7f6;color:#252525;font:15px/1.5 system-ui,sans-serif}main{max-width:720px;margin:8vh auto;padding:28px;background:white;border:1px solid #e6e6e4;border-radius:16px}h1{font-size:22px;margin:0 0 8px}p{color:#666}label{display:block;margin:16px 0 4px;font-weight:600}select,button{box-sizing:border-box;width:100%;min-height:42px;padding:8px 12px;border:1px solid #ddd;border-radius:8px;background:white;color:inherit;font:inherit}button{cursor:pointer}.buttons{display:flex;gap:10px;margin-top:24px}.buttons button:first-child{background:#222;color:white;border-color:#222}button:disabled{opacity:.5;cursor:wait}#status{min-height:24px;color:#666}@media(max-width:600px){main{margin:0;min-height:100vh;border:0;border-radius:0}.buttons{flex-direction:column}}</style></head>
<body><main><h1>报销对照状态工作台</h1><p>本机隔离演示：使用录制事件和可控时钟，不连接真实 Agent。运行中状态为本地模拟；选择新状态会替换此工作台的数据，可用浏览器返回此页。</p>
<label for="preset">常用检查点</label><select id="preset"><option value="">自定义</option></select><p id="preset-instruction" role="note"></p><label for="turn">对话轮次</label><select id="turn"></select><label for="event">事件</label><select id="event"></select><label for="phase">状态</label><select id="phase"></select>
<div class="buttons"><button type="button" data-client="desktop">打开桌面演示</button><button type="button" data-client="mobile">打开移动演示</button></div><p id="status" role="status" aria-live="polite">正在读取事件目录…</p></main>
<script>
const preset=document.querySelector('#preset'),instruction=document.querySelector('#preset-instruction'),turn=document.querySelector('#turn'),eventSelect=document.querySelector('#event'),phase=document.querySelector('#phase'),status=document.querySelector('#status'),buttons=[...document.querySelectorAll('[data-client]')];let catalog=[],presets=[];buttons.forEach(x=>x.disabled=true);
function option(select,value,label){const item=document.createElement('option');item.value=value;item.textContent=label;select.append(item)}
function updatePhases(){phase.replaceChildren();const item=catalog.find(x=>x.turn===turn.value),event=item.events.find(x=>x.event===eventSelect.value);if(!event){option(phase,'done','轮次结束（按录制结果）');return}for(const value of event.phases)option(phase,value,{present:'事件已出现',running:'运行中（本地模拟）',succeeded:'已完成'}[value])}
function updateEvents(){eventSelect.replaceChildren();const item=catalog.find(x=>x.turn===turn.value);for(const event of item.events)option(eventSelect,event.event,event.type+' · '+event.event);if(item.terminal)option(eventSelect,'','轮次结束');const question=item.events.find(x=>x.type==='question');if(question)eventSelect.value=question.event;updatePhases()}
function clearPreset(){preset.value='';instruction.textContent=''}
turn.addEventListener('change',()=>{clearPreset();updateEvents()});eventSelect.addEventListener('change',()=>{clearPreset();updatePhases()});phase.addEventListener('change',clearPreset);
preset.addEventListener('change',()=>{const item=presets.find(x=>x.id===preset.value);if(!item){instruction.textContent='';return}turn.value=item.turn;updateEvents();eventSelect.value=item.event||'';updatePhases();phase.value=item.phase;instruction.textContent=item.instruction});
for(const button of buttons)button.addEventListener('click',async()=>{buttons.forEach(x=>x.disabled=true);status.textContent='正在生成隔离快照…';try{const response=await fetch('/_checkpoint/state',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({turn:turn.value,phase:phase.value,event:eventSelect.value||undefined})});const result=await response.json();if(!response.ok)throw Error(result.error||'无法生成状态');localStorage.setItem('team-harness.demo.v1',JSON.stringify(result.snapshot));sessionStorage.setItem('team-harness.checkpoint.clock',String(result.clock));const id=encodeURIComponent(result.taskId);location.assign(button.dataset.client==='desktop'?'/desktop/#/task?id='+id:'/mobile/#/pages/task/index?id='+id)}catch(error){status.textContent=error.message;buttons.forEach(x=>x.disabled=false)}});
Promise.all([fetch('/_checkpoint/catalog'),fetch('/_checkpoint/presets'),fetch('/_checkpoint/clients')]).then(responses=>Promise.all(responses.map(response=>{if(!response.ok)throw Error('无法读取检查点目录');return response.json()}))).then(([data,available,clients])=>{catalog=data;presets=available;for(const item of catalog)option(turn,item.turn,item.turn+' · '+item.prompt);for(const item of presets)option(preset,item.id,item.label);updateEvents();for(const button of buttons){button.hidden=!clients.includes(button.dataset.client);button.disabled=button.hidden}status.textContent='选择检查点后打开隔离演示，面板按提示操作。'}).catch(error=>{status.textContent=error.message});
</script></body></html>'''


def run_fixture(*args):
    result = subprocess.run(['node', str(FIXTURE), *args], cwd=ROOT, capture_output=True, text=True, timeout=30)
    if result.returncode:
        raise ValueError(result.stderr.strip() or '无法生成状态')
    return json.loads(result.stdout)


def valid_request(catalog, value):
    if not isinstance(value, dict) or set(value) - {'turn', 'event', 'phase'}:
        return False
    turn = next((item for item in catalog if item['turn'] == value.get('turn')), None)
    if not turn:
        return False
    event, phase = value.get('event'), value.get('phase')
    if phase == 'done':
        return turn['terminal'] and event is None
    found = next((item for item in turn['events'] if item['event'] == event), None)
    return bool(found and phase in found['phases'])


class WorkbenchHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, directory, catalog, **kwargs):
        self.catalog = catalog
        super().__init__(*args, directory=str(directory), **kwargs)

    def log_message(self, *_):
        pass

    def respond(self, status, content, content_type):
        data = content.encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def json_response(self, status, value):
        self.respond(status, json.dumps(value, ensure_ascii=False), 'application/json; charset=utf-8')

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_GET(self):
        path = urlsplit(self.path).path
        if path in ('/', '/_checkpoint/'):
            self.respond(200, PAGE, 'text/html; charset=utf-8')
        elif path == '/_checkpoint/catalog':
            self.json_response(200, self.catalog)
        elif path == '/_checkpoint/presets':
            self.json_response(200, PRESETS)
        elif path == '/_checkpoint/clients':
            self.json_response(200, self.server.clients)
        elif path in ('/desktop/', '/desktop/index.html', '/mobile/', '/mobile/index.html'):
            client = 'desktop' if path.startswith('/desktop/') else 'mobile'
            if client not in self.server.clients:
                self.send_error(404)
                return
            index = Path(self.directory) / client / 'index.html'
            html = index.read_text(encoding='utf-8')
            self.respond(200, html.replace('<head>', '<head>' + CLOCK_SCRIPT, 1), 'text/html; charset=utf-8')
        else:
            super().do_GET()

    def do_POST(self):
        if urlsplit(self.path).path != '/_checkpoint/state':
            self.send_error(404)
            return
        origin = self.headers.get('Origin')
        if origin and origin != 'http://' + self.headers.get('Host', ''):
            self.json_response(403, {'error': '仅允许当前工作台访问'})
            return
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if length <= 0 or length > 4096:
                raise ValueError('状态请求无效')
            value = json.loads(self.rfile.read(length))
            if not valid_request(self.catalog, value):
                raise ValueError('该事件或状态不可用')
            args = [value['turn'], value['phase']]
            if value.get('event') is not None:
                args.append(value['event'])
            self.json_response(200, run_fixture(*args))
        except (ValueError, json.JSONDecodeError, subprocess.TimeoutExpired) as error:
            self.json_response(400, {'error': str(error)})


def make_server(delivery, port=0, check_build=True):
    delivery = Path(delivery).resolve()
    clients = tuple(name for name in ('desktop', 'mobile') if (delivery / name / 'index.html').is_file())
    if 'desktop' not in clients:
        raise ValueError('交付目录缺少桌面入口')
    if check_build:
        stamp = json.loads((delivery / '.build-stamp.json').read_text())
        if stamp.get('version') != CACHE_VERSION or tuple(stamp.get('clients', ('desktop', 'mobile'))) != clients or stamp.get('digest') != source_digest(clients) or stamp.get('outputs') != output_digest(delivery):
            raise ValueError('交付构建与当前源码不一致，请先构建隔离交付')
    catalog = run_fixture('--catalog')
    if len({item['id'] for item in PRESETS}) != len(PRESETS) or any(not valid_request(catalog, {key:item[key] for key in ('turn','phase','event')}) for item in PRESETS):
        raise ValueError('工作台预设引用了不可用的录制事件或状态')
    server=ThreadingHTTPServer(('127.0.0.1', port), partial(WorkbenchHandler, directory=delivery, catalog=catalog))
    server.checkpoint_catalog=catalog
    server.clients=clients
    return server


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--delivery', type=Path, required=True, help='current isolated Team Harness delivery')
    parser.add_argument('--port', type=int, default=0, help='loopback port; 0 chooses an available port')
    parser.add_argument('--preset', choices=[item['id'] for item in PRESETS], help='open this checkpoint and reach its panel through a task-owned browser')
    parser.add_argument('--client', choices=['desktop','mobile'], help='client for automatic preset navigation')
    parser.add_argument('--file-id', help='recorded file ID in a desktop plan or recovery preview preset')
    parser.add_argument('--file-view', choices=['preview','source'], default='preview', help='file rendering mode')
    parser.add_argument('--file-scroll', default='top', help='file reading position: top, bottom, or a nonnegative pixel offset')
    parser.add_argument('--child-expand', choices=['none','assignment','activity','both'], help='child detail sections to expand')
    parser.add_argument('--child-focus', choices=['assignment','activity'], help='child detail control to focus')
    parser.add_argument('--project-panel', choices=['settings','database','history'], help='open a recovery artifact panel')
    parser.add_argument('--history-version', type=int, choices=[1,2,3], help='select a reachable version in the history panel')
    args = parser.parse_args()
    if bool(args.preset) != bool(args.client):
        parser.error('--preset and --client must be used together')
    from expense_workbench_automation import parse_file_scroll
    try:parse_file_scroll(args.file_scroll)
    except ValueError as error:parser.error(str(error))
    if args.file_id is not None and (args.client!='desktop' or args.preset not in ('plan-preview','recovery-preview','recovery-version2') or not args.file_id.strip()) or args.file_id is None and (args.file_view!='preview' or args.file_scroll!='top'):
        parser.error('file options require --file-id and a desktop plan-preview, recovery-preview or recovery-version2 preset')
    if (args.child_expand is not None or args.child_focus is not None) and (args.client!='desktop' or args.preset not in ('child-running','child-succeeded')):
        parser.error('child options require a desktop child-running or child-succeeded preset')
    if args.project_panel is not None and (args.client!='desktop' or args.preset not in ('recovery-preview','recovery-version2') or args.file_id is not None):
        parser.error('project panel requires a desktop recovery preview without file options')
    if args.history_version is not None and args.project_panel!='history':
        parser.error('--history-version requires --project-panel history')
    try:
        server = make_server(args.delivery, args.port)
    except (OSError, ValueError, json.JSONDecodeError, subprocess.TimeoutExpired) as error:
        parser.error(str(error))
    if args.client and args.client not in server.clients:
        server.server_close()
        parser.error('交付目录不包含所选客户端')
    base=f'http://127.0.0.1:{server.server_port}'
    print(f'本地状态工作台：{base}/_checkpoint/（Ctrl+C 退出）', flush=True)
    if args.preset:
        from expense_workbench_automation import browser_command, reach_preset
        session='team-harness-workbench-'+uuid.uuid4().hex
        worker=threading.Thread(target=server.serve_forever,daemon=True)
        worker.start()
        def command(*parts):return browser_command(session,*parts)
        def evaluate(expression):return command('eval',expression).get('result')
        def wait(expression):command('wait','--fn',expression)
        status=0
        try:
            selected=next(item for item in PRESETS if item['id']==args.preset)
            result=reach_preset(command,evaluate,wait,base,args.client,selected,server.checkpoint_catalog,args.file_id,args.file_view,args.file_scroll,args.child_expand,args.child_focus,args.project_panel,args.history_version)
            print('已到达：'+json.dumps(result,ensure_ascii=False)+'；浏览器会话：'+session+'（Ctrl+C 退出）',flush=True)
            threading.Event().wait()
        except KeyboardInterrupt:
            pass
        except (OSError,ValueError,RuntimeError,subprocess.TimeoutExpired) as error:
            print('自动定位失败：'+str(error),file=sys.stderr,flush=True)
            status=1
        finally:
            try:command('close')
            except (OSError,RuntimeError,subprocess.TimeoutExpired) as error:
                print('浏览器关闭失败：'+str(error),file=sys.stderr,flush=True)
                status=1
            server.shutdown()
            server.server_close()
        return status
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == '__main__':
    sys.exit(main())
