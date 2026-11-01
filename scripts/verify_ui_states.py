"""Surface states across desktop, tablet and phone.

Conversation journeys and general overlay lifecycles remain in assistant-ui and
motion. This suite owns navigation layering and responsive turn panels.
"""
import json
from verify_helpers import role_clicker, install_long_fixture


def verify_ui_states(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check):
    install_long_fixture(command,evaluate,wait)
    click = role_clicker(command)

    def settled():
        wait("!document.querySelector('.ms-popover-enter-active,.ms-popover-leave-active') && document.getAnimations().every(a=>a.effect?.getTiming().iterations===Infinity||a.playState==='finished'||a.playState==='paused')")

    def shot(name):
        settled()
        no_overflow()
        screenshot('ui-states/' + name + '.png')

    def dismiss():
        command('press', 'Escape')
        settled()

    def theme(value, phone):
        # Deterministic fixture setup; interactions below use real controls.
        evaluate("(()=>{const key='team-harness.demo.v1',s=JSON.parse(localStorage.getItem(key));s.theme=" + json.dumps(value) + ";localStorage.setItem(key,JSON.stringify(s))})()")
        command('reload')
        if phone:
            wait("!!document.querySelector('.screen') && document.querySelector('.screen').classList.contains('dark') === " + str(value == 'dark').lower())
        else:
            wait("window.__TEAM_APP__?.ready===true && document.documentElement.dataset.theme==='" + value + "'")

    def turns(compact=False):
        if compact:
            click('任务操作')
            wait("!!document.querySelector('.ms-sheet')")
            settled()
        click('轮次')
        wait("!!document.querySelector('.turn-sheet')")
        settled()

    command('set', 'viewport', '834', '1112')
    mobile('task', '?id=example-project-32')
    theme('light', True)
    wait("!!document.querySelector('.turn-navigation-trigger')")
    assert evaluate("(()=>{const n=document.querySelector('[data-testid=task-demo-footer]'),r=n.getBoundingClientRect();return n.textContent.includes('模拟数据')&&r.height>0&&r.bottom<=innerHeight})()"), 'the mobile task footer states the simulation boundary within the viewport'
    assert evaluate("(()=>{const n=document.querySelector('.turn-navigation-trigger'),r=n.getBoundingClientRect();return r.height>=44&&getComputedStyle(n).alignItems==='center'&&getComputedStyle(n).backgroundColor==='rgba(0, 0, 0, 0)'})()"), 'tablet turn trigger alignment and neutral surface'
    turns()
    assert evaluate("(()=>{const r=document.querySelector('.turn-sheet').getBoundingClientRect();return r.width<=480&&Math.abs(r.x+r.width/2-innerWidth/2)<=1&&Math.abs(r.y+r.height/2-innerHeight/2)<=1})()"), 'tablet turn panel centered'
    shot('tablet-turns-light')
    dismiss()
    click('主导航')
    wait("!!document.querySelector('.mask.is-open')")
    settled()
    assert evaluate("(()=>{const row=document.querySelector('.drawer-history-row:has([aria-current=page])');return getComputedStyle(document.querySelector('.new-conversation-button')).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(row).backgroundColor!=='rgba(0, 0, 0, 0)'&&getComputedStyle(row.querySelector('[aria-current=page]')).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(row.querySelector('.ms-symbol')).borderTopWidth==='0px'})()"), 'single selected row surface without nested button fill'
    shot('tablet-navigation-light')
    dismiss()
    command('set', 'viewport', '320', '568')
    wait("!!document.querySelector('[data-testid=persistent-demo-label]')")
    evaluate("document.querySelector('[data-turn-id]').scrollIntoView({block:'start'})")
    wait("!!document.querySelector('[data-testid=chat-latest]')")
    assert evaluate("getComputedStyle(document.querySelector('[data-testid=task-demo-footer]')).display==='none'"), 'the short viewport keeps space for the composer'
    assert evaluate("(()=>{const n=document.querySelector('[data-testid=persistent-demo-label]'),r=n.getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()"), 'the simulation label remains visible in the compact task header'
    click('任务操作')
    wait("!!document.querySelector('.task-actions .ms-sheet')")
    click('全局搜索')
    wait("document.activeElement===document.querySelector('.gs-search input')")
    command('press','Escape')
    wait("!document.querySelector('.gs-panel') && document.activeElement===document.querySelector('.task-actions .ms-trigger')")
    turns(True)
    assert evaluate("(()=>{const r=document.querySelector('.turn-sheet').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1&&r.width<=innerWidth})()"), 'short phone panel stays in viewport'
    shot('phone-turns-short-light')
    dismiss()
    wait("!document.querySelector('.turn-sheet')")
    assert evaluate("document.activeElement.getAttribute('aria-label')==='任务操作'"), 'phone focus returns to reachable trigger'
    command('set', 'media', 'light', 'reduced-motion')
    turns(True)
    assert evaluate("[...document.querySelectorAll('.turn-mask,.turn-sheet')].every(n=>getComputedStyle(n).transitionDuration==='0s')"), 'reduced motion removes panel transitions'
    dismiss()
    command('set', 'media', 'light')
    command('set', 'viewport', '1024', '768')
    click('参与者')
    wait("!!document.querySelector('.participants-panel')")
    settled()
    assert evaluate("document.querySelector('.participants-panel').getBoundingClientRect().width<=480"), 'tablet participant panel stays compact'
    shot('tablet-participants-light')
    dismiss()
    theme('dark', True)
    turns()
    shot('tablet-turns-dark-landscape')
    command('set', 'viewport', '390', '844')
    shot('phone-turns-dark')
    dismiss()
    assert evaluate("document.activeElement.getAttribute('aria-label')==='任务操作'"), 'resizing open panel restores focus to new compact trigger'
    check('ui-states: tablet/phone neutral and selected surfaces, centered/short panels, responsive focus and reduced motion')

    command('set', 'viewport', '1440', '900')
    desktop('task/example-project-32')
    assert evaluate("(()=>{const n=document.querySelector('[data-testid=task-demo-footer]'),r=n.getBoundingClientRect();return n.textContent.includes('模拟数据')&&r.height>0&&r.bottom<=innerHeight})()"), 'the desktop task footer states the simulation boundary within the viewport'
    for value in ('light', 'dark'):
        theme(value, False)
        for label, name in [('工作空间', 'workspace'), ('关联内容', 'related')]:
            selector = json.dumps('button[aria-label="' + label + '"]')
            command('mouse', 'move', '900', '0')
            settled()
            assert evaluate('getComputedStyle(document.querySelector(' + selector + ")).backgroundColor==='rgba(0, 0, 0, 0)'"), label + ' neutral'
            command('focus', json.loads(selector))
            assert evaluate('document.activeElement===document.querySelector(' + selector + ')'), label + ' keyboard focus'
            command('press', 'Enter')
            wait('document.querySelector(' + selector + ").getAttribute('aria-expanded')==='true'")
            settled()
            assert evaluate('getComputedStyle(document.querySelector(' + selector + ")).backgroundColor!=='rgba(0, 0, 0, 0)'"), label + ' open surface'
            shot('desktop-' + name + '-' + value)
            dismiss()
            assert evaluate('document.activeElement===document.querySelector(' + selector + ')'), label + ' focus restored'
    theme('light', False)
    if evaluate("document.querySelector('aside').getBoundingClientRect().width>69"):
        click('展开或收起导航')
    wait("document.querySelector('aside').getBoundingClientRect().width<=69")
    click('成果')
    settled()
    assert evaluate("getComputedStyle(document.querySelector('aside nav button[aria-current=page]')).backgroundColor==='rgba(55, 53, 47, 0.06)'"), 'collapsed navigation selected surface'
    shot('desktop-navigation-collapsed')
    desktop('task/example-project-32')
    command('set', 'viewport', '600', '900')
    wait("!!document.querySelector('button[aria-label=轮次]')")
    command('mouse', 'move', '400', '800')
    settled()
    assert evaluate("getComputedStyle(document.querySelector('button[aria-label=轮次]')).backgroundColor==='rgba(0, 0, 0, 0)'"), 'compact desktop turn trigger neutral surface'
    click('轮次')
    shot('desktop-turns-compact')
    dismiss()
    check('ui-states: desktop light/dark neutral/open surfaces, keyboard access and return, collapsed selected state and compact turns')
