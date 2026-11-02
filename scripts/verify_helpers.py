"""Shared low-level actions for the browser acceptance suites."""
STORE = "JSON.parse(localStorage.getItem('team-harness.demo.v1'))"

def report_root():
    """Return the task's report directory, constrained to the project reports tree."""
    import os
    from pathlib import Path
    base=(Path(__file__).resolve().parents[1]/'reports').resolve()
    root=Path(os.environ.get('TEAM_VERIFY_REPORT_ROOT',str(base))).resolve()
    if not root.is_relative_to(base):
        raise ValueError('TEAM_VERIFY_REPORT_ROOT must be within the project reports directory')
    return root

def install_long_fixture(command, evaluate, wait):
    """Explicit test-only long history for cross-version and reference regressions."""
    import base64
    import gzip
    import json
    import subprocess
    from pathlib import Path

    global _fixture_payload
    if _fixture_payload is None:
        root=Path(__file__).resolve().parents[1]
        raw=subprocess.run(['node',str(root/'scripts/fixtures/render-long-fixture.mjs')],cwd=root,check=True,capture_output=True).stdout
        _fixture_payload=base64.b64encode(gzip.compress(raw)).decode('ascii')
    evaluate("(async()=>{const bytes=Uint8Array.from(atob("+json.dumps(_fixture_payload)+"),c=>c.charCodeAt(0));const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));localStorage.setItem('team-harness.demo.v1',await new Response(stream).text());return true})()")
    command('reload')
    wait("!!document.querySelector('[data-conversation-shell]') || window.__TEAM_APP__?.ready === true")

_fixture_payload = None

def install_component_fixture(command, evaluate, wait, scenario):
    """Install saved local component data; no retired example runner enters the app."""
    import base64
    import gzip
    import json
    from pathlib import Path
    global _component_fixture
    if _component_fixture is None:
        fixture=json.loads((Path(__file__).resolve().parent/'fixtures/component-states.json').read_text())
        _component_fixture=(base64.b64encode(gzip.compress(json.dumps(fixture['state'],ensure_ascii=False).encode())).decode('ascii'),fixture['ids'])
    payload,ids=_component_fixture
    if scenario not in ids:
        raise ValueError('unknown component fixture')
    evaluate("(async()=>{const bytes=Uint8Array.from(atob("+json.dumps(payload)+"),c=>c.charCodeAt(0));const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));localStorage.setItem('team-harness.demo.v1',await new Response(stream).text());return true})()")
    command('reload')
    wait("!!document.querySelector('[data-conversation-shell]') || window.__TEAM_APP__?.ready === true || !!document.querySelector('.screen .topbar')")
    return ids[scenario]

_component_fixture = None

def replace_chat_editor(command, selector, text):
    """Use real editor transactions: CLI fill mutates contenteditable DOM directly."""
    command('focus', selector)
    command('press', 'Control+A')
    command('press', 'Backspace')
    if text:
        return command('keyboard', 'inserttext', text)
    return {}

def open_composer_context(command, evaluate):
    """Reach attachments and fixed references through their compact disclosure."""
    if evaluate("!!document.querySelector('[data-testid=composer-context-details]:not([open])')"):
        command('click', '[data-testid=composer-context-details] > summary')

def is_local_resource(url, base, allow_pdf_viewer=False):
    """Bundled inline images/fonts have no remote origin; subrequests are checked."""
    return url.startswith((base + '/', 'blob:' + base + '/', 'data:image/', 'data:font/')) or (allow_pdf_viewer and url.startswith(('chrome-extension://mhjfbmdgcfjbbpaeojofohoefgiehjai/', 'chrome://resources/')))

def role_clicker(command):
    def click(name):
        command('find', 'role', 'button', 'click', '--name', name, '--exact')
    return click

def open_execution_details(command, wait, activity):
    """Wait until an expanded process finishes moving and its details are actually clickable."""
    import json
    container=json.dumps(activity)
    selector=activity+' [data-testid=execution-details]'
    target=json.dumps(selector)
    wait("document.querySelector("+container+")?.querySelector('[aria-expanded=true]')!==null")
    wait("document.querySelector("+container+").getAnimations({subtree:true}).every(a=>a.playState!=='running'||a.effect?.getTiming().iterations===Infinity)")
    command('scrollintoview',selector)
    wait("(()=>{const e=document.querySelector("+target+"),r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
    command('click',selector)

def reset_desktop(desktop, click, wait):
    desktop('settings')
    click('演示数据')
    click('重置演示数据')
    click('确认')
    wait("location.hash==='#/overview' && !document.querySelector('[role=dialog]')")

def reset_mobile(mobile, click, wait):
    mobile('settings')
    click('演示数据')
    click('重置演示数据')
    click('确认')
    wait("!document.querySelector('.confirm-mask.is-open')")

def reset_both(desktop, mobile, click, wait):
    reset_mobile(mobile, click, wait)
    reset_desktop(desktop, click, wait)


def conversation_tool(command, evaluate, wait, name):
    """Open an existing conversation tool through the visible toolbar entry."""
    import json
    label=json.dumps(name,ensure_ascii=False)
    direct=evaluate("[...document.querySelectorAll('button,[role=button]')].some(n=>n.getAttribute('aria-label')==="+label+"&&n.getClientRects().length)")
    if not direct:
        role_clicker(command)('任务操作')
        wait("!!document.querySelector('.task-actions .ms-sheet')")
    role_clicker(command)(name)


def composer_tool(command, evaluate, wait, name):
    """Use an independent toolbar entry or the material/creation menu."""
    import json
    label=json.dumps(name,ensure_ascii=False)
    if evaluate("[...document.querySelectorAll('button,[role=button]')].some(n=>n.getAttribute('aria-label')==="+label+"&&n.getClientRects().length&&!n.closest('[inert]'))"):
        role_clicker(command)(name)
        return
    role_clicker(command)('添加内容')
    wait("!!document.querySelector('[role=menu],.ms-sheet[role=dialog]')")
    desktop=evaluate("!!document.querySelector('[role=menu]')")
    command('find','role','menuitem' if desktop else 'button','click','--name',name,'--exact')


def message_tool(command, evaluate, wait, name):
    """Open the latest answer's secondary actions before choosing one."""
    command('click','[data-turn-id][data-latest=true] [aria-label=更多消息操作]')
    wait("!!document.querySelector('[role=menu],.ms-sheet[role=dialog]')")
    desktop=evaluate("!!document.querySelector('[role=menu]')")
    command('find','role','menuitem' if desktop else 'button','click','--name',name,'--exact')
