"""Fixed-version context feedback through the compiled desktop and mobile UI."""
from verify_helpers import STORE, reset_desktop, role_clicker, open_composer_context, install_long_fixture
from pathlib import Path
import json


def verify_context(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check):
    (Path(__file__).resolve().parents[1] / 'reports/conversation-content').mkdir(exist_ok=True)
    store = STORE
    latest = store + '.tasks[0]'

    click = role_clicker(command)

    def settled():
        wait("!!document.querySelector('aside[data-open=true]')")
        wait("!document.querySelector('aside[data-open=true]')?.getAnimations({subtree:true}).some(a=>a.playState==='running'&&a.effect?.getTiming().iterations!==Infinity)")

    command('set', 'viewport', '1600', '1000')
    reset_desktop(desktop, click, wait)
    command('fill', '[data-primary-editor=true]', '直接开发一个亲子猜猜应用')
    command('press', 'Enter')
    wait(f"{latest}.status==='succeeded'&&{latest}.development?.stage==='build'")
    task = evaluate(latest + '.id')
    original = evaluate(latest + '.artifactId')
    assert evaluate("!document.querySelector('aside[data-open=true]')")
    command('click', '[data-preview-open="' + original + '"]');settled()
    # One active view restores unsaved annotation and local app navigation.
    click('添加批注')
    command('click', '[data-testid=development-app] [data-element="home.title"]')
    command('fill', '[data-testid=development-comment] textarea', '暂未提交的批注')
    command('click', 'aside[data-open=true] header button[aria-label=关闭]')
    wait("!document.querySelector('aside[data-open=true]') && document.querySelector('aside').getAnimations().every(a=>a.playState==='finished')")
    command('focus', '[data-preview-open="' + original + '"]');command('press','Enter');settled()
    assert evaluate("document.querySelector('[data-testid=development-comment] textarea')?.value==='暂未提交的批注'")
    click('结束批注')
    click('选择引用')
    command('click', '[data-testid=development-app] [data-element="home.title"]')
    wait("!!document.querySelector(':is([data-testid=task-composer],.task-composer) [data-testid=context-references]')")
    assert evaluate("document.querySelector(':is([data-testid=task-composer],.task-composer) [data-testid=context-references]').textContent.includes('v1')")
    command('fill', '[data-primary-editor=true]', '把标题改为“今晚一起发现”')
    no_overflow();screenshot('conversation-content/desktop-reference.png')
    command('press', 'Enter')
    wait(f"{latest}.status==='succeeded'&&{latest}.references?.[0]?.artifactId==='{original}'")
    revised = evaluate(latest + '.artifactId')
    revised_task = evaluate(latest + '.id')
    assert evaluate(f"{store}.artifacts.find(a=>a.id==='{revised}').previousArtifactId==='{original}'")
    assert evaluate(f"{store}.artifacts.find(a=>a.id==='{revised}').development.changes['home.title']==='今晚一起发现'")
    assert evaluate("!document.querySelector(':is([data-testid=task-composer],.task-composer) [data-testid=context-references]')")
    command('click', '[data-turn-id="' + revised_task + '"] [data-testid=context-references] button[title]')
    settled()
    assert evaluate("document.querySelector('aside[data-open=true] header').textContent.includes('v1')")
    # A stale reference is retained after rejection, with no retargeting or task creation.
    click('选择引用')
    command('click', '[data-testid=development-app] [data-element="home.title"]')
    command('fill', '[data-primary-editor=true]', '把标题改为“不能写到新版”')
    command('press', 'Enter')
    wait("document.body.textContent.includes('恢复本次内容')")
    assert evaluate(f"{latest}.id==='{revised_task}'")
    assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='把标题改为“不能写到新版”'")
    command('reload');wait("window.__TEAM_APP__?.ready===true")
    assert evaluate("!document.querySelector('aside[data-open=true]')")
    assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='把标题改为“不能写到新版”'")
    assert evaluate("!!document.querySelector(':is([data-testid=task-composer],.task-composer) [data-testid=context-references]')")
    desktop('settings');click('外观');click('深色')
    command('click','[data-settings-dialog] button[aria-label=关闭]');wait("!document.querySelector('[data-settings-dialog]')")
    desktop('task/' + revised_task)
    wait("document.documentElement.dataset.theme==='dark'")
    command('set', 'media', 'dark', 'reduced-motion')
    no_overflow();screenshot('conversation-content/desktop-recovery-dark.png')
    command('set', 'media', 'light')
    desktop('settings');click('外观');click('浅色')
    command('click','[data-settings-dialog] button[aria-label=关闭]');wait("!document.querySelector('[data-settings-dialog]')")
    desktop('task/' + revised_task)
    check('context feedback: fixed v1 selection, linked v2 result, historical source opening, stale rejection and refresh-safe failed draft')
    # Escape cancels a pointer resize without closing the active preview.
    evaluate("document.querySelector('[data-preview-open=\""+revised+"\"]').scrollIntoView({block:'center',behavior:'instant'})")
    command('click', '[data-preview-open="' + revised + '"]');settled()
    before = evaluate("Number(document.querySelector('[role=separator]').getAttribute('aria-valuenow'))")
    bounds = evaluate("(()=>{const r=document.querySelector('[role=separator]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()")
    command('mouse', 'move', str(round(bounds['x'])), str(round(bounds['y'])))
    command('mouse', 'down')
    command('mouse', 'move', str(round(bounds['x'] - 100)), str(round(bounds['y'])))
    command('press', 'Escape')
    command('mouse', 'up')
    wait("document.querySelector('aside[data-open=true]')&&document.querySelector('[data-dragging]').dataset.dragging==='false'")
    assert abs(evaluate("Number(document.querySelector('[role=separator]').getAttribute('aria-valuenow'))") - before) <= 1
    check('artifact view keeps unsaved annotation; pointer resize cancellation restores the previous width')

    command('set', 'viewport', '390', '844')
    mobile('task', '?id=' + revised_task)
    command('fill', '[data-primary-editor=true]', '解释一下这个按钮？')
    evaluate("document.querySelector('[data-preview-open=\""+revised+"\"]').scrollIntoView({block:'center',behavior:'instant'})")
    command('click', '[data-preview-open="' + revised + '"]')
    wait("!!document.querySelector('.mobile-preview')")
    click('选择引用')
    command('click', '[data-testid=development-app] [data-element="home.action"]')
    wait("!document.querySelector('.mobile-preview')&&!!document.querySelector('[data-testid=context-references]')")
    wait("document.activeElement===document.querySelector('[data-primary-editor=true]')")
    assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='解释一下这个按钮？'")
    assert evaluate("document.querySelector(':is([data-testid=task-composer],.task-composer) [data-testid=context-references]').textContent.includes('v2')")
    no_overflow();screenshot('conversation-content/mobile-reference.png')
    command('reload')
    wait("!!document.querySelector(':is([data-testid=task-composer],.task-composer) [data-testid=context-references]')")
    assert evaluate("!document.querySelector('.mobile-preview')&&document.querySelector('[data-primary-editor=true]').dataset.editorSource==='解释一下这个按钮？'")
    # Mobile local view state survives full-screen close/reopen and preserves the main draft.
    open_composer_context(command,evaluate)
    command('click', ':is([data-testid=task-composer],.task-composer) [data-testid=context-references] .reference-source[role=button]')
    wait("!!document.querySelector('.mobile-preview')")
    click('添加批注')
    command('click', '[data-testid=development-app] [data-element="home.action"]')
    command('fill', '[data-testid=development-comment] textarea', '手机未提交的批注')
    wait("document.querySelector('[data-testid=development-comment] .primary')?.getAttribute('disabled')!=='true'")
    command('click', '.mobile-preview .preview-head [role=button][aria-label=关闭]')
    evaluate("document.querySelector('[data-preview-open=\""+revised+"\"]').scrollIntoView({block:'center',behavior:'instant'})")
    command('click', '[data-preview-open="' + revised + '"]')
    # uni-textarea restores its native value after the surrounding view mounts.
    wait("document.querySelector('[data-testid=development-comment] textarea')?.value==='手机未提交的批注'")
    command('set', 'viewport', '390', '520');no_overflow()
    screenshot('conversation-content/mobile-comment-short.png')
    command('click', '.mobile-preview .preview-head [role=button][aria-label=关闭]')
    command('set', 'viewport', '390', '844')
    command('fill', '[data-primary-editor=true]', '把按钮改为“再发现一次”')
    command('click', ':is([data-testid=task-composer],.task-composer) .composer-submit')
    wait(f"{latest}.status==='succeeded'&&{latest}.references?.[0]?.artifactId==='{revised}'")
    mobile_result = evaluate(latest + '.artifactId')
    assert evaluate(f"{store}.artifacts.find(a=>a.id==='{mobile_result}').development.changes['home.action']==='再发现一次'")
    assert evaluate("!document.querySelector('.mobile-preview')"), 'new version must not reopen a closed preview'
    check('mobile context feedback: draft and fixed reference restore, one full-screen view, unsaved annotation, short viewport and linked revision')

    command('click', '[data-preview-open="' + mobile_result + '"]')
    wait("!!document.querySelector('.mobile-preview')")
    click('创建分享')
    wait("location.hash.includes('/pages/share/index')")
    wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).shares.at(-1).views>=1")
    assert evaluate("document.querySelector('[data-testid=share-access]')?.textContent.includes('访问次数')")
    click('复制分享链接');wait("document.querySelector('[class*=toast]')?.textContent.includes('分享链接已复制')")
    assert evaluate("!!document.querySelector('[data-testid=context-references]') && !document.querySelector('[data-testid=context-references] :is(button,[role=button])')")
    assert evaluate(f"{store}.shares.at(-1).artifact.references[0].artifactId==='{revised}'")
    no_overflow();screenshot('conversation-content/mobile-share.png')
    command('set','viewport','320','568')
    assert evaluate("(()=>{const actions=document.querySelector('.share-actions'),r=actions.getBoundingClientRect();return r.top>=56&&r.bottom<=innerHeight&&document.documentElement.scrollWidth<=innerWidth})()")
    screenshot('conversation-content/mobile-share-320.png')
    click('撤销分享');wait("!!document.querySelector('.confirm-mask.is-open [role=dialog][aria-label=撤销分享]')")
    click('取消');wait("!document.querySelector('.confirm-mask.is-open [role=dialog][aria-label=撤销分享]')")
    assert evaluate(f"!{store}.shares.at(-1).revoked")
    click('撤销分享');wait("!!document.querySelector('.confirm-mask.is-open [role=dialog][aria-label=撤销分享]')")
    click('确认撤销');wait(store+".shares.at(-1).revoked===true && document.body.innerText.includes('分享不存在')")
    check('shared result keeps copy/revoke actions above the full preview at 320px, confirms mobile revocation and exposes no execution controls')
    verify_message_references(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check)


def verify_artifact_details(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check):
    """Regress element drafts, source reveals and toolbar fit at actual pane widths."""
    (Path(__file__).resolve().parents[1] / 'reports/conversation-details').mkdir(exist_ok=True)
    store = STORE
    composer = ':is([data-testid=task-composer],.task-composer)'
    app = '[data-testid=development-app]'
    editor = '[data-testid=development-comment] textarea'

    click = role_clicker(command)

    def assert_draft(value):
        wait("document.querySelector(" + json.dumps(editor) + ")?.value===" + json.dumps(value))

    def pick(element):
        selector = app + ' [data-element="' + element + '"]'
        # Editing a lower element scrolls the preview. Keep the next target below
        # its sticky provenance/toolbar before testing the real pointer action.
        evaluate('document.querySelector(' + json.dumps(selector) + ').scrollIntoView({block:"center",inline:"nearest"})')
        wait('(()=>{const b=document.querySelector(' + json.dumps(selector) + '),r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()')
        command('click', selector)

    def toolbar_fits(touch=False):
        assert evaluate("""(()=>{const bar=document.querySelector('[data-testid=development-toolbar]'),r=bar.getBoundingClientRect();return bar.scrollWidth<=bar.clientWidth+1&&Array.from(bar.querySelectorAll('button,[role=button]')).filter(b=>b.getBoundingClientRect().width>0).every(b=>{const t=b.getBoundingClientRect();return t.left>=r.left&&t.right<=r.right+1%s})})()""" % ('&&t.width>=44&&t.height>=44' if touch else '')), 'toolbar primary controls must fit without horizontal scrolling'
        no_overflow()

    command('set', 'viewport', '1280', '900')
    reset_desktop(desktop, click, wait)
    command('fill', '[data-primary-editor=true]', '直接开发一个亲子猜猜应用')
    command('press', 'Enter')
    wait(f"{store}.tasks[0].status==='succeeded'&&{store}.tasks[0].development?.stage==='build'")
    task = evaluate(store + '.tasks[0].id')
    artifact = evaluate(store + '.tasks[0].artifactId')
    command('click', '[data-preview-open="' + artifact + '"]')
    wait("document.querySelector('aside[data-open=true]')?.getAnimations().every(a=>a.playState==='finished')")
    toolbar_fits()
    click('添加批注');pick('home.title')
    command('fill', editor, '标题尚未保存')
    pick('home.action');command('fill', editor, '按钮尚未保存')
    pick('home.title');assert_draft('标题尚未保存')
    command('click', '[data-testid=development-comment] button[aria-label=关闭]')
    pick('home.action');assert_draft('按钮尚未保存')
    click('结束批注')
    command('click', app + ' nav button:nth-child(2)')
    click('选择引用');pick('topics.title')
    command('click', app + ' nav button:first-child')
    click('页面描述')
    command('click', 'aside[data-open=true] header button[aria-label=关闭]')
    # Closing changes composer width; click the summary only once its target is stationary.
    wait("!document.querySelector('aside[data-open=true]')&&(!document.querySelector('aside[data-open=false]')||document.querySelector('aside[data-open=false]').getAnimations().every(a=>a.playState==='finished'))")
    open_composer_context(command,evaluate)
    command('click', composer + ' [aria-label^="查看引用摘要"]')
    wait("!!document.querySelector('" + composer + " [data-testid=reference-summary]')")
    assert evaluate("document.querySelector('" + composer + " [data-testid=reference-summary] p').textContent.trim().length>0")
    click('查看来源')
    wait("!!document.querySelector('" + app + " [data-element=\"topics.title\"][data-reference-highlight=true]')")
    assert evaluate("document.querySelector('aside[data-open=true] header').textContent.includes('v1')")
    screenshot('conversation-details/desktop-source.png')
    command('focus', '[role=separator]');command('press', 'Home')
    wait("!document.querySelector('aside[data-open=true]')?.getAnimations({subtree:true}).some(a=>a.playState==='running'&&a.effect?.getTiming().iterations!==Infinity)")
    toolbar_fits()
    click('显示选项')
    command('find', 'role', 'menuitem', 'click', '--name', '全部页面', '--exact')
    wait("document.querySelectorAll('" + app + "').length===0")
    click('显示选项')
    command('find', 'role', 'menuitem', 'click', '--name', '体验页面', '--exact')
    wait("!!document.querySelector('" + app + "')")
    click('显示选项');command('press', 'Escape')
    wait("document.activeElement?.getAttribute('aria-label')==='显示选项'")
    command('set', 'media', 'light', 'reduced-motion')
    screenshot('conversation-details/desktop-toolbar-narrow.png')
    command('set', 'media', 'light')
    desktop('settings');click('外观');click('深色')
    command('click','[data-settings-dialog] button[aria-label=关闭]');wait("!document.querySelector('[data-settings-dialog]')")
    desktop('task/' + task)
    command('click', '[data-preview-open="' + artifact + '"]')
    wait("document.documentElement.dataset.theme==='dark'&&!!document.querySelector('aside[data-open=true]')")
    wait("document.querySelector('aside[data-open=true]')?.getAnimations().every(a=>a.playState==='finished')")
    toolbar_fits()
    screenshot('conversation-details/desktop-toolbar-dark.png')
    desktop('settings');click('外观');click('浅色')
    command('click','[data-settings-dialog] button[aria-label=关闭]');wait("!document.querySelector('[data-settings-dialog]')")
    check('desktop artifact details: per-element drafts, inspectable source summary, fixed page reveal, container-fit toolbar and menu focus restoration')

    command('set', 'viewport', '390', '844')
    mobile('task', '?id=' + task)
    assert evaluate("""(()=>{const outer=document.querySelector('.followup-composer'),editor=outer.querySelector('.editor'),a=outer.getBoundingClientRect(),b=editor.getBoundingClientRect();return Math.abs(a.left-b.left)<.5&&Math.abs(a.right-b.right)<.5})()"""), 'empty context must retain the aligned mobile composer boundary'
    command('fill', '[data-primary-editor=true]', '手机主输入草稿')
    command('click', '[data-preview-open="' + artifact + '"]')
    wait("!!document.querySelector('.mobile-preview')")
    toolbar_fits(True)
    click('添加批注');pick('home.title');command('fill', editor, '手机标题草稿')
    wait("document.querySelector('[data-testid=development-comment] .primary')?.getAttribute('disabled')!=='true'")
    pick('home.action');command('fill', editor, '手机按钮草稿')
    wait("document.querySelector('[data-testid=development-comment] .primary')?.getAttribute('disabled')!=='true'")
    command('scroll', 'up', '700', '--selector', '.dev-scroll')
    pick('home.title');assert_draft('手机标题草稿')
    click('结束批注')
    command('click', app + ' [role=navigation] [role=button]:nth-child(2)')
    click('选择引用');pick('topics.title')
    wait("!document.querySelector('.mobile-preview')")
    open_composer_context(command,evaluate)
    command('click', composer + ' [aria-label^="查看引用摘要"]')
    wait("!!document.querySelector('" + composer + " [data-testid=reference-summary]')")
    assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='手机主输入草稿'")
    screenshot('conversation-details/mobile-summary.png')
    click('查看来源')
    wait("!!document.querySelector('" + app + " [data-element=\"topics.title\"][data-reference-highlight=true]')")
    screenshot('conversation-details/mobile-source.png')
    for width in (320,390,430):
        command('set', 'viewport', str(width), '640')
        if width==320:
            assert evaluate("(()=>{const head=document.querySelector('.mobile-preview .preview-head'),title=document.querySelector('.mobile-preview .preview-title');return head.getBoundingClientRect().height>=80&&title.getBoundingClientRect().width>=120&&document.documentElement.scrollWidth<=innerWidth})()")
            screenshot('conversation-details/mobile-artifact-header-320.png')
        toolbar_fits(True)
    click('显示选项');click('全部页面')
    wait("document.querySelectorAll('" + app + "').length===0")
    click('显示选项');click('体验页面')
    wait("!!document.querySelector('" + app + "')")
    command('click', app + ' [role=navigation] [role=button]:first-child')
    click('添加批注');pick('home.action');assert_draft('手机按钮草稿')
    command('click', '.mobile-preview .preview-head [role=button][aria-label=关闭]')
    open_composer_context(command,evaluate)
    command('click', composer + ' [data-testid=context-references] [role=button]:first-child')
    wait("!!document.querySelector('" + app + " [data-element=\"topics.title\"][data-reference-highlight=true]')")
    command('click', '.mobile-preview .preview-head [role=button][aria-label=关闭]')
    assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='手机主输入草稿'")
    check('mobile artifact details: independent annotation drafts, touch-readable summary, repeated source reveal, 320px two-row preview header, 44px controls and 320–430px toolbar fit')


def verify_message_references(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check):
    """Exercise the compact history presentation without bypassing source/summary actions."""
    click = role_clicker(command)
    command('set','viewport','1440','900')
    reset_desktop(desktop,click,wait)
    install_long_fixture(command,evaluate,wait)
    root='[data-turn-id="example-project-32"] [data-presentation=message]'
    source=root+' :is(button[title],.reference-source)'
    toggle=root+' [aria-controls]'
    more=root+' [aria-label^="更多引用"]'
    def js(selector): return 'document.querySelector('+json.dumps(selector)+')'
    def summary(): return js(root+' [data-testid=reference-summary]')
    for client,width,height,theme in [('desktop',1440,900,'light'),('desktop',1440,900,'dark'),('mobile',390,844,'light'),('mobile',390,844,'dark'),('mobile',320,568,'light'),('mobile',834,1112,'light'),('mobile',1180,820,'dark')]:
        # Theme changes use the visible settings owner, not a DOM style override.
        desktop('settings');click('外观');click('深色' if theme=='dark' else '浅色')
        command('click','[role=dialog][aria-label=设置] button[aria-label=关闭]')
        wait("!document.querySelector('[role=dialog][aria-label=设置]')")
        if client=='mobile' and width==390 and theme=='light':
            evaluate("(()=>{const key='team-harness.demo.v1',data=JSON.parse(localStorage.getItem(key));data.notice='跨页面设置已保存';localStorage.setItem(key,JSON.stringify(data))})()")
        command('set','viewport',str(width),str(height))
        if client=='desktop': desktop('task/example-project-32')
        else: mobile('task','?id=example-project-32')
        wait('!!'+js(root))
        if client=='mobile' and width==390 and theme=='light': wait("document.querySelector('[data-testid=toast]')?.textContent.includes('跨页面设置已保存')")
        if client=='mobile': wait("!document.querySelector('[data-testid=toast]')")
        wait("document.fonts.status==='loaded'")
        command('scrollintoview',source)
        assert evaluate(js(root)+'.querySelectorAll("[data-reference-id]").length===2')
        assert evaluate(js(more)+".textContent.trim()==='+1'")
        assert evaluate('!'+summary())
        if client=='desktop':
            hover='[data-testid=reference-hover]'
            before=evaluate('(()=>{const r='+js(source)+'.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()')
            command('hover',source);wait('!!'+js(hover)+' && '+js(hover)+'.dataset.placement && getComputedStyle('+js(hover)+').visibility==="visible"')
            assert evaluate(js(hover)+'.textContent.trim().length>12 && '+js(hover)+'.getAttribute("aria-hidden")==="true"'),'the hover card contains the recorded reference without duplicating accessible text'
            assert evaluate('(()=>{const r='+js(source)+'.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()')==before,'the hover preview does not shift the message'
            assert evaluate('(()=>{const r='+js(hover)+'.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})()'),'the floating preview stays within the viewport'
            if theme=='light': screenshot('message-references/desktop-hover-light.png')
            heading=hover+' [data-reference-hover-open]';command('hover',heading);command('click',heading)
            wait("document.querySelector('aside[data-open=true]')?.textContent.includes('v2')")
            command('click','aside[data-open=true] header button[aria-label=关闭]');wait("!document.querySelector('aside[data-open=true]')")
            wait('document.activeElement==='+js(source))
            command('hover',source);wait('!!'+js(hover)+' && '+js(hover)+'.dataset.placement')
            command('hover',more);wait('!'+js(hover))
        # The entire card is no longer a filled surface or an inner scroll area.
        assert evaluate('getComputedStyle('+js(root)+").overflowY==='visible'")
        assert evaluate('getComputedStyle('+js(root+' [data-reference-id]')+").backgroundColor==='rgba(0, 0, 0, 0)'")
        if client=='mobile':
            evaluate(js(source)+'.dispatchEvent(new PointerEvent("pointerover",{bubbles:true,pointerType:"touch"}))')
            assert evaluate('!document.querySelector("[data-testid=reference-hover]")'),'touch does not leave a pointer-only preview open'
            assert evaluate(js(root)+'.querySelectorAll(":is(button,[role=button])").length===5')
            assert evaluate('Array.from('+js(root)+'.querySelectorAll(":is(button,[role=button])")).every(b=>{const r=b.getBoundingClientRect();return r.height>=44&&r.width>=44})'), 'independent 44px targets'
            assert evaluate('(()=>{const a='+js(source)+'.getBoundingClientRect(),b='+js(toggle)+'.getBoundingClientRect();return a.right<=b.left+.5})()'), 'source and summary targets must not overlap'
        no_overflow();screenshot(f'message-references/{client}-{width}-{theme}.png')
        command('click',more)
        wait(js(root)+'.querySelectorAll("[data-reference-id]").length===3')
        command('click',root+' [aria-label^="收起引用"]')
        wait(js(root)+'.querySelectorAll("[data-reference-id]").length===2')
        command('focus',toggle);command('press','Enter')
        wait('!!'+summary())
        assert evaluate(summary()+'.textContent.includes("v2") && '+summary()+'.textContent.trim().length>12')
        no_overflow()
        if width in (1440,390): screenshot(f'message-references/{client}-{width}-{theme}-summary.png')
        command('press','Enter');wait('!'+summary())
        assert evaluate('document.activeElement==='+js(toggle))
        command('focus',source);command('press','Enter')
        preview='aside[data-open=true]' if client=='desktop' else '.mobile-preview'
        wait('!!'+js(preview))
        assert evaluate(js(preview)+'.textContent.includes("v2")'), 'history opens its pinned version'
        close=preview+(' header button[aria-label=关闭]' if client=='desktop' else ' .preview-head [role=button][aria-label=关闭]')
        command('click',close);wait('!'+js(preview))
        wait('document.activeElement==='+js(source))
    check('message references: two chips/+N, transparent surface, keyboard summary, fixed v2 source and focus return; 320/390/834/1180px, both themes and independent 44px mobile targets')
    # A persisted fixture supplies long content; interaction and layout still use the real UI.
    title='亲子项目跨页面与多轮协作的需求验收及可访问性说明' * 4
    fixture={'id':'message-reference-fixture','name':'引用与附件布局说明.txt','size':24,'type':'text/plain','excerpt':'附件内容校验：文件保持独立预览。'}
    evaluate("(()=>{const key='team-harness.demo.v1',state=JSON.parse(localStorage.getItem(key)),task=state.tasks.find(t=>t.id==='example-project-32');task.references[0].title="+json.dumps(title)+";task.attachments=["+json.dumps(fixture)+"];localStorage.setItem(key,JSON.stringify(state));return true})()")
    for client,width,height in [('desktop',1440,900),('mobile',320,568)]:
        command('set','viewport',str(width),str(height))
        if client=='desktop':desktop('task/example-project-32')
        else:mobile('task','?id=example-project-32')
        command('reload');wait('!!'+js(source))
        assert evaluate(js(source)+'.getAttribute("aria-label").includes('+json.dumps(title)+')')
        name=root+' :is([class*=referenceName],.reference-name)'
        assert evaluate('getComputedStyle('+js(name)+').textOverflow==="ellipsis" && '+js(name)+'.scrollWidth>'+js(name)+'.clientWidth'), 'long names truncate within the chip'
        version=root+' :is(small,.reference-version)'
        assert evaluate('(()=>{const a='+js(source)+'.getBoundingClientRect(),b='+js(version)+'.getBoundingClientRect();return b.left>=a.left&&b.right<=a.right+.5})()'), 'fixed version must remain visible beside a truncated title'
        evaluate(js(toggle)+".scrollIntoView({block:'center',behavior:'instant'})")
        command('click',toggle);wait('!!'+summary())
        assert evaluate(summary()+'.textContent.includes('+json.dumps(title)+')')
        no_overflow();screenshot(f'message-references/{client}-long-title-summary.png')
        evaluate(js(toggle)+".scrollIntoView({block:'center',behavior:'instant'})")
        command('click',toggle);wait('!'+summary())
        file='[data-turn-id="example-project-32"] [data-message-file-preview]'
        wait('!!'+js(file))
        assert evaluate('!'+js(file)+'.closest("[data-testid=user-bubble]")'), 'attachments are outside the text bubble'
        command('focus',file);command('press','Enter')
        wait("document.querySelector('[data-testid=workspace-attachment]')?.textContent.includes('附件内容校验')")
        no_overflow();screenshot(f'message-references/{client}-attachment-preview.png')
        command('press','Escape')
        wait("!document.querySelector('[data-testid=workspace-attachment]')")
        wait('document.activeElement==='+js(file))
    check('message references: long title truncates accessibly, full summary remains readable at 320px; external attachment preview and keyboard focus return on both clients')
