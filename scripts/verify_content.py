"""Content readers and nonmodal context checks through existing product operations."""
from pathlib import Path
import json

def verify_content(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check):
    (Path(__file__).resolve().parents[1]/'reports/conversation-upgrade').mkdir(exist_ok=True)
    store="JSON.parse(localStorage.getItem('team-harness.demo.v1'))"
    latest=store+'.tasks[0]'
    composer=':is([data-testid=task-composer],.task-composer)'
    def click(name):command('find','role','button','click','--name',name,'--exact')
    def menu(name):
        click('更多操作')
        role='button' if evaluate("!!document.querySelector('.ms-sheet')") else 'menuitem'
        command('find','role',role,'click','--name',name,'--exact')
    def source():command('click',composer+' [data-testid=context-references] :is(button[title],.reference-source)')
    def preview(artifact):
        command('focus','[data-preview-open="'+artifact+'"]');command('press','Enter')
        wait("!!document.querySelector('[data-testid=document-preview]')")
    command('set','viewport','1440','900');desktop('settings');click('重置演示数据')
    wait("!!document.querySelector('[role=dialog]')")
    assert evaluate("Number(getComputedStyle(document.querySelector('[role=dialog]')).backgroundColor.match(/[\\d.]+/g)?.[3]??1)===1"),'dialog surface must be opaque'
    screenshot('conversation-upgrade/desktop-modal.png')
    click('确认');wait("location.hash==='#/overview'")
    command('fill','textarea','编写一份产品说明文档，需要审核');command('press','Enter')
    wait(f"{latest}.status==='succeeded'")
    task=evaluate(latest+'.id');artifact=evaluate(latest+'.artifactId')
    preview(artifact)
    assert evaluate("document.activeElement===document.querySelector('aside[data-open=true]')"),'keyboard opening must focus the content region'
    command('click','main [aria-label=查看计划与文件]');command('find','role','menuitem','click','--name','运行详情','--exact')
    wait("document.querySelector('aside[data-open=true]')?.textContent.includes('未调用真实模型')")
    assert evaluate("!document.querySelector('[role=dialog]')&&!document.querySelector('main').inert")
    screenshot('conversation-upgrade/desktop-context.png')
    click('返回成果');wait("!!document.querySelector('[data-testid=document-preview]')")
    command('focus','[role=separator]');command('press','Home')
    wait("Math.abs(document.querySelector('aside[data-open=true]').getBoundingClientRect().width-320)<1")
    command('dblclick','[role=separator]')
    wait("(()=>{const left=document.querySelector('main').getBoundingClientRect().width,right=document.querySelector('aside[data-open=true]').getBoundingClientRect().width;return Math.abs(right/(left+right)-.55)<.002})()")

    command('fill','textarea','请解释这一段？')
    command('click','[data-testid=document-preview] section:first-child :is(button,[role=button])')
    wait("!!document.querySelector('"+composer+" [data-testid=context-references]')")
    assert evaluate("document.querySelector('textarea').value==='请解释这一段？'")
    source();wait("!!document.querySelector('[data-document-start][data-selected=true]')")
    screenshot('conversation-upgrade/desktop-document.png')
    command('click','aside[data-open=true] header [aria-label=关闭]')
    command('fill','textarea','修改文档并补充说明');command('press','Enter')
    wait(f"{latest}.status==='succeeded'&&{latest}.id!=='{task}'")
    revised=evaluate(latest+'.artifactId');revised_task=evaluate(latest+'.id')
    assert evaluate(f"{latest}.references[0].artifactId==='{artifact}'&&!!{latest}.references[0].range")
    preview(revised)
    for version,expected in [('v1','编写一份产品说明文档'),('v2','修改文档并补充说明')]:
        click('版本');command('find','role','menuitem','click','--name',version,'--exact')
        wait("document.querySelector('[data-testid=document-preview]')?.textContent.includes("+json.dumps(expected,ensure_ascii=False)+")")
        assert evaluate("document.activeElement.getAttribute('aria-label')==='版本'"),'version changes must retain focus on the toolbar control'
    menu('比较上一版')
    wait("!!document.querySelector('[data-testid=content-diff]')")
    assert evaluate("!!document.querySelector('[data-testid=content-diff] [data-kind=add]')&&!!document.querySelector('[data-testid=content-diff] [data-kind=remove]')")
    screenshot('conversation-upgrade/desktop-diff.png')
    menu('审核反馈');wait("!!document.querySelector('[data-testid=artifact-review]')&&!document.querySelector('[data-testid=content-diff]')")
    menu('比较上一版');wait("!!document.querySelector('[data-testid=content-diff]')&&!document.querySelector('[data-testid=artifact-review]')")
    click('返回成果');command('click','aside[data-open=true] header [aria-label=关闭]')
    assert evaluate("document.activeElement.hasAttribute('data-preview-open')")
    check('desktop content: opaque modal, keyboard focus, nonmodal context, draft-safe fixed paragraph source and actual version diff')
    command('set','viewport','390','844');mobile('task','?id='+revised_task)
    preview(revised)
    command('click','[data-testid=document-preview] section:first-child :is(button,[role=button])')
    wait("!document.querySelector('.mobile-preview')&&!!document.querySelector('"+composer+" [data-testid=context-references]')")
    command('fill','textarea','手机草稿保留')
    source();wait("!!document.querySelector('[data-document-start][data-selected=true]')")
    no_overflow();screenshot('conversation-upgrade/mobile-document.png')
    command('press','Escape');wait("!document.querySelector('.mobile-preview')")
    assert evaluate("document.querySelector('textarea').value==='手机草稿保留'")
    preview(revised);menu('比较上一版');wait("!!document.querySelector('[data-testid=content-diff]')")
    no_overflow();screenshot('conversation-upgrade/mobile-diff.png')
    menu('审核反馈');wait("!!document.querySelector('.ex-review')&&!document.querySelector('[data-testid=content-diff]')")
    menu('比较上一版');wait("!!document.querySelector('[data-testid=content-diff]')&&!document.querySelector('.ex-review')")
    command('press','Escape');wait("!document.querySelector('.mobile-preview')")
    mobile('settings');click('深色')
    command('set','viewport','390','568');command('set','media','dark','reduced-motion')
    mobile('task','?id='+revised_task);preview(revised);menu('比较上一版')
    wait("!!document.querySelector('[data-testid=content-diff]')")
    no_overflow();screenshot('conversation-upgrade/mobile-diff-dark-short.png')
    command('press','Escape');mobile('settings');click('浅色');command('set','media','light')
    check('mobile document: fixed paragraph source, full-screen diff, Escape, focus restoration and preserved draft')
    # Browser File APIs supply real local fixtures through the existing file input.
    for client in ['desktop','mobile']:
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['390','844']))
        if client=='desktop':desktop()
        else:mobile()
        evaluate("""(()=>{const input=document.querySelector('input[type=file]'),files=new DataTransfer();files.items.add(new File(['渠道,金额\\n搜索,20\\n推荐,40\\n社交,10'],'channels.csv',{type:'text/csv',lastModified:123}));const canvas=document.createElement('canvas');canvas.width=480;canvas.height=300;const paint=canvas.getContext('2d');paint.fillStyle='#e9e9e2';paint.fillRect(0,0,480,300);paint.fillStyle='#fff';paint.fillRect(24,24,432,252);paint.fillStyle='#303b32';paint.font='24px sans-serif';paint.fillText('Layout study',48,72);paint.fillStyle='#d9dfcf';paint.fillRect(48,100,220,100);paint.fillStyle='#d6d1c9';paint.fillRect(284,100,148,100);files.items.add(new File([Uint8Array.from(atob(canvas.toDataURL('image/png').split(',')[1]),c=>c.charCodeAt(0))],'sample.png',{type:'image/png',lastModified:123}));input.files=files.files;input.dispatchEvent(new Event('change',{bubbles:true}))})()""")
        wait("document.body.innerText.includes('channels.csv')&&document.body.innerText.includes('sample.png')")
        if client=='desktop':command('click','button[title="sample.png"]')
        else:
            assert evaluate("document.querySelector('.file-preview-button').getBoundingClientRect().width>60 && getComputedStyle(document.querySelector('.file-preview-button')).textAlign==='left'"),'file names must not inherit the remove button square'
            click('sample.png')
        wait("!!document.querySelector('[data-testid=image-preview] img')")
        wait("document.querySelector('[data-testid=image-preview] img').naturalWidth===480")
        click('放大图片');assert evaluate("document.querySelector('[data-testid=image-preview]').textContent.includes('125%')")
        no_overflow();screenshot('conversation-upgrade/'+client+'-image.png')
        command('press','Escape')
        command('fill','textarea','分析附件数据');command('press','Enter')
        wait(f"{latest}.status==='succeeded'&&{latest}.attachments?.length===2")
        wait("!!document.querySelector('[data-testid=conversation-data]')")
        click('按数值排序')
        assert evaluate("document.querySelector('[data-testid=conversation-data] li').textContent.includes('推荐')")
        click('表格');assert evaluate("document.querySelectorAll('[data-testid=conversation-data] tbody tr').length===3")
        no_overflow();screenshot('conversation-upgrade/'+client+'-data.png')
        command('fill','textarea','解释一下这些数据？');command('press','Enter')
        wait(f"{latest}.status==='running'")
        command('click','[aria-label=查看计划与文件]')
        if client=='desktop':command('find','role','menuitem','click','--name','文件','--exact')
        else:command('find','role','tab','click','--name','文件','--exact')
        wait("document.querySelector('[data-testid=image-preview] img')?.naturalWidth===480")
        click('放大图片')
        image_url=evaluate("document.querySelector('[data-testid=image-preview] img').src")
        assert evaluate(f"{latest}.status!=='succeeded'"),'zoom must span actual model updates'
        wait(f"{latest}.status==='succeeded'")
        assert evaluate("document.querySelector('[data-testid=image-preview]').textContent.includes('125%')"),'metadata updates must preserve zoom'
        assert evaluate("document.querySelector('[data-testid=image-preview] img').src")==image_url,'metadata updates must not recreate the file URL'
        no_overflow();screenshot('conversation-upgrade/'+client+'-image-live.png')
        command('click',('aside[data-open=true] header' if client=='desktop' else '.mobile-preview .preview-head')+' [aria-label=关闭]')

        check(client+' attachment readers: real local image zoom and bounded CSV chart/table/sort with exact values, stable image zoom through streaming')
    command('set','viewport','1440','900');desktop()
    # Default histories remain useful as direct visual examples.
    for kind,name in [('site','星河产品官网'),('notes','轻记')]:
        item=evaluate(f"{store}.artifacts.find(a=>a.development?.name==={json.dumps(name,ensure_ascii=False)}&&a.development?.stage==='build')")
        if not item:
            command('fill','textarea','直接开发一个'+('产品官网' if kind=='site' else '笔记应用'));command('press','Enter')
            wait(f"{latest}.status==='succeeded'")
            item=evaluate(f"{store}.artifacts[0]")
        desktop('task/'+item['taskId']);command('click','[data-preview-open="'+item['id']+'"]')
        wait("!!document.querySelector('[data-testid=development-app]')")
        assert evaluate("document.querySelector('[data-testid=development-app]').dataset.kind==="+json.dumps(kind))
        assert evaluate("!!document.querySelector('[data-testid=development-app] :is([class*=siteHome],[class*=notesHome])')")
        no_overflow();screenshot('conversation-upgrade/desktop-'+kind+'.png')
        desktop()
    check('default development readers: website case cards and selectable notes use distinct structures')
