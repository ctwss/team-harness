"""Workspace navigation, aliases and draft ownership through actual product controls."""
from verify_helpers import composer_tool

def verify_menu_loading(command,evaluate,wait,mobile,screenshot,check):
    """Sample first-use menu transitions, including with later JS unavailable."""
    import json
    from pathlib import Path
    evidence=[]
    path=Path(__file__).resolve().parents[1]/'reports/menu-loading/frames.json'
    path.parent.mkdir(parents=True,exist_ok=True)
    def click(name):
        command('find','role','button','click','--name',name,'--exact')
    def navigate(name,page):
        if not evaluate("!!document.querySelector('.mask.is-open')"):
            click('主导航')
        wait("document.querySelector('.drawer').getAnimations({subtree:true}).every(a=>a.playState==='finished')")
        # Inbox has a second toolbar entry, so use its navigation row directly.
        if page=='inbox':command('click','.drawer > .menu-item:nth-of-type(3)')
        elif page=='settings':command('click','.drawer .account-menu')
        else:click(name)
        wait("document.querySelector('.screen')?.dataset.page==="+json.dumps(page))
    for theme in ('light','dark'):
        mobile('settings');click('外观');click('浅色' if theme=='light' else '深色')
        for width,height in ((1180,820),(834,1112),(390,844)):
            command('set','viewport',str(width),str(height))
            command('set','media',theme,*(['reduced-motion'] if width==834 else []))
            # A document reload resets component/module evaluation caches.
            mobile()
            draft='菜单首访草稿 '+theme+' '+str(width)
            command('fill','[data-primary-editor=true]',draft)
            evaluate("""window.__menuFrames=[];window.__sampleMenu=true;
                requestAnimationFrame(function sample(t){
                    const screen=document.querySelector('.screen'),bar=document.querySelector('.topbar');
                    const visible=n=>!!n?.getClientRects().length&&getComputedStyle(n).visibility!=='hidden'&&getComputedStyle(n).opacity!=='0';
                    window.__menuFrames.push({t,page:screen?.dataset.page,screen:visible(screen),bar:visible(bar),
                        dark:screen?.classList.contains('dark'),rootTheme:document.documentElement.dataset.theme,
                        background:getComputedStyle(document.documentElement).backgroundColor,body:getComputedStyle(document.body).backgroundColor,
                        loading:!!document.querySelector('.uni-async-loading')});
                    if(window.__sampleMenu)requestAnimationFrame(sample)
                });window.__menuScriptCount=performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.js')).length""")
            # Menu navigation must no longer depend on a page-chunk request.
            command('network','route','**/mobile/assets/*.js','--abort')
            try:
                navigate('待处理','inbox')
                navigate('成果','artifacts')
                screenshot('menu-loading/'+theme+'-'+str(width)+'.png')
                navigate('全部任务','tasks')
                command('back');wait("document.querySelector('.screen')?.dataset.page==='artifacts'")
                command('forward');wait("document.querySelector('.screen')?.dataset.page==='tasks'")
                navigate('新任务','overview')
                wait("document.querySelector('[data-primary-editor=true]')?.dataset.editorSource==="+json.dumps(draft))
                navigate('设置','settings')
                command('press','Escape');wait("document.querySelector('.screen')?.dataset.page==='overview'")
                assert evaluate("performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.js')).length===window.__menuScriptCount"), 'menu entry code is available before navigation, even without later JS access'
            finally:
                command('network','unroute','**/mobile/assets/*.js')
                evaluate('window.__sampleMenu=false')
            frames=evaluate('window.__menuFrames')
            evidence.append({'theme':theme,'width':width,'height':height,'frames':frames})
            path.write_text(json.dumps(evidence,ensure_ascii=False,indent=2)+'\n')
            assert len(frames)>10 and all(f['screen'] and f['bar'] and not f['loading'] for f in frames), 'no empty screen, missing toolbar or system async loading frame'
            assert all(f['dark']==(theme=='dark') and f['rootTheme']==theme and f['background']==('rgb(26, 26, 26)' if theme=='dark' else 'rgb(248, 248, 247)') and f['body'] in ('rgba(0, 0, 0, 0)',f['background']) for f in frames), 'page and host theme remain consistent'
            assert {'overview','inbox','artifacts','tasks','settings'}<=set(f.get('page') for f in frames)
    command('set','media','light')
    mobile('settings');click('外观');click('浅色');command('press','Escape')
    check('cold menu navigation at 390/834/1180px in both themes: no blank frame or page script request; draft, history and reduced motion preserved (reports/menu-loading/frames.json)')

def verify_workspace_navigation(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check):
    verify_menu_loading(command,evaluate,wait,mobile,screenshot,check)
    def click(name):
        if evaluate("!!document.querySelector('.mask.is-open .drawer')"):
            wait("document.querySelector('.drawer').getAnimations({subtree:true}).every(a=>a.playState==='finished')")
        command('find','role','button','click','--name',name,'--exact')
        if name=='主导航':wait("!!document.querySelector('.mask.is-open') && document.querySelector('.drawer').getAnimations({subtree:true}).every(a=>a.playState==='finished')")
    command('set','viewport','1440','900')
    desktop()
    assert evaluate("document.querySelector('aside [data-task-icon]') && [...document.querySelectorAll('aside [data-recent-conversation-id]')].every(row=>row.querySelector('[data-task-icon] svg'))"),'every desktop task has a semantic icon'
    assert evaluate("document.querySelector('aside [data-testid=nav-tasks]').textContent==='全部任务' && document.querySelector('aside').textContent.includes('任务')")
    assert evaluate("Array.from(document.querySelector('aside nav').querySelectorAll('button')).map(e=>e.textContent.trim()).join('|')==='成果'")
    assert evaluate("document.querySelectorAll('aside [aria-label=设置]').length===1 && !document.querySelector('#workspace-launcher') && !document.querySelector('[aria-label=选择项目]')")
    command('set','viewport','1440','400')
    assert evaluate("(()=>{const h=document.querySelector('aside [class*=history]');return h.scrollHeight>h.clientHeight&&h.scrollWidth<=h.clientWidth})()"), 'short desktop history has one vertical scroll region'
    footer_top=evaluate("document.querySelector('aside footer').getBoundingClientRect().top")
    command('focus','aside [data-testid=nav-tasks]')
    assert evaluate("(()=>{const h=document.querySelector('aside [class*=history]'),n=h.querySelector('[data-testid=nav-tasks]'),r=n.getBoundingClientRect(),v=h.getBoundingClientRect();return h.scrollTop>0&&r.top>=v.top&&r.bottom<=v.bottom+1})()"), 'keyboard navigation reaches the last history action'
    assert evaluate("document.querySelector('aside footer').getBoundingClientRect().top")==footer_top
    screenshot('toolbar-scroll-20261025/desktop-short-history.png')
    command('set','viewport','1440','900')
    click('工作空间')
    wait("!!document.querySelector('[role=menu]')")
    wait("document.getAnimations().every(a=>a.effect?.getTiming().iterations===Infinity||a.playState!=='running')")
    assert evaluate("(()=>{const p=document.querySelector('[role=menu]'),identity=p.querySelector('[data-workspace-current]');return Math.abs(p.getBoundingClientRect().width-280)<1&&identity.textContent.includes('当前工作空间')&&!identity.closest('[disabled]')&&p.querySelectorAll('[role=menuitem]').length===1})()"), 'workspace identity has a readable dedicated surface and one real action'
    screenshot('search-workspace-20261025/desktop-workspace.png')
    command('find','role','menuitem','click','--name','空间信息','--exact')
    wait("!!document.querySelector('[role=dialog][aria-label=设置]') && document.querySelector('[data-panel=generalSettings]').textContent.includes('当前演示使用一个工作空间')")
    command('click','[role=dialog][aria-label=设置] button[aria-label=关闭]');wait("!document.querySelector('[role=dialog][aria-label=设置]')")
    click('新任务')
    command('fill','[data-primary-editor=true]','保留工作空间导航草稿')
    click('设置');click('协作成员')
    wait("!!document.querySelector('[data-capabilities]') && location.hash==='#/overview'")
    click('运行环境');click('工作空间资源')
    wait("document.querySelector('[data-capabilities] h2')?.textContent==='工作空间资源'")
    click('返回能力列表');wait("!!document.querySelector('[data-capabilities] [data-capability-object=workstation]')")
    command('press','Escape');wait("!document.querySelector('[data-capabilities]') && document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留工作空间导航草稿'")
    assert evaluate("document.querySelectorAll('[data-global-search-trigger]').length===1 && !!document.querySelector('[class*=windowTools] [data-global-search-trigger]') && !document.querySelector('aside [data-global-search-trigger]')"), 'global search belongs to the window toolbar'
    click('全局搜索');wait("!!document.querySelector('[role=dialog][aria-label=全局搜索]')");command('press','Escape')
    wait("document.activeElement?.hasAttribute('data-global-search-trigger')")
    for page,label in [('team','协作成员'),('machines','运行环境'),('infrastructure','运行环境')]:
        desktop(page)
        wait("!!document.querySelector('[data-capabilities]')")
        assert evaluate("document.querySelector('[data-settings-dialog] nav [aria-current=page], [data-capabilities] [aria-current=page]')?.textContent")==label
        command('press','Escape')
    desktop('team/developer');wait("document.querySelector('[data-capabilities]').textContent.includes('Nova')")
    command('press','Escape')
    desktop('machines/workstation');wait("document.querySelector('[data-capabilities]').textContent.includes('开发工作站')")
    command('press','Escape')
    desktop('tasks');assert evaluate("!document.querySelector('[class*=sectionNavigation]')")
    command('click','[data-conversation-id=example-project]');wait("location.hash==='#/task/example-project-32'")
    click('返回');wait("location.hash==='#/tasks'")
    click('新任务');command('fill','[data-primary-editor=true]','')
    composer_tool(command,evaluate,wait,'执行位置')
    command('find','role','menuitem','click','--name','管理运行环境','--exact')
    wait("document.querySelector('[data-settings-dialog] nav [aria-current=page], [data-capabilities] [aria-current=page]')?.textContent==='运行环境'");command('press','Escape')
    click('新任务');click('设置');click('协作成员')
    wait("document.querySelector('[data-settings-dialog] nav [aria-current=page], [data-capabilities] [aria-current=page]')?.textContent==='协作成员'");command('press','Escape')
    click('展开或收起导航')
    wait("Math.abs(document.querySelector('aside').getBoundingClientRect().width-68)<1 && !!document.querySelector('aside [aria-label=设置]').getClientRects().length")
    assert evaluate("(()=>{const a=document.querySelector('aside'),rows=[...a.querySelectorAll('button')].filter(b=>b.querySelector('[class*=glyph]')&&b.getClientRects().length),labels=[...a.querySelectorAll('[class*=navItem] [class*=glyph]~span,[class*=navActive] [class*=glyph]~span,[class*=newTask] [class*=glyph]~span')];return a.scrollWidth<=a.clientWidth+1&&rows.length===3&&rows.every(b=>{const r=b.getBoundingClientRect();return r.width<=44&&Math.abs(r.height-40)<=1})&&getComputedStyle(a.querySelector('[class*=newTask] [class*=glyph]')).display!=='none'&&labels.every(e=>getComputedStyle(e).display==='none')})()")
    no_overflow();screenshot('workspace-navigation/desktop-collapsed.png');click('展开或收起导航')
    screenshot('workspace-navigation/desktop-customize.png')
    desktop('artifacts');wait("document.querySelectorAll('main h2').length>0")
    assert evaluate("(()=>{const families=Array.from(document.querySelectorAll('main [data-artifact-family]')).map(e=>e.getAttribute('data-artifact-family'));return families.length===new Set(families).size})()")
    assert evaluate("Array.from(document.querySelectorAll('main [data-artifact-version-count]')).some(e=>Number(e.dataset.artifactVersionCount)>1&&e.textContent.includes('个版本'))")
    # Cards are direct preview targets; secondary navigation stays in a keyboard/touch menu.
    assert evaluate("document.querySelectorAll('main [data-artifact-family]').length===document.querySelectorAll('main [data-artifact-family] [data-preview-open]').length")
    click('成果类型');command('find','role','menuitem','click','--name','文档','--exact')
    wait("document.querySelectorAll('main [data-artifact-family]').length>0")
    assert evaluate("document.querySelectorAll('main [data-artifact-family]').length===document.querySelectorAll('[data-artifact-cover=document]').length")
    command('fill','input[aria-label=搜索成果]','不存在的成果')
    wait("document.body.textContent.includes('没有符合条件的成果')")
    click('清除筛选')
    command('focus','main [data-artifact-family] [data-preview-open]');command('press','Enter')
    wait("!!document.querySelector('aside[data-open=true] [data-testid=artifact-provenance]')")
    command('click','aside[data-open=true] header [aria-label=关闭]')
    wait("!!document.activeElement?.hasAttribute('data-preview-open')")
    check('desktop workspace identity, single settings entry, configuration aliases, grouped navigation, search, artifact families and draft retention')

    # Scroll the home content, not just the history list. Fixed navigation must
    # keep covering the viewport even when visualViewport translates the shell.
    for width,height in [(1180,600),(834,600),(390,568)]:
        command('set','viewport',str(width),str(height))
        mobile()
        wait("!!document.querySelector('.workspace-main')")
        command('scroll','down','900','--selector','.workspace-main')
        wait("document.querySelector('.workspace-main').scrollTop>0")
        assert evaluate("document.querySelector('.workspace-main').scrollTop>0 && document.querySelector('.screen').scrollTop===0"), 'home scroll belongs to content, not the workspace shell'
        assert evaluate("Math.abs(document.querySelector('.topbar').getBoundingClientRect().top)<1 && window.scrollY===0"), 'home scrolling keeps the topbar and document stable'
        if width<1180:
            click('主导航')
        wait("!!document.querySelector('.mask.is-open') && document.querySelector('.drawer').getAnimations({subtree:true}).every(a=>a.playState==='finished')")
        assert evaluate("(()=>{const d=document.querySelector('.drawer'),r=d.getBoundingClientRect(),f=d.querySelector('.account-menu').getBoundingClientRect();return Math.abs(r.top)<1&&Math.abs(r.bottom-innerHeight)<1&&innerHeight-f.bottom>=15&&innerHeight-f.bottom<=17&&d.contains(document.elementFromPoint(40,innerHeight-2))})()"), 'scrolled home has no blank strip below the sidebar'
        no_overflow();screenshot('sidebar-viewport-20261025/home-scrolled-'+str(width)+'.png')
        if width<1180:
            command('press','Escape')
            wait("!document.querySelector('.mask.is-modal')")
            assert evaluate("document.activeElement?.getAttribute('aria-label')==='主导航'"), 'navigation returns focus to the stationary toolbar'
        click('全局搜索')
        wait("!!document.querySelector('.gs-panel .gs-search input')")
        assert evaluate("(()=>{const r=document.querySelector('.gs-panel').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1})()"), 'search opens within the viewport after home scrolling'
        command('press','Escape')
        wait("document.activeElement?.hasAttribute('data-global-search-trigger')")
    check('mobile home content scroll keeps pinned/tablet/phone navigation flush with the viewport, toolbar stable, and search/focus reachable')

    command('set','viewport','390','844')
    mobile()
    assert evaluate("!document.querySelector('.bottom-nav') && !document.querySelector('.workspace-bar') && !document.querySelector('[aria-label=选择项目]')")
    assert evaluate("document.querySelectorAll('[data-global-search-trigger]').length===1 && !!document.querySelector('.topbar [data-global-search-trigger]') && !document.querySelector('.drawer [data-global-search-trigger]')"), 'mobile search stays reachable in the top toolbar'
    click('全局搜索');wait("document.activeElement===document.querySelector('.gs-search input')")
    command('press','Escape');wait("document.activeElement?.hasAttribute('data-global-search-trigger')")
    command('fill','[data-primary-editor=true]','手机导航保留草稿')
    click('主导航');wait("document.querySelector('.drawer')?.contains(document.activeElement)")
    assert evaluate("Array.from(document.querySelectorAll('.drawer [role=button]')).every(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44})")
    screenshot('workspace-navigation/mobile-drawer.png')
    command('set','viewport','390','420')
    assert evaluate("(()=>{const h=document.querySelector('.drawer-history'),d=document.querySelector('.drawer');return h.scrollHeight>h.clientHeight&&h.scrollWidth<=h.clientWidth&&d.scrollHeight<=d.clientHeight+1&&document.documentElement.scrollWidth<=innerWidth})()"), 'only mobile history scrolls; the drawer has no second scrollbar'
    footer_top=evaluate("document.querySelector('.account-menu').getBoundingClientRect().top")
    command('focus','.drawer [data-testid=nav-tasks]')
    assert evaluate("(()=>{const h=document.querySelector('.drawer-history'),r=h.querySelector('[data-testid=nav-tasks]').getBoundingClientRect(),v=h.getBoundingClientRect();return h.scrollTop>0&&r.top>=v.top&&r.bottom<=v.bottom+1})()"), 'short phone history can reach its last item'
    assert evaluate("document.querySelector('.account-menu').getBoundingClientRect().top")==footer_top
    screenshot('toolbar-scroll-20261025/mobile-short-history.png')
    command('set','viewport','390','844')
    command('click','.account-menu');click('协作成员')
    wait("!!document.querySelector('[data-capabilities]') && location.hash.includes('/pages/settings/index')")
    click('运行环境');click('工作空间资源')
    wait("document.querySelector('[data-capabilities]').textContent.includes('工作空间资源')")
    click('返回能力列表');command('press','Escape');wait("!document.querySelector('[data-capabilities]')")
    click('主导航')
    assert evaluate("document.querySelector('.drawer [data-task-icon]') && [...document.querySelectorAll('.drawer [data-recent-conversation-id]')].every(row=>row.querySelector('[data-task-icon] .team-svg-icon'))"),'every mobile task has a semantic icon'
    click('新任务');wait("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='手机导航保留草稿'")
    click('主导航');click('全部任务');wait("!!document.querySelector('#mobile-conversation-search')")
    assert evaluate("!document.querySelector('.conversation-categories')")
    command('click','[data-conversation-id=example-project]');wait("location.hash.includes('id=example-project-32')")
    click('返回');wait("location.hash.includes('/pages/tasks/index')")
    for page,label in [('team','协作成员'),('machines','运行环境'),('infrastructure','运行环境')]:
        mobile(page)
        wait("!!document.querySelector('[data-capabilities]')")
        assert evaluate("document.querySelector('[data-settings-dialog] nav [aria-current=page], [data-capabilities] [aria-current=page]')?.textContent")==label
        command('press','Escape')
    mobile('customize','?section=resources')
    wait("document.querySelector('[data-settings-dialog] nav [aria-current=page], [data-capabilities] [aria-current=page]')?.textContent==='运行环境' && document.querySelector('[data-capabilities]').textContent.includes('工作空间资源')")
    screenshot('workspace-navigation/mobile-customize.png');command('press','Escape')
    click('主导航')
    before_top=evaluate("document.querySelector('.new-conversation-button').getBoundingClientRect().top")
    click('工作空间')
    wait("!!document.querySelector('.wm-panel') && getComputedStyle(document.querySelector('.wm-panel')).visibility==='visible'")
    assert evaluate("document.querySelector('.new-conversation-button').getBoundingClientRect().top")==before_top, 'workspace menu does not push navigation rows'
    assert evaluate("(()=>{const p=document.querySelector('.wm-panel'),r=p.getBoundingClientRect();return r.width<=280&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&!!p.querySelector('[data-workspace-current]')})()"), 'workspace menu fits the phone viewport'
    assert evaluate("getComputedStyle(document.querySelector('.wm-identity')).flexDirection==='row' && document.querySelector('.wm-panel').contains(document.activeElement)"), 'workspace identity stays horizontal and the menu receives keyboard focus'
    command('press','Tab')
    assert evaluate("document.activeElement?.textContent==='空间信息'")
    screenshot('search-workspace-20261025/mobile-workspace.png')
    command('press','Escape')
    wait("!document.querySelector('.wm-panel') && document.activeElement?.getAttribute('aria-label')==='工作空间'")
    click('工作空间');click('空间信息')
    wait("location.hash.includes('/pages/settings/index') && document.body.textContent.includes('当前演示使用一个工作空间')")
    mobile();click('主导航');command('press','Escape')
    wait("document.activeElement?.getAttribute('aria-label')==='主导航'")
    command('fill','[data-primary-editor=true]','')
    mobile('artifacts');wait("document.querySelectorAll('.artifact .card-title').length>0")
    assert evaluate("(()=>{const families=Array.from(document.querySelectorAll('.artifact[data-artifact-family]')).map(e=>e.getAttribute('data-artifact-family'));return families.length===new Set(families).size})()")
    assert evaluate("Array.from(document.querySelectorAll('.artifact .tag')).some(e=>e.textContent.includes('个版本'))")
    command('set','viewport','320','568');wait("document.querySelectorAll('.artifact .card-title').length>0")
    assert evaluate("(()=>{const box=document.querySelector('.artifact-thumbnail'),inner=box.firstElementChild;return inner.getBoundingClientRect().right<=box.getBoundingClientRect().right+1&&box.getBoundingClientRect().height<=131})()")
    no_overflow();screenshot('workspace-navigation/mobile-artifacts-320.png')
    command('set','viewport','390','844');mobile()
    no_overflow()
    check('mobile unified drawer, 44px controls, workspace information, search focus, aliases, artifact families, 320px card fit and draft retention')
