"""Observe real animation progress, focus ownership and sheet leave lifecycles."""
from verify_helpers import composer_tool
def verify_motion(command,evaluate,wait,desktop,mobile,check,clients=('desktop','mobile')):
    command('set','viewport','1440','900')
    desktop('settings')
    command('find','role','button','click','--name','外观','--exact')
    command('find','role','button','click','--name','浅色','--exact')
    command('press','Escape');wait("!document.querySelector('[role=dialog]')")
    desktop()
    command('mouse','move','0','0')
    command('focus','[data-primary-editor=true]')
    wait("getComputedStyle(document.querySelector('[data-testid=task-composer-editor]')).borderColor==='rgba(0, 0, 0, 0.2)'")
    command('focus','[aria-label="展开或收起导航"]')
    wait("getComputedStyle(document.querySelector('[data-testid=task-composer-editor]')).borderColor==='rgba(0, 0, 0, 0.08)'")
    command('set','media','light','reduced-motion')
    assert evaluate("document.querySelector('[data-testid=assistant-home]')!==null && document.getAnimations().every(animation=>animation.playState!=='running')")
    command('set','media','light')
    check('composer focus contrast and simplified start-page reduced-motion behavior')

    # Actual trigger journey: placement, keyboard traversal, menu -> dialog handoff.
    command('click','[aria-label=工作空间]')
    wait("!!document.querySelector('[role=menu]')")
    wait("document.querySelector('[role=menu]')?.contains(document.activeElement)")
    assert evaluate("(()=>{const r=document.querySelector('[role=menu]').getBoundingClientRect(),a=document.querySelector('[aria-label=工作空间]').getBoundingClientRect();return r.top>=48&&r.top>=a.bottom&&r.right<=innerWidth-11})()"), 'top menus avoid desktop chrome'
    for key in ('ArrowDown','ArrowUp','Home','End'):
        command('press',key)
        assert evaluate("document.activeElement?.matches('[role=menuitem]:not(:disabled)')"), 'menu traversal stays on actions instead of the current workspace identity'
    command('press','Enter')
    wait("document.querySelector('[role=dialog][aria-label=设置]')?.contains(document.activeElement)")
    assert evaluate("!document.querySelector('[role=menu]')"), 'departing menu releases foreground semantics'
    assert evaluate("""(async()=>{document.querySelector('[role=dialog] [aria-label=关闭]').click();await new Promise(requestAnimationFrame);return !!document.querySelector('[data-overlay-state=exiting] [inert]')&&!document.querySelector('[role=dialog]')})()"""), 'dialog exits visibly but is immediately inert'
    wait("!document.querySelector('[data-overlay-state=exiting]')")
    command('click','[aria-label=工作空间]')
    wait("!!document.querySelector('[role=menu]')")
    command('press','Escape')
    wait("document.activeElement?.getAttribute('aria-label')==='工作空间'&&!document.querySelector('[role=menu]')")
    command('click','[aria-label=工作空间]')
    wait("!!document.querySelector('[role=menu]')")
    command('set','media','light','reduced-motion')
    command('press','Escape')
    wait("!document.querySelector('[data-overlay-state=exiting]')")
    command('set','media','light')
    evaluate("""(async()=>{const trigger=document.querySelector('[aria-label=工作空间]');trigger.click();await new Promise(requestAnimationFrame);trigger.click();await new Promise(requestAnimationFrame);trigger.click()})()""")
    wait("document.querySelector('[role=menu]')?.contains(document.activeElement) && document.getAnimations().every(a=>a.playState!=='running')")
    assert evaluate("document.querySelectorAll('[role=menu]').length===1 && !document.querySelector('[role=menu]').closest('[inert]')"), 'rapid menu reopening retains one interactive instance'
    command('press','Enter')
    wait("!!document.querySelector('[role=dialog]')")
    evaluate("""(async()=>{document.querySelector('[role=dialog] [aria-label=关闭]').click();await new Promise(requestAnimationFrame);const trigger=document.querySelector('button[aria-label=设置]');trigger.focus();trigger.click()})()""")
    wait("document.querySelector('[role=dialog]')?.contains(document.activeElement) && document.getAnimations().every(a=>a.playState!=='running')")
    assert evaluate("document.querySelectorAll('[role=dialog]').length===1 && !document.querySelector('[role=dialog]').inert && !document.querySelector('[data-overlay-state=exiting]')"), 'rapid dialog reopening ignores the previous exit completion'
    command('press','Escape')
    wait("!document.querySelector('[data-overlay-state=exiting]') && document.activeElement?.getAttribute('aria-label')==='设置'")
    check('desktop menu geometry, identity/action traversal, dialog handoff, inert exit, rapid menu/dialog reopening and focus return')

    if 'mobile' in clients:
        command('set','viewport','390','844')
        mobile()
        composer_tool(command,evaluate,wait,'执行位置')
        wait("document.querySelector('.ms-sheet')?.contains(document.activeElement)")
        assert evaluate("""(async()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await new Promise(requestAnimationFrame);const mask=document.querySelector('.ms-mask');return mask?.inert===true && mask.getAttribute('aria-hidden')==='true' && mask.classList.contains('ms-popover-leave-active') && document.activeElement.getAttribute('aria-label')==='执行位置'})()""")
        wait("!document.querySelector('.ms-mask')")
        command('find','role','button','click','--name','执行位置','--exact')
        wait("!!document.querySelector('.ms-sheet')")
        evaluate("location.hash='#/pages/tasks/index'")
        wait("!document.querySelector('.ms-mask')")
        command('set','media','light','reduced-motion')
        mobile()
        composer_tool(command,evaluate,wait,'执行位置')
        assert evaluate("getComputedStyle(document.querySelector('.ms-sheet')).transitionDuration==='0s'")
        command('press','Escape')
        wait("!document.querySelector('.ms-mask')")
        command('set','media','light')
        check('mobile sheet enter/leave, inert exiting controls, immediate focus return, route disposal and reduced-motion behavior')

    for client,width,height in [('desktop',1440,900),('mobile',390,844)]:
        if client not in clients: continue
        command('set','viewport',str(width),str(height))
        if client=='desktop':desktop()
        else:mobile()
        command('fill','[data-primary-editor=true]','检查多个对话过程同时展开');command('click','[data-testid=composer-send]')
        wait("!!document.querySelector('[data-reading-scope]') && JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks[0].status==='succeeded'")
        evaluate("""(()=>{const root=document.querySelector('[data-reading-scope]'),host=document.createElement('div');host.dataset.testid='turn-activity';host.dataset.motionFixture='';host.innerHTML='<div class="th-disclosure" data-open="false"><div style="height:40px">first</div></div><div class="th-disclosure" data-open="false"><div style="height:55px">second</div></div>';root.append(host)})()""")
        wait("document.querySelectorAll('[data-motion-fixture] [data-motion=true]').length===2")
        assert evaluate("""(async()=>{const nodes=[...document.querySelectorAll('[data-motion-fixture] .th-disclosure')];nodes.forEach(node=>node.dataset.open='true');await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));return nodes.every(node=>node.hasAttribute('data-layout-animating'))})()"""),'both independent process groups start their own animation'
        wait("[...document.querySelectorAll('[data-motion-fixture] .th-disclosure')].every(node=>!node.hasAttribute('data-layout-animating') && !node.style.height)")
        evaluate("document.querySelector('[data-motion-fixture]').remove()")
        check(client+' concurrent process groups each release their own animation state')

    # A real plugin teardown must also remove portaled overlays and font-owning CSS.
    command('set','viewport','1440','900')
    desktop()
    for trigger,layer in (('工作空间','[role=menu]'),('设置','[role=dialog]')):
        command('click','button[aria-label='+trigger+']')
        wait('!!document.querySelector('+repr(layer)+')')
        assert evaluate("document.querySelectorAll('style[data-plugin]').length>0")
        assert evaluate("!!document.querySelector('[data-dsh-icon-sprite]')"), 'the DSH icon sprite is owned by the active context'
        assert evaluate("(async()=>{await window.__TEAM_APP__.dispose();return !window.__TEAM_APP__.ready})()")
        wait("document.querySelector('#root').childElementCount===0 && !document.querySelector('[data-overlay-state],style[data-plugin],[data-dsh-icon-sprite]')")
        assert evaluate("(window.lottie?.getRegisteredAnimations()??[]).length===0")
        if trigger=='工作空间':
            command('reload')
            wait("window.__TEAM_APP__?.ready===true")
    check('real Cordis teardown during open menu/dialog removes portaled surfaces, plugin CSS, the icon sprite and active loading animations')
