#!/usr/bin/env python3
"""Verify the compiled static product in an isolated agent-browser session."""
from verify_helpers import composer_tool, replace_chat_editor, install_long_fixture
from functools import partial
from http.server import ThreadingHTTPServer
import json
import os
from pathlib import Path
import subprocess
import sys
import threading
from urllib.parse import urlsplit,quote
from serve_demo import Handler
from verify_helpers import is_local_resource

PROFILE = os.environ.get("TEAM_VERIFY_PROFILE", "full")
if PROFILE not in {"full", "smoke"}:
    raise SystemExit("TEAM_VERIFY_PROFILE must be full or smoke")

ROOT = Path(__file__).resolve().parents[1]
REPORTS_BASE = (ROOT / "reports").resolve()
REPORTS = Path(os.environ.get("TEAM_VERIFY_REPORT_ROOT", str(REPORTS_BASE))).resolve()
if not REPORTS.is_relative_to(REPORTS_BASE):
    raise SystemExit("TEAM_VERIFY_REPORT_ROOT must be within the project reports directory")
DELIVERY = Path(os.environ.get("TEAM_VERIFY_DELIVERY", str(ROOT / "dist"))).resolve()
if not all((DELIVERY / name / "index.html").is_file() for name in ("desktop", "mobile")):
    raise SystemExit("Delivery must contain desktop/index.html and mobile/index.html")
stamp = DELIVERY / ".build-stamp.json"
try:
    build_stamp = json.loads(stamp.read_text()) if stamp.is_file() else None
except (OSError, ValueError) as error:
    raise SystemExit("Invalid delivery build stamp: " + str(error)) from error
REPORTS.mkdir(parents=True, exist_ok=True)
(REPORTS / "eazo").mkdir(exist_ok=True)
(REPORTS / "conversation-polish").mkdir(exist_ok=True)
(REPORTS / "reading-refinement").mkdir(exist_ok=True)
class QuietHandler(Handler):
    def log_message(self, *_):
        pass

    def handle_error(self, request, client_address):
        if isinstance(sys.exc_info()[1], ConnectionError):
            return
        super().handle_error(request, client_address)
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(DELIVERY)))
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = "http://127.0.0.1:" + str(server.server_port)
SESSION = "team-harness-regression-" + str(os.getpid())
session = SESSION
sessions = {SESSION}
report = {"profile": PROFILE, "checks": [], "base": BASE, "delivery": str(DELIVERY), "build": build_stamp, "screenshots": [], "result": "RUNNING"}
if PROFILE == "full": report["visual_scope"] = "full"
def command(*args):
    if args[0] == 'fill' and '[data-primary-editor=true]' in args[1]:
        return replace_chat_editor(command, args[1], args[2])
    result = subprocess.run(["agent-browser", "--session", session, *args, "--json"], capture_output=True, text=True, timeout=45)
    try:
        value = json.loads(result.stdout)
    except ValueError:
        raise AssertionError("Browser command produced invalid output: " + " ".join(args[:2]) + ": " + result.stderr[-500:])
    if result.returncode or not value.get("success"):
        raise AssertionError("Browser command failed: " + " ".join(args[:3]) + ": " + str(value.get("error")))
    return value.get("data", {})
def evaluate(code):
    return command("eval", code).get("result")
def wait(expression):
    command("wait", "--fn", expression)
def click(name):
    command("find", "role", "button", "click", "--name", name, "--exact")
def click_visible(selector):
    target = json.dumps(selector)
    wait("!!document.querySelector(" + target + ")")
    evaluate("document.querySelector(" + target + ").scrollIntoView({block:'center',inline:'nearest'})")
    wait("(()=>{const n=document.querySelector(" + target + "),r=n.getBoundingClientRect();return r.width>0&&r.height>0&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
    command("click", selector)
def check(name):
    report["checks"].append(name)
    if not report.get("normal_flows_verified") and "first_console_error" not in report:
        errors = [message for message in command("console").get("messages", []) if message.get("type") == "error"]
        if errors:
            report["first_console_error"] = {"after_check": name, "messages": errors}
    print("PASS " + name, flush=True)
def screenshot(name):
    wait("document.fonts.status === 'loaded' && !document.querySelector('[data-markdown-loading]')")
    wait("document.getAnimations().every(animation=>animation.effect?.getTiming().iterations===Infinity || animation.playState==='finished' || (animation.playState==='paused' && animation.effect?.target?.closest('[data-home-art][data-motion=settled],.home-art[data-motion=settled],[data-motion=suspended]')))")
    command("screenshot", str(REPORTS / name))
    report["screenshots"].append(name)
def desktop(page="overview"):
    if evaluate("!!document.querySelector('[role=dialog][aria-label=设置]')"):
        command("click", '[role=dialog][aria-label=设置] [aria-label=关闭]')
        wait("!document.querySelector('[role=dialog][aria-label=设置]')")
    command("open", BASE + "/desktop/#/" + page)
    wait("window.__TEAM_APP__?.ready === true")
def mobile(page="index", query=""):
    command("open", BASE + "/mobile/#/pages/" + page + "/index" + query)
    # These are direct-entry checks. A hash-only browser navigation can reuse a
    # cached uni-app page without onLoad; in-product navigation uses uni.reLaunch.
    command("reload")
    wait("!!document.querySelector('.screen .topbar') && document.querySelector('.screen').classList.contains('dark') === (JSON.parse(localStorage.getItem('team-harness.demo.v1') || '{}').theme === 'dark')")
def no_overflow():
    wait("Array.from(document.images).every(img=>img.complete&&img.naturalWidth>0)")
    assert evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), "horizontal overflow"
    assert evaluate("Array.from(document.images).every(img=>img.complete&&img.naturalWidth>0)"), "broken image"
def state_contrast():
    ratios = evaluate("""(()=>{
      const screen=document.querySelector('.screen');
      const luminance=color=>{const c=color.match(/[\\d.]+/g).slice(0,3).map(x=>Number(x)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return c.reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0)};
      return ['approved','failed'].map(status=>{const probe=document.createElement('span');probe.className='status '+status;screen.append(probe);const foreground=luminance(getComputedStyle(probe).color),background=luminance(getComputedStyle(screen).backgroundColor);probe.remove();return (Math.max(foreground,background)+.05)/(Math.min(foreground,background)+.05)})
    })()""")
    assert all(ratio >= 4.5 for ratio in ratios), "small status text contrast: " + str(ratios)
def clean_network():
    requests = command("network", "requests").get("requests", [])
    for request in requests:
        assert is_local_resource(request["url"], BASE), "external request: " + request["url"]
        assert request.get("status", 0) < 400, "resource failure: " + request["url"]
    assert not command("errors").get("errors"), "uncaught browser errors"
    messages = command("console").get("messages", [])
    report["console_errors"] = [message for message in messages if message.get("type") == "error"]
    assert not report["console_errors"], "console errors: " + "; ".join(dict.fromkeys(message.get("text", "")[:300] for message in report["console_errors"]))[:1200]
    return len(requests)
try:
    command("open", BASE + "/desktop/")
    command("network", "route", "https://**", "--abort")
    wait("window.__TEAM_APP__?.ready === true")
    assert set(evaluate("window.__TEAM_APP__.plugins")) == {'@deepseek-ai/dsh-client-ui-renderer','team.mock','team.navigation','team.ui','team.review'}
    check("DSH dynamic modules, required services, Slots and renderer")
    wait("document.fonts.status === 'loaded'")
    assert evaluate("document.querySelector('[data-icon=settings]').tagName.toLowerCase() === 'svg' && document.querySelector('[data-icon=settings] path').getAttribute('d').length>10")
    assert evaluate("document.querySelector('[data-icon=settings]').getAttribute('stroke-width')") == '2'
    assert evaluate("getComputedStyle(document.body).fontFamily.includes('Segoe UI Variable Display') && !getComputedStyle(document.body).fontFamily.includes('TeamSans')")
    assert evaluate("getComputedStyle(document.querySelector('[data-icon=settings]')).color === getComputedStyle(document.body).color")
    assert evaluate("getComputedStyle(document.querySelector('main button')).transitionDuration.includes('0.15s')")
    check("shared system font, inline Lucide SVG, semantic color and 150ms control feedback")
    command("press", "Control+k")
    wait("!!document.querySelector('[role=dialog] input[aria-label=全局搜索]')")
    command("press", "Escape")
    wait("!document.querySelector('[role=dialog] input[aria-label=全局搜索]')")
    desktop()
    check("keyboard search opens the global search dialog")
    command("fill", '[data-primary-editor=true]', "浏览器回归：生成设计说明文档，需要审核")
    click("发送 ↑")
    wait("location.hash.startsWith('#/task/')")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks[0].status === 'running'")
    running_indicator="[data-step-group-id][data-state=running] [data-tool-status=running]"
    wait("!!document.querySelector('"+running_indicator+"')")
    wait("document.querySelector('"+running_indicator+"')?.getAnimations({subtree:true}).some(a=>a.playState==='running'&&a.effect.getTiming().iterations===Infinity)")
    command("set", "media", "light", "reduced-motion")
    wait("document.querySelector('"+running_indicator+"')?.getAnimations({subtree:true}).every(a=>a.playState!=='running')")
    command("set", "media", "light")
    wait("document.querySelector('"+running_indicator+"')?.getAnimations({subtree:true}).some(a=>a.playState==='running'&&a.effect.getTiming().iterations===Infinity)")
    click("停止")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks[0].status === 'cancelled'")
    wait("!document.querySelector('"+running_indicator+"')")
    assert evaluate("(window.lottie?.getRegisteredAnimations()??[]).length") == 0
    check("live progress animation, reduced-motion preference and animation disposal on stop")
    count=evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.length")
    click("继续")
    wait("document.activeElement===document.querySelector('[data-primary-editor=true]') && document.querySelector('[data-primary-editor=true]').dataset.editorSource==='继续完成上一条任务'")
    assert evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.length")==count
    assert evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks[0].status")=='cancelled'
    # Stopped requests continue through a draft; a separate persisted failure
    # fixture exercises the actual retry button and refresh recovery.
    evaluate("(()=>{const data=JSON.parse(localStorage.getItem('team-harness.demo.v1'));data.tasks[0].status='failed';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
    command("reload");wait("!!document.querySelector('[data-testid=turn-retry]')")
    command("focus", "[data-testid=turn-retry]")
    command("press", "Enter")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks[0].attempt === 2")
    command("reload")
    wait("window.__TEAM_APP__?.ready === true")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks[0].status === 'succeeded'")
    assert evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks[0].attempt") == 2
    check("create, stop, draft-only continuation, failed-fixture retry and refresh recovery via product buttons")
    screenshot("desktop-task.png")
    assert evaluate("!document.querySelector('aside[data-open=true]')")
    created_artifact=evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks[0].artifactId")
    created_preview='[data-preview-open='+json.dumps(created_artifact)+']'
    click_visible(created_preview)
    wait("!!document.querySelector('aside[data-open=true]')")
    click("打开审核反馈")
    click("快速通过这一版")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks[0].status === 'approved'")
    wait("document.querySelector('[data-testid=toast]')?.textContent.includes('已审核')")
    assert evaluate("document.querySelector('[data-testid=toast]')?.getAttribute('data-timeout')==='4000'")
    assert evaluate("getComputedStyle(document.querySelector('[data-testid=toast]')).animationName.includes('th-toast-out')")
    command("wait", "4200")
    wait("!document.querySelector('[data-testid=toast]')")
    command("press", "Escape")
    assert evaluate("document.activeElement===document.querySelector('aside[data-open=true]')"), "first Escape leaves inner controls and focuses the content region"
    command("press", "Escape")
    wait("!document.querySelector('aside[data-open=true]') && (!document.querySelector('aside[data-open=false]') || document.querySelector('aside[data-open=false]').getBoundingClientRect().width === 0)")
    assert evaluate("!document.querySelector('aside[data-open=false]') || document.querySelector('aside[data-open=false]').inert")
    click_visible(created_preview);wait("!!document.querySelector('aside[data-open=true]')")
    command("click", 'aside[data-open=true] header button[aria-label="关闭"]')
    wait("!document.querySelector('aside[data-open=true]') && (!document.querySelector('aside[data-open=false]') || document.querySelector('aside[data-open=false]').getBoundingClientRect().width === 0)")
    assert evaluate("document.activeElement.hasAttribute('data-preview-open')")
    click_visible(created_preview);wait("document.querySelector('aside[data-open=true]')?.getBoundingClientRect().width>0")
    click("更多操作");wait("!!document.querySelector('[role=menu] [role=menuitem]')")
    evaluate("Array.from(document.querySelectorAll('[role=menuitem]')).find(item=>item.textContent.includes('下载')).setAttribute('data-download-item','')")
    command("download", '[role=menuitem][data-download-item]', str(REPORTS / "download.txt"))
    assert (REPORTS / "download.txt").read_text().startswith("# 浏览器回归")
    check("explicit review, click-only preview, focus restoration and actual document download")
    click("创建分享")
    wait("location.hash.startsWith('#/share/')")
    share_url = evaluate("location.href")
    portable_share_id = evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).shares.at(-1).id")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).shares.at(-1).views>=1")
    assert evaluate("document.querySelector('[data-testid=share-access]')?.textContent.includes('访问次数')")
    click('复制分享链接');wait("document.querySelector('[class*=toast]')?.textContent.includes('分享链接已复制')")
    screenshot("desktop-share.png")
    session = SESSION + "-visitor"
    sessions.add(session)
    command("open", share_url)
    command("network", "route", "https://**", "--abort")
    wait("document.body.innerText.includes('浏览器回归：生成设计说明文档，需要审核')")
    assert evaluate("(JSON.parse(localStorage.getItem('team-harness.demo.v1') || '{}').shares ?? []).every(s=>s.id!=="+json.dumps(portable_share_id)+")"), "visitor must not persist the source share"
    assert evaluate("!!document.querySelector('input[readonly]')")
    clean_network()
    check("portable fixed artifact sharing in an independent browser")
    session = SESSION
    click("撤销分享");wait("!!document.querySelector('[role=dialog][aria-label=撤销分享]')")
    click("取消");wait("!document.querySelector('[role=dialog][aria-label=撤销分享]')")
    assert evaluate("!JSON.parse(localStorage.getItem('team-harness.demo.v1')).shares.at(-1).revoked")
    click("撤销分享");wait("!!document.querySelector('[role=dialog][aria-label=撤销分享]')")
    click("确认撤销")
    wait("document.body.innerText.includes('内容不存在或已移除')")
    check("local simulated share revocation requires confirmation")
    for page in ["overview", "tasks", "team", "machines", "infrastructure", "artifacts", "activity", "settings", "customize?section=resources", "task/missing", "share/missing"]:
        desktop(page)
        no_overflow()
        if evaluate("!!document.querySelector('[role=dialog][aria-label=设置]')"):command('press','Escape')
    invalid_snapshot=quote(json.dumps({"id":"malformed","taskId":"missing","title":"invalid","content":"invalid","version":1,"approved":False,"created":0,"kind":{"toString":None}}),safe='')
    desktop("share/malformed?snapshot="+invalid_snapshot)
    wait("document.body.innerText.includes('内容不存在或已移除')")
    check("all desktop direct routes and missing-object states")
    desktop("infrastructure")
    command("click", "[data-capabilities] article:first-child button")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).resources[0].status === 'preparing'")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).resources[0].status === 'ready'")
    command("press","Escape")
    desktop("activity")
    command("fill", '[data-primary-editor=true]', "@你 保留讨论记录")
    click("发送 ↑")
    wait("document.querySelector('[data-primary-editor=true]')?.dataset.editorSource === ''")
    assert evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).messages.at(-1).content") == "@你 保留讨论记录"
    check("infrastructure operation and discussion feedback")
    desktop("overview")
    for width in [1024, 1280, 1440, 1920]:
        command("set", "viewport", str(width), "900")
        no_overflow()
    command("set", "viewport", "1440", "900")
    screenshot("desktop-home.png")
    desktop("settings")
    click("演示数据")
    click("重置演示数据")
    wait("!!document.querySelector('[role=dialog][aria-label=重置演示数据]')")
    assert evaluate("document.querySelector('[role=dialog][aria-label=重置演示数据]').contains(document.activeElement)")
    command("press", "Escape")
    wait("!document.querySelector('[role=dialog][aria-label=重置演示数据]') && !!document.querySelector('[role=dialog][aria-label=设置]')")
    assert evaluate("document.activeElement.textContent") == "重置演示数据"
    check("DSH confirmation modal focus, Escape and focus restoration")
    click("外观")
    click("深色")
    wait("document.documentElement.dataset.theme === 'dark'")
    desktop()
    screenshot("desktop-dark.png")
    no_overflow()
    check("four desktop widths, persisted light/dark theme")
    command("set", "viewport", "390", "844")
    mobile("settings")
    click("外观")
    click("浅色")
    wait("document.querySelector('.screen').classList.contains('dark') === false")
    mobile("team")
    command("click", "[data-capabilities] [data-capability-object=designer]")
    click("执行配置");click("派发任务")
    wait("location.hash.includes('bot=designer')")
    assert evaluate("!!document.querySelector('[aria-label=执行位置]') && !document.querySelector('[aria-label=模型与模式]')")
    command("fill", "[data-primary-editor=true]", "移动端 Aria 演示任务：设计并实现一个团队协作网页")
    wait("document.querySelector('uni-button[aria-label=\"发送 ↑\"]')?.getAttribute('disabled') !== 'true'")
    click("发送 ↑")
    wait("location.hash.includes('/pages/task/index')")
    wait("!!document.querySelector('"+running_indicator+"')")
    assert evaluate("!!document.querySelector('[data-testid=turn-activity] [data-testid=progress-live]') && !!document.querySelector('[data-testid=turn-activity] [data-testid=process-thinking]') && !document.querySelector('[data-testid=turn-activity] [data-testid=execution-details]')")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks[0].status === 'succeeded'")
    wait("!!document.querySelector('[data-testid=turn-activity] [data-testid=execution-details]')")
    wait("!document.querySelector('"+running_indicator+"') && (window.lottie?.getRegisteredAnimations()??[]).length === 0")
    assert evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks[0].botId") == "designer"
    screenshot("mobile-task.png")
    check("mobile Bot selection, create, navigation and shared task model")
    for page in ["index", "tasks", "team", "machines", "infrastructure", "artifacts", "activity", "settings", "customize"]:
        mobile(page)
        no_overflow()
    mobile("task", "?id=missing")
    wait("document.body.innerText.includes('内容不存在或已移除')")
    mobile("share", "?id=missing")
    wait("document.body.innerText.includes('分享不存在')")
    mobile("share", "?id=malformed&snapshot="+invalid_snapshot)
    wait("document.body.innerText.includes('分享不存在')")
    mobile()
    state_contrast()
    click("主导航")
    wait("document.querySelector('.mask').classList.contains('is-open')")
    assert evaluate("document.querySelector('.sheet').contains(document.activeElement)")
    command("press", "Shift+Tab")
    assert evaluate("document.activeElement === Array.from(document.querySelectorAll('.drawer [role=button]')).at(-1)")
    command("press", "Tab")
    assert evaluate("document.activeElement.getAttribute('aria-label')") == "关闭"
    screenshot("mobile-menu.png")
    command("press", "Escape")
    wait("!document.querySelector('.mask').classList.contains('is-open')")
    assert evaluate("document.querySelector('.mask').inert")
    assert evaluate("document.activeElement.getAttribute('aria-label')") == "主导航"
    check("mobile animated menu, focus trap, Escape, restoration and inert closed panel")
    mobile("settings")
    click("演示数据")
    click("重置演示数据")
    wait("document.querySelector('.confirm-mask').classList.contains('is-open')")
    assert evaluate("document.querySelector('.confirmation').contains(document.activeElement)")
    screenshot("mobile-confirmation.png")
    command("press", "Escape")
    wait("document.querySelector('.confirm-mask').inert")
    assert evaluate("document.activeElement.getAttribute('aria-label')") == "重置演示数据"
    check("mobile themed confirmation, Escape and focus restoration")
    mobile()
    for width, height in [(320, 640), (390, 844), (430, 932), (390, 568)]:
        command("set", "viewport", str(width), str(height))
        no_overflow()
        assert evaluate("!document.querySelector('.bottom-nav') && document.querySelector('.task-composer').getBoundingClientRect().bottom <= innerHeight + 1")
    command("set", "viewport", "390", "844")
    screenshot("mobile-home.png")
    mobile("settings")
    click("外观")
    click("深色")
    wait("document.querySelector('.screen').classList.contains('dark')")
    mobile()
    screenshot("mobile-dark.png")
    state_contrast()
    check("all mobile direct routes, missing states, widths and short viewport")
    # Detail pages use the actual renderer bindings and domain actions.
    command("set", "viewport", "1440", "900")
    desktop("team/developer")
    command('click','[data-capabilities] details > summary');wait("document.querySelector('[data-capabilities]').textContent.includes('Codex')")
    assert evaluate("document.body.innerText.includes('默认运行环境') && document.body.innerText.includes('远程构建机')")
    screenshot("desktop-bot-detail.png")
    desktop("machines/workstation")
    click("演示数据");click("开发工作站 · 体验连接失败")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).machines[0].connectionError")
    click("运行环境")
    command("click", '[data-capabilities] [data-capability-object=workstation]')
    click("模拟连接")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).machines[0].connected")
    command("find", "role", "tab", "click", "--name", "文件", "--exact")
    click("src/theme.css")
    assert evaluate("document.querySelector('[data-capabilities] pre').textContent.includes('--background')")
    command("find", "role", "tab", "click", "--name", "终端日志", "--exact")
    wait("document.body.innerText.includes('只读模拟日志')")
    command("find", "role", "tab", "click", "--name", "屏幕", "--exact")
    click("体验等待接管")
    command("press","Escape");desktop("inbox")
    wait("document.body.innerText.includes('等待人工接管')")
    desktop("machines/workstation")
    command("find", "role", "tab", "click", "--name", "屏幕", "--exact")
    click("接管屏幕")
    wait("document.body.innerText.includes('你正在控制屏幕')")
    click("交还 Bot")
    screenshot("desktop-machine-detail.png")
    command("press","Escape")
    check("Bot profile, machine files/logs/screen, connection failure, inbox and takeover lifecycle")

    install_long_fixture(command,evaluate,wait)
    desktop("task/task-demo")
    command("click", '[data-preview-open="artifact-demo"]')
    wait("!document.querySelector('aside[data-open=true]')?.getAnimations({subtree:true}).some(a=>a.playState==='running'&&a.effect?.getTiming().iterations!==Infinity)")
    click("标注预览")
    wait("!!document.querySelector('aside [data-annotating=true]')")
    command("click", 'aside [data-annotating=true] > button:last-of-type')
    wait("document.querySelector('aside [data-target=action]') !== null")
    command("fill", 'aside textarea[aria-label="描述需要修改的细节"]', "行动按钮应明确表达开始团队协作")
    click("保存批注")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).feedback.some(f=>f.status==='open')")
    wait("Number(document.querySelector('[aria-label=打开审核反馈]')?.getAttribute('data-feedback-count'))>=1")
    screenshot("desktop-review-feedback.png")
    click("交回 Bot 修改")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks[0].status === 'succeeded'")
    command("reload");wait("window.__TEAM_APP__?.ready === true")
    assert evaluate("!document.querySelector('aside[data-open=true]')")
    command('find','last','[data-preview-open]','click')
    wait("document.querySelector('aside[data-open=true]')?.textContent.includes('开启团队协作')")
    assert evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).artifacts[0].version") == 2
    assert evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).artifacts.find(a=>a.id==='artifact-demo').presentation.action !== '开启团队协作'")
    screenshot("desktop-version-compare.png")
    check("targeted review, linked revision, click-only refresh recovery and frozen previous version")

    for width in [1024,1280,1440,1920]:
        command("set", "viewport", str(width), "900")
        desktop("machines")
        no_overflow()
        desktop("team/developer")
        no_overflow()
        desktop("machines/workstation")
        no_overflow()
    desktop("team/missing")
    wait("document.body.innerText.includes('内容不存在或已移除')")
    desktop("machines/missing")
    wait("document.body.innerText.includes('内容不存在或已移除')")
    check("detail routes, missing objects and four desktop widths")

    command("set", "viewport", "390", "844")
    mobile("inbox")
    wait("document.body.innerText.includes('优先处理需要你决定的事项')")
    mobile("team", "?id=developer")
    click('执行配置');wait("document.querySelector('[data-capabilities]').textContent.includes('成员角色')")
    screenshot("mobile-bot-detail.png")
    click("Aria 产品与设计")
    wait("document.querySelector('[data-capabilities] [role=heading][aria-level=\"2\"]')?.textContent === 'Aria'")
    mobile("machines", "?id=workstation")
    command("find", "role", "tab", "click", "--name", "屏幕", "--exact")
    click("体验等待接管")
    wait("document.body.innerText.includes('接管屏幕')")
    click("接管屏幕")
    click("交还 Bot")
    screenshot("mobile-machine-detail.png")
    current_artifact=evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).artifacts[0].id")
    mobile("artifacts", "?id=" + current_artifact)
    assert evaluate("!document.querySelector('.mobile-preview')")
    command("click", '[data-preview-open='+json.dumps(current_artifact)+']')
    click("标注预览")
    command("click", '.result-title.result-pick')
    command("fill", 'uni-textarea[aria-label="描述需要修改的细节"] textarea', "首屏标题需要突出有序协作")
    wait("Array.from(document.querySelectorAll('uni-button')).some(button=>button.textContent.trim()==='保存批注' && button.getAttribute('disabled')!=='true')")
    click("保存批注")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).feedback.some(comment=>comment.artifactId === '" + current_artifact + "' && comment.status === 'open')")
    assert evaluate("Number(document.querySelector('.review-quick')?.getAttribute('data-feedback-count'))>=1")
    click("交回 Bot 修改")
    wait("location.hash.includes('/pages/task/index')")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks[0].status === 'succeeded'")
    assert evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).artifacts[0].version") == 3
    current_artifact=evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).artifacts[0].id")
    mobile("artifacts", "?id=" + current_artifact)
    assert evaluate("!document.querySelector('.mobile-preview')")
    command("click", '[data-preview-open='+json.dumps(current_artifact)+']')
    wait("document.body.innerText.includes('让团队协作，有序发生')")
    click("更多操作");click("审核反馈")
    command("scrollintoview", ".mobile-preview .ex-review")
    screenshot("mobile-version-compare.png")
    command("click",".mobile-preview .preview-head [aria-label=更多操作]");click("通过审核")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).artifacts[0].approved")
    wait("document.querySelector('[data-testid=toast]')?.textContent.includes('已审核')")
    assert evaluate("document.querySelector('[data-testid=toast]')?.getAttribute('data-timeout')==='4000'")
    assert evaluate("getComputedStyle(document.querySelector('[data-testid=toast]')).animationName.includes('th-toast-out')")
    command("wait", "4200")
    wait("!document.querySelector('[data-testid=toast]')")
    for width in [320,390,430]:
        command("set", "viewport", str(width), "844")
        mobile("team", "?id=developer")
        no_overflow()
        mobile("machines", "?id=workstation")
        no_overflow()
        mobile("artifacts", "?id=" + current_artifact)
        assert evaluate("!document.querySelector('.mobile-preview')")
        command("click", '[data-preview-open='+json.dumps(current_artifact)+']')
        no_overflow()
    mobile("team", "?id=missing")
    wait("document.body.innerText.includes('内容不存在或已移除')")
    mobile("machines", "?id=missing")
    wait("document.body.innerText.includes('内容不存在或已移除')")
    check("mobile inbox, details, takeover, review-to-revision-to-approval and narrow layouts")
    # Agent connections bind a concrete tool on a concrete computer, not just a host.
    command("set", "viewport", "1440", "1000")
    desktop("machines/remote")
    wait("document.querySelector('[data-runtime=runtime-remote-claude]').textContent.includes('待登录')")
    command("scrollintoview", '[data-runtime="runtime-remote-claude"] button')
    command("click", '[data-runtime="runtime-remote-claude"] button')
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).runtimes.find(r=>r.id==='runtime-remote-claude').state === 'ready'")
    desktop("machines")
    assert not evaluate("document.querySelector('main').textContent.includes('CPU')")
    click("添加运行环境")
    command("fill", 'input[aria-label="连接名称"]', "北京开发机")
    command("fill", 'input[aria-label="主机地址"]', "bj-dev.example")
    command("fill", 'input[aria-label="项目工作目录"]', "/workspaces/runtime-demo")
    command("scrollintoview", '[data-capabilities] form button[type="submit"]')
    command("click", 'form button[type="submit"]')
    wait("!!document.querySelector('[data-capabilities] [data-runtime]') && document.querySelector('[data-capabilities]').textContent.includes('北京开发机')")
    wait("document.querySelector('[data-capabilities]').textContent.includes('北京开发机')")
    added_machine=evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).machines.find(m=>m.host==='bj-dev.example').id")
    added_runtime=evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).runtimes.find(r=>r.machineId==='"+added_machine+"').id")
    screenshot("desktop-agent-connection.png")
    click("在此运行")
    wait("location.hash === '#/overview'")
    wait("document.querySelector('button[aria-label=执行位置]')?.textContent.includes('北京开发机')")
    command("fill", '[data-primary-editor=true]', "多机 Agent 执行演示：设计并实现一个团队协作网页")
    click("发送 ↑")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks[0].runtimeId === '"+added_runtime+"'")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks[0].status === 'succeeded'")
    wait("document.querySelector('[data-testid=turn-activity][data-state=completed] [data-testid=progress-toggle]')?.getAttribute('aria-expanded')==='false'")
    click("关联内容")
    command("find","role","menuitem","click","--name","运行详情","--exact")
    command("focus", "[data-detail-task] [data-testid=execution-records]")
    command("press", "Enter")
    wait("document.querySelector('aside[data-open=true]')?.innerText.includes('bj-dev.example') && document.querySelector('aside[data-open=true]')?.innerText.includes('/workspaces/runtime-demo')")
    screenshot("desktop-runtime-session.png")
    check("Agent connection creation, tool preparation, concrete runtime selection and remote task binding")

    command("set", "viewport", "390", "844")
    mobile("machines")
    click("添加运行环境")
    command("fill", 'input[aria-label="连接名称"]', "移动工作站")
    command("fill", 'input[aria-label="主机地址"]', "mobile-worker.example")
    command("fill", 'input[aria-label="项目工作目录"]', "/workspaces/mobile-demo")
    wait("document.querySelector('.cn-form uni-button.primary')?.getAttribute('disabled') !== 'true'")
    command("scrollintoview", '.cn-form uni-button.primary')
    command("click", '.cn-form uni-button.primary')
    wait("document.body.innerText.includes('移动工作站') && document.body.innerText.includes('可用 Agent')")
    assert evaluate("getComputedStyle(document.querySelector('.cn-runtime .outline')).fontSize === getComputedStyle(document.querySelector('.ex-outline')).fontSize"), "runtime child controls lost the shared visual style"
    mobile_machine=evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).machines.find(m=>m.host==='mobile-worker.example').id")
    mobile_runtime=evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).runtimes.find(r=>r.machineId==='"+mobile_machine+"').id")
    screenshot("mobile-agent-connection.png")
    click("在此运行")
    wait("new URLSearchParams(location.hash.split('?')[1]).get('machine') === '"+mobile_machine+"'")
    wait("document.querySelector('[aria-label=执行位置]')?.textContent.includes('移动工作站')")
    command("fill", '[data-primary-editor=true]', "手机选择远程 Agent 执行：设计并实现一个团队协作网页")
    wait("document.querySelector('uni-button[aria-label=\"发送 ↑\"]')?.getAttribute('disabled') !== 'true'")
    click("发送 ↑")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks[0].runtimeId === '"+mobile_runtime+"'")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks[0].status === 'succeeded'")
    wait("document.querySelector('[data-testid=turn-activity][data-state=completed] [data-testid=progress-toggle]')?.getAttribute('aria-expanded')==='false'")
    click("关联内容")
    command("find","role","button","click","--name","运行详情","--exact")
    command("focus", "[data-detail-task] [data-testid=execution-records]")
    command("press", "Enter")
    wait("document.body.innerText.includes('mobile-worker.example') && document.body.innerText.includes('/workspaces/mobile-demo')")
    for width in [320,390,430]:
        command("set", "viewport", str(width), "844")
        mobile("machines")
        no_overflow()
        mobile("machines", "?id=" + mobile_machine)
        no_overflow()
    check("mobile Agent connection form, remote runtime launch, execution binding and narrow connection layouts")
    if PROFILE=='full':
        from verify_connectors import verify_connectors
        verify_connectors(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
        from verify_collaboration import verify_collaboration
        verify_collaboration(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
        from verify_workspace_navigation import verify_workspace_navigation
        verify_workspace_navigation(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
        from verify_ui_detail import verify_ui_detail
        verify_ui_detail(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
        from verify_ui_states import verify_ui_states
        verify_ui_states(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
        from verify_motion import verify_motion
        verify_motion(command,evaluate,wait,desktop,mobile,check)
        from verify_chat import verify_chat
        verify_chat(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
        from verify_work_trace import verify_work_trace
        verify_work_trace(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
        from verify_navigation import verify_navigation
        verify_navigation(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
        from verify_development import verify_development
        verify_development(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
        from verify_context import verify_context,verify_artifact_details
        verify_context(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
        verify_artifact_details(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
        from verify_message_content import verify_message_content
        verify_message_content(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
        from verify_content import verify_content
        verify_content(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
        from verify_long_details import verify_long_details
        verify_long_details(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)

        from verify_polish import verify_polish
        verify_polish(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
        from verify_reading import verify_reading
        verify_reading(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
        from verify_refinement import verify_refinement
        verify_refinement(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
        from verify_visual import verify_visual
        from verify_showcase import verify_showcase
        verify_showcase(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
        from verify_complete_project import verify_complete_project
        verify_complete_project(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)
        verify_visual(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,scope="full")
    else:
        check('smoke profile completed base product flows; specialized suites and visual matrix skipped')
    report["local_request_count"] = clean_network()
    report["normal_flows_verified"] = True
    check("normal flows have only local requests, no resource failures or uncaught errors")
    if PROFILE=='full':
        # Expected reader faults are isolated from the normal-flow console/network gate.
        session = SESSION + "-reader-recovery"
        sessions.add(session)
        command("open",BASE+"/desktop/")
        command("network","route","https://**","--abort")
        from verify_content_recovery import verify_content_recovery
        verify_content_recovery(command,evaluate,wait,desktop,mobile,screenshot,check)
    session = SESSION
    # The loaded framework must tear down plugins and mounted slots.
    desktop()
    assert evaluate("(async()=>{await window.__TEAM_APP__.dispose();return !window.__TEAM_APP__.ready})()")
    assert evaluate("document.querySelector('#root').childElementCount") == 0
    assert evaluate("(window.lottie?.getRegisteredAnimations()??[]).length") == 0
    check("Cordis unload, slot unmount and service disposal")
    session = SESSION + "-boot-failure"
    sessions.add(session)
    command("open", BASE + "/desktop/")
    command("network", "route", "**/plugins/team.mock.*", "--abort")
    command("reload")
    wait("document.querySelector('[role=alert]')?.textContent.includes('Plugin bundle failed')")
    check("damaged bundle produces a visible startup error")
    report["result"] = "PASS"
except Exception as error:
    report["failure"] = str(error)
    try:
        report["failure_context"] = evaluate("({url:location.href,notice:document.querySelector('.toast')?.textContent,task:JSON.parse(localStorage.getItem('team-harness.demo.v1')||'{}').tasks?.[0]})")
        screenshot("failure.png")
    except Exception:
        pass
    raise
finally:
    for browser_session in sessions:
        session = browser_session
        try:
            command("close")
        except Exception:
            pass
    server.shutdown()
    server.server_close()
    if report["result"] != "PASS":
        report["result"] = "FAIL"
    report_path = REPORTS / os.environ.get("TEAM_VERIFY_REPORT", "browser.json" if PROFILE == "full" else "browser-smoke.json")
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
print("PASS browser verification report: " + str(report_path.relative_to(ROOT)), flush=True)

