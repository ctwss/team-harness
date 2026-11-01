"""Shared low-level actions for the browser acceptance suites."""
STORE = "JSON.parse(localStorage.getItem('team-harness.demo.v1'))"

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
