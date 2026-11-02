"""Visual and interaction contract checks, called by the existing browser verifier."""
from verify_helpers import reset_desktop, reset_mobile, role_clicker, install_long_fixture, install_recorded_task_answer, report_root
from verification_manifest import VISUAL_SCOPE_CONTRACTS as SCOPE_CONTRACTS, DESKTOP_VISUAL_SCOPE_CONTRACTS
import json
from pathlib import Path

THEMES = [( "light", "浅色" ), ( "dark", "深色" )]
DESKTOP_WIDTHS = [1024, 1280, 1440, 1920]
MOBILE_SIZES = [(320, 640), (390, 844), (430, 932), (390, 568)]

def verify_visual(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check, scope="full", clients=('desktop','mobile')):
    click = role_clicker(command)
    root = Path(__file__).resolve().parents[1]
    matrix = []
    if scope not in SCOPE_CONTRACTS:
        raise AssertionError('visual scope must be full or conversation')
    desktop_widths = DESKTOP_WIDTHS
    desktop_pages = ['overview', 'task/task-demo', 'team', 'machines', 'artifacts', 'settings'] if scope == 'full' else ['task/task-demo']
    mobile_sizes = MOBILE_SIZES
    mobile_pages = ['index', 'task', 'team', 'machines', 'artifacts', 'settings'] if scope == 'full' else ['task']
    baseline_files = []
    report_dir = report_root() / 'manus-ui' if scope == 'full' else report_root() / 'manus-ui' / scope
    screenshot_prefix = 'manus-ui' if scope == 'full' else 'manus-ui/' + scope
    def clear_notice():
        evaluate("document.querySelector('[class*=toast] [aria-label=关闭]')?.click()")
        command('mouse','move','0','0')
    if 'mobile' in clients: reset_mobile(mobile, click, wait)
    reset_desktop(desktop, click, wait)
    install_long_fixture(command,evaluate,wait)
    # Fixtures are restored through the same product operation as a presenter.
    recorded_answer = install_recorded_task_answer(command,evaluate,wait)
    desktop('task/task-demo')
    wait("document.body.innerText.includes("+json.dumps(recorded_answer.splitlines()[0].strip('*'))+")")
    check('visual fixture renders the recorded demo answer')
    for theme,label in THEMES:
        desktop('settings')
        click('外观')
        command('find','role','button','click','--name',label,'--exact')
        wait("document.documentElement.dataset.theme === '"+theme+"'")
        command('press','Escape')
        wait("!document.querySelector('[role=dialog]')")
        for width in desktop_widths:
            command('set','viewport',str(width),'900')
            for page in desktop_pages:
                desktop(page)
                if page in ('settings', 'team', 'machines'):
                    wait("!!document.querySelector('[data-settings-dialog]') && document.querySelector('main [data-page]')?.dataset.page==='overview'")
                    if page != 'settings':
                        label = '协作成员' if page == 'team' else '运行环境'
                        wait("document.querySelector('[data-settings-dialog] nav [aria-current=page]')?.textContent==='" + label + "'")
                else:
                    wait("document.querySelector('main [data-page]')?.dataset.page === '"+page.split('/')[0]+"'")
                no_overflow()
                assert evaluate("getComputedStyle(document.body).fontSize === '14px' && getComputedStyle(document.body).lineHeight === '21px'")
                assert evaluate("Math.abs(document.querySelector('header').getBoundingClientRect().height-48)<=1 && Math.abs(document.querySelector('[class*=windowBar]').getBoundingClientRect().height-"+str(40 if width<1100 else 48)+")<=1")
                wait("Math.abs(document.querySelector('aside').getBoundingClientRect().width-"+str(68 if width<1100 else 300)+")<=1")
                if page=='overview':
                    assert evaluate("document.querySelectorAll('aside nav button').length===1 && document.querySelectorAll('[data-home-template-trigger]').length===2 && document.querySelectorAll('[data-home-art]').length===3")
                    if width >= 1100:
                        assert evaluate("Math.abs(document.querySelector('[data-testid=nav-tasks]').getBoundingClientRect().height-40)<=1")
                if page=='overview' and width==1440:
                    assert evaluate("(()=>{const h=document.querySelector('[data-testid=assistant-home] h1').getBoundingClientRect(),e=document.querySelector('[data-testid=task-composer-editor]').getBoundingClientRect(),s=document.querySelector('[data-home-template-trigger=create]').getBoundingClientRect();return Math.abs(e.width-768)<=1&&h.bottom<s.top&&s.bottom<e.top})()")
                if page.startswith('task/'):
                    assert evaluate("Array.from(document.querySelectorAll('main,aside[data-open=true]')).every(e=>e.getBoundingClientRect().width>=320)")
                    assert evaluate("!document.querySelector('aside[data-open=true]')")
                    wait("!!document.querySelector('[data-testid=task-composer-editor]') && !!document.querySelector('[data-testid=task-result]')")
                if width==1440:
                    clear_notice()
                    name=screenshot_prefix+'/desktop-'+page.split('/')[0]+'-'+theme+'.png'
                    captured=screenshot(name)
                    if captured is not None:report_dir=Path(captured).parent
                    baseline_files.append('desktop-'+page.split('/')[0]+'-'+theme+'.png')
                matrix.append({'client':'desktop','theme':theme,'width':width,'page':page})
                if page in ('settings', 'team', 'machines'):
                    command('press', 'Escape')
                    wait("!document.querySelector('[data-settings-dialog]')")
        if 'mobile' in clients:
            command('set','viewport','390','844')
            for width,height in mobile_sizes:
                command('set','viewport',str(width),str(height))
                for page in mobile_pages:
                    mobile(page,'?id=task-demo' if page=='task' else '')
                    no_overflow()
                    assert evaluate("Math.abs(document.querySelector('.topbar').getBoundingClientRect().height-56)<=1")
                    assert evaluate("getComputedStyle(document.querySelector('.screen')).fontFamily.includes('Segoe UI Variable Display')")
                    if page=='task':
                        assert evaluate("!document.querySelector('.bottom-nav') && !document.querySelector('.workspace-bar')")
                    else:
                        assert evaluate("!document.querySelector('.bottom-nav')")
                    if width==390 and height==844:
                        clear_notice()
                        name=screenshot_prefix+'/mobile-'+page+'-'+theme+'.png'
                        captured=screenshot(name)
                        if captured is not None:report_dir=Path(captured).parent
                        baseline_files.append('mobile-'+page+'-'+theme+'.png')
                    matrix.append({'client':'mobile','theme':theme,'width':width,'height':height,'page':page})
    expected_combinations = len(THEMES) * (len(desktop_widths) * len(desktop_pages) + (len(mobile_sizes) * len(mobile_pages) if 'mobile' in clients else 0))
    expected_screenshots = {f'desktop-{page.split("/")[0]}-{theme}.png' for theme,_ in THEMES for page in desktop_pages} | ({f'mobile-{page}-{theme}.png' for theme,_ in THEMES for page in mobile_pages} if 'mobile' in clients else set())
    expected_count, expected_shots = (DESKTOP_VISUAL_SCOPE_CONTRACTS if clients == ('desktop',) else SCOPE_CONTRACTS)[scope]
    assert expected_combinations == expected_count, 'visual '+scope+' contract changed: '+str(expected_combinations)
    assert len(matrix) == expected_count, 'visual '+scope+' matrix count changed: '+str(len(matrix))
    assert len(baseline_files) == expected_shots and set(baseline_files) == expected_screenshots, 'visual '+scope+' screenshot set changed'
    report_dir.mkdir(parents=True, exist_ok=True)
    (report_dir/'matrix.json').write_text(json.dumps(matrix,ensure_ascii=False,indent=2)+'\n')
    check('Manus visual contracts: '+str(len(matrix))+' page/theme/viewport combinations, system typography and '+str(len(baseline_files))+' full screenshots')
    command('set','viewport','1440','900')
    desktop('task/task-demo')
    command('click','[data-preview-open]')
    separator='[role=separator][aria-orientation=vertical]'
    wait("document.querySelector('"+separator+"')!==null")
    command('focus',separator)
    before=evaluate("document.querySelector('aside[data-open=true]').getBoundingClientRect().width")
    command('press','ArrowLeft')
    wait("document.querySelector('aside[data-open=true]').getBoundingClientRect().width > "+str(before+20))
    command('press','Home')
    wait("Math.abs(document.querySelector('aside[data-open=true]').getBoundingClientRect().width-320)<=1")
    command('press','End')
    # The handle overlaps the main pane by 6px; its maximum remains 320px
    # from the split's non-overlapping extent, leaving a 326px main box.
    wait("(()=>{const s=document.querySelector('[role=separator][aria-orientation=vertical]'), p=document.querySelector('aside[data-open=true]'), m=document.querySelector('main');return s.getAttribute('aria-valuenow')===s.getAttribute('aria-valuemax') && Math.abs(p.getBoundingClientRect().width-Number(s.getAttribute('aria-valuemax')))<=1 && Math.abs(m.getBoundingClientRect().width-326)<=1})()")
    check('preview keyboard resizing with 320px limits')
    if 'mobile' in clients:
        command('set','viewport','390','844')
        mobile('task','?id=task-demo')
        command('click','[data-testid=task-result]')
        wait("document.querySelector('.mobile-preview[aria-label=实施效果]')!==null")
        command('click','.mobile-preview[aria-label=实施效果] .preview-head [aria-label=关闭]')
        wait("document.querySelector('.mobile-preview[aria-label=实施效果]')===null && location.hash.includes('id=task-demo')")
        assert evaluate("!!document.activeElement.closest('[data-testid=task-result]')")
        # Query-only changes on a cached page must update the selected entity.
        mobile('team','?id=developer')
        evaluate("location.hash='/pages/team/index?id=designer'")
        wait("Array.from(document.querySelectorAll('[data-capabilities] .cap-detail-title')).some(node=>node.getClientRects().length&&node.textContent==='Aria')")
        check('mobile fullscreen preview return and cached query-only detail navigation')

        mobile()
        before_count=evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.length")
        command('fill','[data-primary-editor=true]','键盘派发验证')
        command('press','Shift+Enter')
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource.includes('\\n')")
        command('press','Enter')
        wait("location.hash.includes('/pages/task/index') && JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.length === "+str(before_count+1))
        check('mobile Shift+Enter newline and Enter submit without duplicate cached-page handling')
    from verify_visual_baselines import run as compare_baselines
    compare_baselines(baseline_files,report_dir/'baseline-comparison.json',report_dir)
    check(str(len(baseline_files))+' product screenshots match the reviewed immutable baseline without masks')
