"""Visual and interaction contract checks, called by the existing browser verifier."""
import json
from pathlib import Path

def verify_visual(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check):
    root = Path(__file__).resolve().parents[1]
    matrix = []
    def clear_notice():
        evaluate("document.querySelector('[class*=toast] [aria-label=关闭]')?.click()")
        command('mouse','move','0','0')
    desktop('settings')
    command('find','role','button','click','--name','重置演示数据','--exact')
    command('find','role','button','click','--name','确认','--exact')
    wait("location.hash === '#/overview' && !document.querySelector('[role=dialog]')")
    # Fixtures are restored through the same product operation as a presenter.
    for theme,label in [('light','浅色'),('dark','深色')]:
        desktop('settings')
        command('find','role','button','click','--name',label,'--exact')
        wait("document.documentElement.dataset.theme === '"+theme+"'")
        for width in [1024,1280,1440,1920]:
            command('set','viewport',str(width),'900')
            for page in ['overview','task/task-demo','team','machines','artifacts','settings']:
                desktop(page)
                wait("document.querySelector('main [data-page]')?.dataset.page === '"+page.split('/')[0]+"'")
                no_overflow()
                assert evaluate("getComputedStyle(document.body).fontSize === '14px' && getComputedStyle(document.body).lineHeight === '22px'")
                assert evaluate("Math.abs(document.querySelector('header').getBoundingClientRect().height-48)<=1")
                assert evaluate("Math.abs(document.querySelector('aside').getBoundingClientRect().width-240)<=1")
                if page=='overview':
                    geometry=evaluate("""(()=>{const card=document.querySelector('[data-home-art=build]').closest('button'),right=document.querySelector('[data-home-art=folder]').closest('button');return {height:card.getBoundingClientRect().height,right:right.getBoundingClientRect().width,rounding:getComputedStyle(card).borderRadius,nav:document.querySelector('[data-testid=nav-team]').getBoundingClientRect().height}})()""")
                    assert abs(geometry['height']-130)<=1 and abs(geometry['right']-270)<=1,geometry
                    assert geometry['rounding']=='12px' and abs(geometry['nav']-32)<=1,geometry
                if page.startswith('task/'):
                    assert evaluate("Array.from(document.querySelectorAll('main,aside[data-open=true]')).every(e=>e.getBoundingClientRect().width>=320)")
                    wait("!!document.querySelector('aside[data-open=true] .Workspace_result h2') && !document.querySelector('aside[data-open=true] .Workspace_result').closest('[hidden]')")
                    command('wait','250')
                if width==1440:
                    clear_notice()
                    screenshot('manus-ui/desktop-'+page.split('/')[0]+'-'+theme+'.png')
                matrix.append({'client':'desktop','theme':theme,'width':width,'page':page})
        command('set','viewport','390','844')
        for width,height in [(320,640),(390,844),(430,932),(390,568)]:
            command('set','viewport',str(width),str(height))
            for page in ['index','task','team','machines','artifacts','settings']:
                mobile(page,'?id=task-demo' if page=='task' else '')
                no_overflow()
                assert evaluate("Math.abs(document.querySelector('.topbar').getBoundingClientRect().height-56)<=1")
                assert evaluate("getComputedStyle(document.querySelector('.screen')).fontFamily.includes('Segoe UI Variable Display')")
                if page=='task':
                    assert evaluate("!document.querySelector('.bottom-nav') && !document.querySelector('.workspace-bar')")
                else:
                    assert evaluate("document.querySelector('.bottom-nav').getBoundingClientRect().bottom<=innerHeight+1")
                if width==390 and height==844:
                    clear_notice()
                    screenshot('manus-ui/mobile-'+page+'-'+theme+'.png')
                matrix.append({'client':'mobile','theme':theme,'width':width,'height':height,'page':page})
    (root/'reports/manus-ui/matrix.json').write_text(json.dumps(matrix,ensure_ascii=False,indent=2)+'\n')
    check('Manus visual contracts: 96 page/theme/viewport combinations, system typography and 24 full screenshots')
    from verify_visual_baselines import run as compare_baselines
    compare_baselines()
    check('24 full product screenshots match the reviewed immutable baseline without masks')
    command('set','viewport','1440','900')
    desktop('task/task-demo')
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
    desktop()
    # Hover timeline reaches its actual endpoint and reverses from the current progress.
    command('hover','[data-home-art=build]')
    wait("Number(document.querySelector('[data-home-art=build]').dataset.progress)===380")
    command('hover','header')
    wait("Number(document.querySelector('[data-home-art=build]').dataset.progress)===0")
    command('set','media','dark','reduced-motion')
    wait("!document.getAnimations().some(a=>a.effect?.target?.hasAttribute('data-card-motion'))")
    assert evaluate("document.querySelectorAll('[data-home-art] img').length>10")
    command('set','media','dark')
    check('preview keyboard resizing with 320px limits and reversible illustration/reduced-motion lifecycle')
    command('set','viewport','390','844')
    mobile()
    command('find','role','button','click','--name','执行 Bot','--exact')
    wait("document.querySelector('.ms-sheet')?.contains(document.activeElement)")
    command('press','Escape')
    wait("document.querySelector('.ms-sheet')===null")
    assert evaluate("document.activeElement.getAttribute('aria-label')==='执行 Bot'")
    mobile('task','?id=task-demo')
    command('click','[data-testid=task-result] .result-open')
    wait("document.querySelector('.mobile-preview[aria-label=实施效果]')!==null")
    command('click','.mobile-preview[aria-label=实施效果] .preview-head [aria-label=关闭]')
    wait("document.querySelector('.mobile-preview[aria-label=实施效果]')===null && location.hash.includes('id=task-demo')")
    assert evaluate("document.activeElement.textContent==='打开预览'")
    # Query-only changes on a cached page must update the selected entity.
    mobile('team','?id=developer')
    evaluate("location.hash='/pages/team/index?id=designer'")
    wait("document.querySelector('.ex-title')?.textContent==='Aria'")
    check('mobile controlled sheet focus, fullscreen preview return and cached query-only detail navigation')

    mobile()
    before_count=evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.length")
    command('fill','textarea','键盘派发验证')
    command('press','Shift+Enter')
    assert evaluate("document.querySelector('textarea').value.includes('\\n')")
    evaluate("document.querySelector('textarea').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true}))")
    assert evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.length")==before_count
    command('press','Enter')
    wait("location.hash.includes('/pages/task/index') && JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.length === "+str(before_count+1))
    check('mobile IME composition, Shift+Enter newline and Enter submit without duplicate cached-page handling')
