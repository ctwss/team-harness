"""Content readers and nonmodal context checks through existing product operations."""
from verify_helpers import STORE, role_clicker, open_composer_context
from pathlib import Path
import json

def verify_content(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check):
    (Path(__file__).resolve().parents[1]/'reports/conversation-upgrade').mkdir(exist_ok=True)
    store=STORE
    latest=store+'.tasks[0]'
    composer=':is([data-testid=task-composer],.task-composer)'
    click = role_clicker(command)
    def menu(name):
        click('更多操作')
        wait("!!document.querySelector('[role=menu],.ms-sheet[role=dialog]')")
        if evaluate("!!document.querySelector('.ms-sheet')"):
            index=evaluate("(()=>{const p=document.querySelector('.ms-sheet .ms-options'),items=[...p.children],found=items.filter(n=>n.getAttribute('role')==='button'&&n.textContent.trim()==="+json.dumps(name,ensure_ascii=False)+");return found.length===1?items.indexOf(found[0])+1:0})()")
            assert index, 'the open sheet must contain exactly one matching action'
            command('click',f'.ms-sheet .ms-options > :nth-child({index})')
        else:
            command('find','role','menuitem','click','--name',name,'--exact')
        wait("!document.querySelector('.ms-mask')")
    def source():
        open_composer_context(command,evaluate)
        command('focus',composer+' [data-testid=context-references] :is(button[title],.reference-source)')
        command('press','Enter')
    def preview(artifact):
        command('focus','[data-preview-open="'+artifact+'"]');command('press','Enter')
        wait("!!document.querySelector('[data-testid=document-preview]')")
    command('set','viewport','1440','900');desktop('settings');click('演示数据');click('重置演示数据')
    wait("!!document.querySelector('[role=dialog]')")
    assert evaluate("Number(getComputedStyle(document.querySelector('[role=dialog]')).backgroundColor.match(/[\\d.]+/g)?.[3]??1)===1"),'dialog surface must be opaque'
    screenshot('conversation-upgrade/desktop-modal.png')
    click('确认');wait("location.hash==='#/overview'")
    command('fill','[data-primary-editor=true]','编写一份产品说明文档，需要审核');command('press','Enter')
    wait(f"{latest}.status==='succeeded'")
    task=evaluate(latest+'.id');artifact=evaluate(latest+'.artifactId')
    preview(artifact)
    assert evaluate("document.activeElement===document.querySelector('aside[data-open=true]')"),'keyboard opening must focus the content region'
    command('click','[aria-label=关联内容]');command('find','role','menuitem','click','--name','运行详情','--exact')
    wait("document.querySelector('aside[data-open=true]')?.textContent.includes('未调用真实模型')")
    assert evaluate("!document.querySelector('[role=dialog]')&&!document.querySelector('main').inert")
    screenshot('conversation-upgrade/desktop-context.png')
    click('返回成果');wait("!!document.querySelector('[data-testid=document-preview]')")
    command('focus','[role=separator]');command('press','Home')
    wait("Math.abs(document.querySelector('aside[data-open=true]').getBoundingClientRect().width-320)<1")
    command('dblclick','[role=separator]')
    # The 6px resize handle overlays the main pane; the stored fraction is applied to the workspace less that handle.
    wait("(()=>{const main=document.querySelector('main'),left=main.getBoundingClientRect().width,right=document.querySelector('aside[data-open=true]').getBoundingClientRect().width,width=main.parentElement.clientWidth,handle=document.querySelector('[role=separator]').getBoundingClientRect().width;return Math.abs(right-.568*(width-handle))<1&&Math.abs(left+right-width)<1})()")

    command('fill','[data-primary-editor=true]','请解释这一段？')
    command('click','[data-testid=document-preview] section:first-of-type')
    command('click','[data-testid=document-preview] section:first-of-type :is(button,[role=button]):first-of-type')
    wait("!!document.querySelector('"+composer+" [data-testid=context-references]')")
    assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='请解释这一段？'")
    source();wait("!!document.querySelector('[data-document-start][data-selected=true]')")
    screenshot('conversation-upgrade/desktop-document.png')
    command('click','aside[data-open=true] header [aria-label=关闭]')
    command('fill','[data-primary-editor=true]','修改文档并补充说明');command('press','Enter')
    wait(f"{latest}.status==='succeeded'&&{latest}.id!=='{task}'")
    revised=evaluate(latest+'.artifactId');revised_task=evaluate(latest+'.id')
    assert evaluate(f"{latest}.references[0].artifactId==='{artifact}'&&!!{latest}.references[0].range")
    preview(revised)
    for version,expected in [('v1','编写一份产品说明文档'),('v2','修改文档并补充说明')]:
        click('版本');command('find','role','menuitem','click','--name',version,'--exact')
        wait("document.querySelector('[data-testid=document-preview]')?.textContent.includes("+json.dumps(expected,ensure_ascii=False)+")")
        assert evaluate("document.activeElement.getAttribute('aria-label')==='版本'"),'version changes must retain focus on the toolbar control'
    click('上一版本');wait("document.querySelector('[data-testid=document-preview]')?.textContent.includes('编写一份产品说明文档')")
    screenshot('conversation-upgrade/desktop-version-history.png')
    click('下一版');wait("document.querySelector('[data-testid=document-preview]')?.textContent.includes('修改文档并补充说明')")
    click('上一版本');wait("document.querySelector('[data-testid=document-preview]')?.textContent.includes('编写一份产品说明文档')")
    click('最新版本 v2');wait("document.querySelector('[data-testid=document-preview]')?.textContent.includes('修改文档并补充说明')")
    menu('复制成果内容');wait("document.querySelector('[class*=toast]')?.textContent.includes('成果内容已复制')")
    click('更多操作');assert evaluate("document.querySelector('[role=menu],.ms-sheet[role=dialog]')?.textContent.includes('下载成果')")
    command('press','Escape')
    click('比较上一版')
    wait("!!document.querySelector('[data-testid=content-diff]')?.getClientRects().length && document.querySelector('[aria-label=比较上一版]')?.getAttribute('aria-pressed')==='true'")
    assert evaluate("!!document.querySelector('[data-testid=content-diff] [data-kind=add]')&&!!document.querySelector('[data-testid=content-diff] [data-kind=remove]')")
    screenshot('conversation-upgrade/desktop-diff.png')
    click('打开审核反馈');wait("!!document.querySelector('[data-testid=artifact-review]')?.getClientRects().length&&!document.querySelector('[data-testid=content-diff]')?.getClientRects().length && document.querySelector('[aria-label=打开审核反馈]')?.getAttribute('aria-pressed')==='true'")

    command('fill','[data-testid=artifact-review] textarea','切换模式保留的审核草稿')
    menu('比较上一版');wait("!!document.querySelector('[data-testid=content-diff]')?.getClientRects().length&&!document.querySelector('[data-testid=artifact-review]')?.getClientRects().length")
    click('返回成果');click('打开审核反馈')
    assert evaluate("document.querySelector('[data-testid=artifact-review] textarea').value==='切换模式保留的审核草稿'"), 'review draft survives compare and reading modes'
    click('返回成果');command('click','aside[data-open=true] header [aria-label=关闭]')
    assert evaluate("document.activeElement.hasAttribute('data-preview-open')")
    check('desktop content: copy-content feedback, version history, quick compare and review navigation, opaque modal, keyboard focus, nonmodal context, draft-safe fixed paragraph source and actual version diff')
    command('set','viewport','390','844');mobile('task','?id='+revised_task)
    preview(revised)
    click('上一版本');wait("document.querySelector('[data-testid=document-preview]')?.textContent.includes('编写一份产品说明文档')")
    screenshot('conversation-upgrade/mobile-version-history.png')
    click('下一版');wait("document.querySelector('[data-testid=document-preview]')?.textContent.includes('修改文档并补充说明')")
    command('click','[data-testid=document-preview] section:first-of-type')
    command('click','[data-testid=document-preview] section:first-of-type :is(button,[role=button]):first-of-type')
    wait("!document.querySelector('.mobile-preview')&&!!document.querySelector('"+composer+" [data-testid=context-references]')")
    command('fill','[data-primary-editor=true]','手机草稿保留')
    source();wait("!!document.querySelector('[data-document-start][data-selected=true]')")
    no_overflow();screenshot('conversation-upgrade/mobile-document.png')
    command('press','Escape');wait("!document.querySelector('.mobile-preview')")
    assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='手机草稿保留'")
    preview(revised);menu('复制成果内容');wait("document.querySelector('[class*=toast]')?.textContent.includes('成果内容已复制')");click('比较上一版');wait("!!document.querySelector('[data-testid=content-diff]')?.getClientRects().length && document.querySelector('[aria-label=比较上一版]')?.getAttribute('aria-pressed')==='true'")
    no_overflow();screenshot('conversation-upgrade/mobile-diff.png')
    click('打开审核反馈');wait("!!document.querySelector('.ex-review')?.getClientRects().length&&!document.querySelector('[data-testid=content-diff]')?.getClientRects().length && document.querySelector('[aria-label=打开审核反馈]')?.getAttribute('aria-pressed')==='true'")

    command('fill','.ex-review textarea','手机审核草稿')
    menu('比较上一版');wait("!!document.querySelector('[data-testid=content-diff]')?.getClientRects().length&&!document.querySelector('.ex-review')?.getClientRects().length")
    click('打开审核反馈')
    for width,height in [(834,1112),(1180,820),(390,844)]:
        command('set','viewport',str(width),str(height))
        wait("document.querySelector('[data-preview-mode]')?.dataset.previewMode==='review'")
        assert evaluate("document.querySelector('.ex-review textarea').value==='手机审核草稿'"), 'review draft survives mode changes and tablet rotation'
        no_overflow();screenshot('manus-structure-20261024/review-'+str(width)+'.png')
    command('press','Escape');wait("!document.querySelector('.mobile-preview')")
    mobile('settings');click('外观');click('深色')
    command('set','viewport','390','568');command('set','media','dark','reduced-motion')
    mobile('task','?id='+revised_task);preview(revised);menu('比较上一版')
    wait("!!document.querySelector('[data-testid=content-diff]')?.getClientRects().length")
    no_overflow();screenshot('conversation-upgrade/mobile-diff-dark-short.png')
    command('press','Escape');mobile('settings');click('外观');click('浅色');command('set','media','light')
    check('mobile document: copy-content feedback, version history, quick compare and review navigation, fixed paragraph source, full-screen diff, Escape, focus restoration and preserved draft')
    # Browser File APIs supply real local fixtures through the existing file input.
    for client in ['desktop','mobile']:
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['390','844']))
        if client=='desktop':desktop()
        else:mobile()
        evaluate("""(()=>{const input=document.querySelector('input[type=file]'),files=new DataTransfer();files.items.add(new File(['渠道,金额\\n搜索,20\\n推荐,40\\n社交,10'],'channels.csv',{type:'text/csv',lastModified:123}));const canvas=document.createElement('canvas');canvas.width=480;canvas.height=300;const paint=canvas.getContext('2d');paint.fillStyle='#e9e9e2';paint.fillRect(0,0,480,300);paint.fillStyle='#fff';paint.fillRect(24,24,432,252);paint.fillStyle='#303b32';paint.font='24px sans-serif';paint.fillText('Layout study',48,72);paint.fillStyle='#d9dfcf';paint.fillRect(48,100,220,100);paint.fillStyle='#d6d1c9';paint.fillRect(284,100,148,100);files.items.add(new File([Uint8Array.from(atob(canvas.toDataURL('image/png').split(',')[1]),c=>c.charCodeAt(0))],'sample.png',{type:'image/png',lastModified:123}));input.files=files.files;input.dispatchEvent(new Event('change',{bubbles:true}))})()""")
        wait("document.querySelectorAll('[data-testid=composer-context-details] [aria-label^=\"移除附件 \" ]').length===2")
        open_composer_context(command,evaluate)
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
        command('fill','[data-primary-editor=true]','分析附件数据');command('press','Enter')
        wait(f"{latest}.status==='succeeded'&&{latest}.attachments?.length===2")
        wait("!!document.querySelector('[data-testid=conversation-data]')")
        latest_id=evaluate(latest+'.id')
        selector='[data-turn-id="'+latest_id+'"] :is(button,[role=button])[title="sample.png"]'
        command('focus',selector);command('press','Enter')
        wait("document.querySelector('[data-testid=image-preview] img')?.naturalWidth===480")
        command('press','Escape')
        sort='[data-turn-id="'+latest_id+'"] [data-testid=conversation-data] :is(button,[role=button])[aria-pressed="false"]'
        command('scrollintoview',sort)
        wait("(()=>{const e=document.querySelector("+json.dumps(sort)+"),r=e?.getBoundingClientRect();return !!r&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
        command('click',sort)
        wait("document.querySelector('[data-testid=conversation-data] li')?.textContent.includes('推荐')")
        assert evaluate("document.querySelector('[data-testid=conversation-data] li').textContent.includes('推荐')")
        click('表格');assert evaluate("document.querySelectorAll('[data-testid=conversation-data] tbody tr').length===3")
        no_overflow();screenshot('conversation-upgrade/'+client+'-data.png')
        command('fill','[data-primary-editor=true]','解释一下这些数据？');command('press','Enter')
        wait(f"{latest}.status==='running'")
        command('click','[aria-label=关联内容]')
        if client=='desktop':command('find','role','menuitem','click','--name','文件','--exact')
        else:command('find','role','button','click','--name','文件','--exact')
        image_file=evaluate(f"{store}.tasks.find(task=>task.attachments?.some(file=>file.name==='sample.png')).attachments.find(file=>file.name==='sample.png').id")
        command('click','[data-context-file-open="'+image_file+'"]')
        wait("document.querySelector('[data-testid=image-preview] img')?.naturalWidth===480")
        click('放大图片')
        image_url=evaluate("document.querySelector('[data-testid=image-preview] img').src")
        assert evaluate(f"{latest}.status!=='succeeded'"),'zoom must span actual model updates'
        wait(f"{latest}.status==='succeeded'")
        assert evaluate("document.querySelector('[data-testid=image-preview]').textContent.includes('125%')"),'metadata updates must preserve zoom'
        assert evaluate("document.querySelector('[data-testid=image-preview] img').src")==image_url,'metadata updates must not recreate the file URL'
        no_overflow();screenshot('conversation-upgrade/'+client+'-image-live.png')
        command('press','Escape')
        wait("!document.querySelector('[data-testid=image-preview]')")
        parent_close=('aside[data-open=true] header' if client=='desktop' else '.mobile-preview .preview-head')+' [aria-label=关闭]'
        if evaluate('!!document.querySelector('+json.dumps(parent_close)+')'):command('click',parent_close)
        wait("!document.querySelector('aside[data-open=true]')" if client=='desktop' else "!document.querySelector('.mobile-preview')")

        check(client+' attachment readers: real local image zoom and bounded CSV chart/table/sort with exact values, stable image zoom through streaming')
    command('set','viewport','1440','900');desktop()
    # Default histories remain useful as direct visual examples.
    for kind,name in [('site','星河产品官网'),('notes','轻记')]:
        item=evaluate(f"{store}.artifacts.find(a=>a.development?.name==={json.dumps(name,ensure_ascii=False)}&&a.development?.stage==='build')")
        if not item:
            command('fill','[data-primary-editor=true]','直接开发一个'+('产品官网' if kind=='site' else '笔记应用'));command('press','Enter')
            wait(f"{latest}.status==='succeeded'")
            item=evaluate(f"{store}.artifacts[0]")
        desktop('task/'+item['taskId']);command('click','[data-preview-open="'+item['id']+'"]')
        wait("!!document.querySelector('[data-testid=development-app]')")
        assert evaluate("document.querySelector('[data-testid=development-app]').dataset.kind==="+json.dumps(kind))
        assert evaluate("!!document.querySelector('[data-testid=development-app] :is([class*=siteHome],[class*=notesHome])')")
        no_overflow();screenshot('conversation-upgrade/desktop-'+kind+'.png')
        desktop()
    check('default development readers: website case cards and selectable notes use distinct structures')
