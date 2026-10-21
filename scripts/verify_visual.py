"""Visual and interaction contract checks, called by the existing browser verifier."""
from verify_helpers import reset_desktop, reset_mobile, role_clicker
from verification_manifest import VISUAL_SCOPE_CONTRACTS as SCOPE_CONTRACTS
import json
from pathlib import Path

THEMES = [( "light", "浅色" ), ( "dark", "深色" )]
DESKTOP_WIDTHS = [1024, 1280, 1440, 1920]
MOBILE_SIZES = [(320, 640), (390, 844), (430, 932), (390, 568)]

def verify_visual(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check, scope="full"):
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
    report_dir = root / 'reports/manus-ui' if scope == 'full' else root / 'reports/manus-ui' / scope
    screenshot_prefix = 'manus-ui' if scope == 'full' else 'manus-ui/' + scope
    def clear_notice():
        evaluate("document.querySelector('[class*=toast] [aria-label=关闭]')?.click()")
        command('mouse','move','0','0')
    reset_mobile(mobile, click, wait)
    reset_desktop(desktop, click, wait)
    # Fixtures are restored through the same product operation as a presenter.
    for theme,label in THEMES:
        desktop('settings')
        command('find','role','button','click','--name',label,'--exact')
        wait("document.documentElement.dataset.theme === '"+theme+"'")
        for width in desktop_widths:
            command('set','viewport',str(width),'900')
            for page in desktop_pages:
                desktop(page)
                wait("document.querySelector('main [data-page]')?.dataset.page === '"+page.split('/')[0]+"'")
                no_overflow()
                assert evaluate("getComputedStyle(document.body).fontSize === '14px' && getComputedStyle(document.body).lineHeight === '21px'")
                assert evaluate("Math.abs(document.querySelector('header').getBoundingClientRect().height-"+('40' if page.startswith('task/') else '48')+")<=1 && Math.abs(document.querySelector('[class*=windowBar]').getBoundingClientRect().height-40)<=1")
                assert evaluate("Math.abs(document.querySelector('aside').getBoundingClientRect().width-240)<=1")
                if page=='overview':
                    assert evaluate("document.querySelectorAll('aside nav button').length===2 && document.querySelectorAll('[data-home-art]').length===3 && document.querySelectorAll('[data-home-template-trigger]').length===2")
                    assert evaluate("Math.abs(document.querySelector('[data-testid=nav-tasks]').getBoundingClientRect().height-32)<=1")
                if page=='overview' and width==1440:
                    assert evaluate("(()=>{const b=document.querySelector('[data-home-template-trigger=build]').getBoundingClientRect(),c=document.querySelector('[data-home-template-trigger=create]').getBoundingClientRect(),f=document.querySelector('[data-home-art=folder]').closest('button').getBoundingClientRect(),p=document.querySelector('[class*=studioPromo]').getBoundingClientRect(),e=document.querySelector('[data-testid=task-composer-editor]').getBoundingClientRect();return Math.abs(b.x-456)<=1&&Math.abs(b.width-486)<=1&&Math.abs(b.height-130)<=1&&Math.abs(c.height-130)<=1&&Math.abs(f.x-954)<=1&&Math.abs(f.width-270)<=1&&Math.abs(f.height-272)<=1&&Math.abs(p.width-252)<=1&&Math.abs(p.height-56)<=1&&Math.abs(e.width-768)<=1})()")
                if page.startswith('task/'):
                    assert evaluate("Array.from(document.querySelectorAll('main,aside[data-open=true]')).every(e=>e.getBoundingClientRect().width>=320)")
                    assert evaluate("!document.querySelector('aside[data-open=true]')")
                    command('wait','250')
                if width==1440:
                    clear_notice()
                    name=screenshot_prefix+'/desktop-'+page.split('/')[0]+'-'+theme+'.png'
                    screenshot(name)
                    baseline_files.append('desktop-'+page.split('/')[0]+'-'+theme+'.png')
                matrix.append({'client':'desktop','theme':theme,'width':width,'page':page})
        command('set','viewport','390','844')
        for width,height in mobile_sizes:
            command('set','viewport',str(width),str(height))
            for page in mobile_pages:
                mobile(page,'?id=task-demo' if page=='task' else '')
                no_overflow()
                if page=='task' and width<=360:
                    assert evaluate("(()=>{const h=document.querySelector('.topbar').getBoundingClientRect().height;return h>=80&&h<=100})()")
                else:
                    assert evaluate("Math.abs(document.querySelector('.topbar').getBoundingClientRect().height-56)<=1")
                assert evaluate("getComputedStyle(document.querySelector('.screen')).fontFamily.includes('Segoe UI Variable Display')")
                if page=='task':
                    assert evaluate("!document.querySelector('.bottom-nav') && !document.querySelector('.workspace-bar')")
                else:
                    assert evaluate("!document.querySelector('.bottom-nav')")
                if width==390 and height==844:
                    clear_notice()
                    name=screenshot_prefix+'/mobile-'+page+'-'+theme+'.png'
                    screenshot(name)
                    baseline_files.append('mobile-'+page+'-'+theme+'.png')
                matrix.append({'client':'mobile','theme':theme,'width':width,'height':height,'page':page})
    expected_combinations = len(THEMES) * (len(desktop_widths) * len(desktop_pages) + len(mobile_sizes) * len(mobile_pages))
    expected_screenshots = {f'desktop-{page.split("/")[0]}-{theme}.png' for theme,_ in THEMES for page in desktop_pages} | {f'mobile-{page}-{theme}.png' for theme,_ in THEMES for page in mobile_pages}
    expected_count, expected_shots = SCOPE_CONTRACTS[scope]
    assert expected_combinations == expected_count, 'visual '+scope+' contract changed: '+str(expected_combinations)
    assert len(matrix) == expected_count, 'visual '+scope+' matrix count changed: '+str(len(matrix))
    assert len(baseline_files) == expected_shots and set(baseline_files) == expected_screenshots, 'visual '+scope+' screenshot set changed'
    report_dir.mkdir(parents=True, exist_ok=True)
    (report_dir/'matrix.json').write_text(json.dumps(matrix,ensure_ascii=False,indent=2)+'\n')
    check('Manus visual contracts: '+str(len(matrix))+' page/theme/viewport combinations, system typography and '+str(len(baseline_files))+' full screenshots')
    from verify_visual_baselines import run as compare_baselines
    compare_baselines(baseline_files,report_dir/'baseline-comparison.json',report_dir)
    check(str(len(baseline_files))+' product screenshots match the reviewed immutable baseline without masks')
    command('set','viewport','1440','900')
    desktop('task/task-demo')
    command('find','role','button','click','--name','打开预览','--exact')
    separator='[role=separator][aria-orientation=vertical]'
    wait("document.querySelector('"+separator+"')!==null")
    command('focus',separator)
    before=evaluate("document.querySelector('aside[data-open=true]').getBoundingClientRect().width")
    command('press','ArrowLeft')
    wait("document.querySelector('aside[data-open=true]').getBoundingClientRect().width > "+str(before+20))
    command('press','Home')
    wait("Math.abs(document.querySelector('aside[data-open=true]').getBoundingClientRect().width-320)<=1")
    command('press','End')
    wait("Math.abs(document.querySelector('main').getBoundingClientRect().width-320)<=1")
    check('preview keyboard resizing with 320px limits')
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
    wait("document.querySelector('.ex-title')?.textContent==='Aria'")
    check('mobile fullscreen preview return and cached query-only detail navigation')

    mobile()
    before_count=evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.length")
    command('fill','textarea','键盘派发验证')
    command('press','Shift+Enter')
    assert evaluate("document.querySelector('textarea').value.includes('\\n')")
    command('press','Enter')
    wait("location.hash.includes('/pages/task/index') && JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.length === "+str(before_count+1))
    check('mobile Shift+Enter newline and Enter submit without duplicate cached-page handling')
