"""Reader hierarchy and bounded chapter navigation through compiled product controls."""
from verify_helpers import role_clicker, install_long_fixture


def verify_related_menu(command,evaluate,wait,screenshot,no_overflow,phone):
    client='mobile' if phone else 'desktop'
    trigger='.task-topbar [aria-label=关联内容]' if phone else '.conversation-resources [aria-label=关联内容]'
    menu='.ms-sheet' if phone else '[role=menu]:has([data-related-option])'
    sizes=[(390,844),(834,1194),(1180,820),(320,568)] if phone else [(1440,900),(1024,400)]
    for width,height in sizes:
        command('set','viewport',str(width),str(height))
        command('click',trigger)
        wait('!!document.querySelector(\''+menu+'\')')
        wait("document.getAnimations().every(a=>a.effect?.getTiming().iterations===Infinity||a.playState==='finished')")
        assert evaluate("(()=>{const m=document.querySelector('"+menu+"'),r=m.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1})()"),'resource menu stays within the viewport'
        if phone:
            assert evaluate("Array.from(document.querySelectorAll('.ms-group')).map(n=>n.textContent).join('|')==='成果|会话上下文'"),'resource options are grouped, including after rotation'
            command('fill','.ms-search input','运行详情')
            wait("document.querySelectorAll('.ms-option').length===1")
            assert evaluate("document.querySelectorAll('.ms-group').length===1&&document.querySelector('.ms-group').textContent==='会话上下文'"),'filtered groups have no empty heading'
            command('fill','.ms-search input','')
            wait("document.querySelectorAll('.ms-option').length>8")
            command('focus','.ms-option:last-child')
            assert evaluate("(()=>{const n=document.querySelector('.ms-option:last-child').getBoundingClientRect(),s=document.querySelector('.ms-options').getBoundingClientRect();return n.top>=s.top-1&&n.bottom<=s.bottom+1&&n.height>=44})()"),'touch menu keeps its last option reachable'
        else:
            assert evaluate("(()=>{const r=document.querySelector('"+menu+"').getBoundingClientRect(),t=document.querySelector('"+trigger+"').getBoundingClientRect();return r.top>=t.bottom&&r.top-t.bottom<=12&&r.width>=280&&Math.abs(r.right-t.right)<=2})()"),'topbar menu opens below its trigger at a readable width'
            assert evaluate("['成果','会话上下文'].every(text=>Array.from(document.querySelectorAll('[role=menu] [role=presentation]')).some(n=>n.textContent===text))"),'desktop resource groups are visible'
            assert evaluate("Array.from(document.querySelectorAll('[data-related-option^=\"artifact:\"]')).every(n=>n.querySelector('small')?.textContent.match(/^v\\d+$/)&&n.closest('[role=menuitem]').querySelector('[data-icon]'))"),'artifact choices expose their version and icon'
            command('focus','[role=menuitem]:has([data-related-option="context:details"])')
            assert evaluate("(()=>{const b=document.querySelector('[data-related-option=\"context:details\"]').closest('button').getBoundingClientRect(),r=document.querySelector('"+menu+"').getBoundingClientRect();return b.top>=r.top&&b.bottom<=r.bottom})()"),'short-window resource menu can reach its last option'
        no_overflow();screenshot(f'reading-refinement/{client}-resources-{width}x{height}.png')
        command('press','Escape')
        wait('!document.querySelector(\''+menu+'\')')
        assert evaluate("document.activeElement===document.querySelector('"+trigger+"')"),'Escape returns focus to the topbar trigger'
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='阅读时保留的追问草稿'")
    command('set','viewport',*(['390','844'] if phone else ['1440','900']))
    command('click',trigger)
    wait('!!document.querySelector(\''+menu+'\')')
    if phone:
        command('fill','.ms-search input','运行详情')
        wait("document.querySelectorAll('.ms-option').length===1")
        command('click','.ms-option')
    else:
        command('focus','[role=menuitem]:has([data-related-option="context:details"])')
        command('click','[role=menuitem]:has([data-related-option="context:details"])')
    wait("!!document.querySelector('[data-resource-scroll*=\":details\"]')")
    assert evaluate("document.querySelector('[data-resource-scroll*=\":details\"]').dataset.detailTask==='example-project-32'"),'last menu option opens the current conversation details'
    command('click','.mobile-preview .preview-head [aria-label=关闭]' if phone else 'aside[data-open=true] header [aria-label=关闭]')
    wait("!document.querySelector('.mobile-preview' )" if phone else "!document.querySelector('aside[data-open=true]')")
    assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='阅读时保留的追问草稿'")


def verify_reading(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    install_long_fixture(command,evaluate,wait)
    click = role_clicker(command)
    for phone in [client=='mobile' for client in clients]:
        client='mobile' if phone else 'desktop'
        desktop('settings');click('外观');click('浅色')
        command('click','[data-settings-dialog] button[aria-label=关闭]')
        wait("!document.querySelector('[data-settings-dialog]')")
        command('set','viewport',*(['390','844'] if phone else ['1440','900']))
        mobile('task','?id=example-project-32') if phone else desktop('task/example-project-32')
        wait("document.querySelectorAll('[data-turn-id]').length===32")
        if not phone:
            assert evaluate("(()=>{const n=document.querySelector('[data-turn-id=example-project-32]');return !n.hasAttribute('data-question-continuation')&&getComputedStyle(n).minHeight==='0px'})()"), 'ordinary latest turns do not inherit the question continuation spacer'
            command('scroll','up','1300','--selector','[data-chat-scroll]')
            wait("!!document.querySelector('[data-testid=chat-latest]')")
            anchor=evaluate("(()=>{const s=document.querySelector('[data-chat-scroll]'),top=s.getBoundingClientRect().top,items=[...document.querySelectorAll('[data-turn-id]')].filter(n=>n.getBoundingClientRect().top<=top+24);const n=items.at(-1);return n?{id:n.dataset.turnId,offset:n.getBoundingClientRect().top-top}:null})()")
            assert anchor and anchor['id']!='example-project-32', 'the test must actually reach a historical turn'
            command('reload');wait('!!document.querySelector('+repr('[data-turn-id='+anchor['id']+']')+')')
            wait("(()=>{const n=document.querySelector("+repr('[data-turn-id='+anchor['id']+']')+"),s=document.querySelector('[data-chat-scroll]');return !!n&&!!s&&Math.abs(n.getBoundingClientRect().top-s.getBoundingClientRect().top-("+str(anchor['offset'])+"))<4&&!!document.querySelector('[data-testid=chat-latest]')})()")
            screenshot('reading-refinement/desktop-history-after-reload.png')
            command('click','[data-testid=chat-latest]');wait("!document.querySelector('[data-testid=chat-latest]')")
            command('reload');wait("!!document.querySelector('[data-turn-id=example-project-32]') && !document.querySelector('[data-testid=chat-latest]')")
            check('desktop historical reading anchor survives reload and following resumes after jumping to latest')
        command('fill','[data-primary-editor=true]','阅读时保留的追问草稿')
        verify_related_menu(command,evaluate,wait,screenshot,no_overflow,phone)
        source='[data-testid=turn-sources]'
        assert evaluate("document.querySelectorAll('[data-testid=turn-sources]').length===1"),'only the latest result exposes its source summary'
        command('focus',source+'>summary');command('press','Enter')
        wait("document.querySelector('[data-testid=turn-sources]').open")
        assert evaluate("(()=>{const d=document.querySelector('[data-testid=turn-sources]'),buttons=d.querySelectorAll(':is(button,[role=button])');return Number(d.querySelector('summary small').textContent)===buttons.length&&buttons[0].getClientRects().length>0})()"),'source count matches the available references'
        screenshot('reading-refinement/'+client+'-message-sources.png')
        command('press','Enter')
        wait("!document.querySelector('[data-testid=turn-sources]').open")
        command('focus','[data-preview-open=artifact-example-project-29]');command('press','Enter')
        wait("!!document.querySelector('[data-testid=document-preview] h1')")
        assert evaluate("!!document.querySelector('[data-resource-tab^=artifact][aria-selected=true]')"),'fixed delivery from a multi-turn chain has an active reader tab'
        assert evaluate("!document.querySelector('[data-testid=artifact-sources]').open"),'sources start collapsed'
        assert evaluate("document.querySelectorAll('[data-artifact-source]').length===5"),'all fixed sources remain available'
        command('click','[data-testid=artifact-sources]>summary')
        wait("document.querySelector('[data-testid=artifact-sources]').open")
        assert evaluate("Array.from(document.querySelectorAll('[data-artifact-source]')).every(n=>n.getClientRects().length>0)"),'expanded artifact sources expose every fixed reference'
        command('click','[data-testid=artifact-sources]>summary')
        assert evaluate("document.querySelector('[data-testid=artifact-sources]').getBoundingClientRect().height<=52"),'sources must not consume the first screen'
        assert evaluate("document.querySelector('[data-testid=document-preview] h1').getBoundingClientRect().top<300"),'document title appears in the first screen'
        assert evaluate("(()=>{const h=document.querySelector('[data-testid=document-preview] h1'),s=getComputedStyle(h);return parseFloat(s.fontSize)>=20&&Number(s.fontWeight)>=600})()"),'heading typography must not fall back to body defaults'
        assert evaluate("!Array.from(document.querySelectorAll('[data-document-start] :is(button,[role=button])')).some(e=>e.getClientRects().length)"),'paragraph actions are contextual'
        no_overflow();screenshot('reading-refinement/'+client+'-document.png')
        command('focus','[data-testid=document-preview] section:first-of-type')
        wait("!!document.querySelector('[data-testid=document-preview] section:first-of-type :is(button,[role=button])')?.getClientRects().length")
        command('focus','[data-testid=document-preview] section:first-of-type :is(button,[role=button]):first-of-type');command('press','Enter')
        wait("!!document.querySelector(':is([data-testid=task-composer],.task-composer) [data-testid=context-references]')")
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='阅读时保留的追问草稿'")
        if phone:
            command('focus','[data-preview-open=artifact-example-project-29]');command('press','Enter')
            wait("!!document.querySelector('[data-testid=document-preview]')")
        command('click','.mobile-preview .preview-head [aria-label=关闭]' if phone else 'aside[data-open=true] header [aria-label=关闭]')
        command('set','viewport',*(['390','568'] if phone else ['1024','600']))
        command('focus','[data-testid=project-outline]>summary')
        evaluate("(()=>{let n=document.querySelector('[data-testid=project-outline]').parentElement;while(n&&!['auto','scroll'].includes(getComputedStyle(n).overflowY))n=n.parentElement;window.__outlineScrollport=n;window.__outlineScroll=n.scrollTop})()")
        command('press','Enter')
        wait("document.querySelector('[data-testid=project-outline]').open")
        assert evaluate("Math.abs(window.__outlineScrollport.scrollTop-window.__outlineScroll)<2"),'opening the directory keeps transcript reading position'
        assert evaluate("(()=>{const s=document.querySelector('[data-testid=project-outline]>summary'),r=s.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&getComputedStyle(s).listStyleType==='none'})()"),'directory has an explicit disclosure and fits the available width'
        assert evaluate("(()=>{const m=document.querySelector('[data-testid=project-outline]'),r=m.querySelector('nav').getBoundingClientRect(),input=document.querySelector(':is([data-testid=task-composer],.task-composer)').getBoundingClientRect();return r.bottom<=input.top+1&&r.bottom<=innerHeight&&r.height>40})()"),'directory fits above the composer in a short viewport'
        assert evaluate("(()=>{const n=document.querySelector('[data-testid=project-outline] nav'),a=n.querySelector('[aria-current]');if(!a)return false;const r=n.getBoundingClientRect(),b=a.getBoundingClientRect();return b.top>=r.top-1&&b.bottom<=r.bottom+1})()"),'opening the directory reveals the current item without scrolling the transcript'
        no_overflow();screenshot('reading-refinement/'+client+'-directory.png')
        command('press','Escape')
        assert evaluate("!document.querySelector('[data-testid=project-outline]').open&&document.activeElement===document.querySelector('[data-testid=project-outline]>summary')")
        command('press','Enter');wait("document.querySelector('[data-testid=project-outline]').open")
        command('click','[data-primary-editor=true]')
        assert evaluate("!document.querySelector('[data-testid=project-outline]').open"),'outside interaction dismisses the directory'
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='阅读时保留的追问草稿'")
        if not phone:
            command('focus','[data-preview-open=artifact-example-project-29]');command('press','Enter')
            wait("!!document.querySelector('aside[data-open=true]')")
            command('focus','[data-testid=project-outline]>summary');command('press','Enter');command('press','Escape')
            assert evaluate("!!document.querySelector('aside[data-open=true]')&&!document.querySelector('[data-testid=project-outline]').open"),'Escape closes only the directory, keeping the result open'
        desktop('settings');click('外观');click('深色')
        command('click','[data-settings-dialog] button[aria-label=关闭]')
        wait("!document.querySelector('[data-settings-dialog]')")
        command('set','viewport',*(['390','844'] if phone else ['1440','900']))
        mobile('task','?id=example-project-32') if phone else desktop('task/example-project-32')
        command('focus','[data-preview-open=artifact-example-project-29]');command('press','Enter')
        wait("!!document.querySelector('[data-testid=document-preview] h1')")
        no_overflow();screenshot('reading-refinement/'+client+'-document-dark.png')
        check(client+' reader: grouped and bounded resource menu, last-option navigation, focus return, counted sources, visible heading hierarchy, draft-safe quote/back and current chapter navigation without transcript scrolling')
