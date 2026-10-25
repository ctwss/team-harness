"""Focused conversation refinements through compiled desktop/mobile product controls."""
from verify_helpers import STORE, reset_desktop, role_clicker, open_composer_context
import json
from pathlib import Path

def verify_refinement(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check):
    (Path(__file__).resolve().parents[1]/'reports/conversation-refinement').mkdir(exist_ok=True)
    store=STORE
    latest=store+'.tasks[0]'
    click = role_clicker(command)
    def menu(name,phone):
        click('更多操作')
        if phone:
            wait("!!document.querySelector('.ms-sheet')")
            command('eval',"Array.from(document.querySelectorAll('.ms-sheet [role=button]')).find(e=>e.textContent.trim()==="+json.dumps(name)+')?.click();true')
            wait("!document.querySelector('.ms-mask')")
        else:
            command('find','role','menuitem','click','--name',name,'--exact')
    for phone in [False,True]:
        client='mobile' if phone else 'desktop'
        command('set','viewport',*(['390','844'] if phone else ['1440','900']))
        reset_desktop(desktop, click, wait)
        if phone:mobile()
        command('fill','[data-primary-editor=true]','编写一份产品说明文档');command('press','Enter')
        wait("location.hash.includes('/task/')||location.hash.includes('/pages/task/')")
        wait(f"{latest}.status==='succeeded'&&{latest}.prompt==='编写一份产品说明文档'")
        original=evaluate(latest+'.artifactId');task=evaluate(latest+'.id')
        command('click','[data-preview-open="'+original+'"]');wait("!!document.querySelector('[data-testid=document-preview]')")
        wait("document.querySelector('[data-document-start]')?.textContent.includes('产品说明文档')")
        # Native selection on an actual, unformatted source span, without fabricated offsets.
        selected=evaluate("""(()=>{const block=document.querySelector('[data-document-start]'),walker=document.createTreeWalker(block,NodeFilter.SHOW_TEXT);let node;while(node=walker.nextNode()){if(node.textContent.includes('产品说明文档')){const start=node.textContent.indexOf('产品说明文档'),range=new Range();range.setStart(node,start);range.setEnd(node,start+6);const selection=getSelection();selection.removeAllRanges();selection.addRange(range);const text=selection.toString();node.parentElement.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));return text}}})()""")
        assert selected=='产品说明文档'
        wait("!!document.querySelector('[role=toolbar][aria-label=引用选区]')")
        command('click','[role=toolbar][aria-label=引用选区] :is(button,[role=button]):last-child')
        if phone:wait("!document.querySelector('.mobile-preview')")
        composer=':is([data-testid=task-composer],.task-composer)'
        request= composer+' textarea[aria-label^="修改要求"]'
        open_composer_context(command,evaluate)
        wait("!!document.querySelector('"+request+"')")
        command('fill',request,'补充目标用户及使用场景')
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource===''"),'request-only composition must not require duplicate text'
        no_overflow();screenshot('conversation-refinement/'+client+'-pending-changes.png')
        click('发送 ↑')
        wait(f"{latest}.status==='succeeded'&&{latest}.id!=='{task}'")
        assert evaluate(f"{latest}.references[0].summary==='产品说明文档'&&{latest}.references[0].request==='补充目标用户及使用场景'")
        revised=evaluate(latest+'.artifactId')
        command('click','[data-preview-open="'+revised+'"]');wait("!!document.querySelector('[data-testid=document-preview]')")
        # Related context does not discard the opened artifact. Returning uses the same pinned object.
        click('关联内容');command('find','role','button' if phone else 'menuitem','click','--name','运行详情','--exact')
        wait("document.body.innerText.includes('未调用真实模型')")
        click('返回成果');wait("!!document.querySelector('[data-testid=document-preview]')")
        menu('比较上一版',phone);wait("!!document.querySelector('[data-testid=content-diff] [data-kind=remove]')")
        command('click','[data-testid=content-diff] [data-kind=remove]')
        command('click','[data-testid=content-diff] [data-kind=remove] :is(button,[role=button])')
        if phone:wait("!document.querySelector('.mobile-preview')")
        # Removed lines belong to v1; an existing v2 reader never changes their source identity.
        refs=evaluate("JSON.parse(localStorage.getItem('team-harness.composers.v1')||'{}')")
        assert evaluate("!!document.querySelector('"+composer+" [data-testid=context-references]')")
        source_button=composer+' [data-testid=context-references] :is(button[title],.reference-source)'
        open_composer_context(command,evaluate)
        command('click',source_button);wait("!!document.querySelector('[data-document-start][data-selected=true]')")
        assert evaluate("document.body.innerText.includes('v1')")
        no_overflow();screenshot('conversation-refinement/'+client+'-fixed-diff-source.png')
        command('press','Escape') if phone else command('click','aside[data-open=true] header [aria-label=关闭]')
        # Only one completed process disclosure remains; details do not occupy the reading area.
        assert evaluate("Array.from(document.querySelectorAll('[data-testid=turn-activity] [aria-expanded]')).every(node=>node.getAttribute('aria-expanded')==='false')")
        check(client+' precise document selection, request-only send, related context return and fixed deleted-line source')
    for phone in [False,True]:
        client='mobile' if phone else 'desktop'
        command('set','viewport',*(['390','844'] if phone else ['1440','900']))
        if phone:mobile()
        else:desktop()
        command('fill','[data-primary-editor=true]','直接开发一个亲子猜猜应用');command('press','Enter')
        wait(f"{latest}.status==='succeeded'&&{latest}.prompt==='直接开发一个亲子猜猜应用'")
        original=evaluate(latest+'.artifactId');task=evaluate(latest+'.id')
        for index,(element,request) in enumerate([('home.title','把标题改为“星空探索”'),('home.action','把按钮改为“开始探索”')]):
            if not evaluate("!!document.querySelector('aside[data-open=true],.mobile-preview')"):
                command('click','[data-preview-open="'+original+'"]')
            wait("!!document.querySelector('[data-testid=development-app]')")
            if evaluate("!!document.querySelector('[aria-label=添加批注]')"):
                command('focus','[data-testid=development-toolbar] [aria-label=添加批注]');command('press','Enter')
            command('click','[data-testid=development-app] [data-element="'+element+'"]')
            command('fill','[data-testid=development-comment] textarea',request)
            wait("Array.from(document.querySelectorAll('[data-testid=development-comment] button,[data-testid=development-comment] [role=button]')).some(node=>node.textContent.trim()==='加入待发送修改'&&!node.hasAttribute('disabled')&&node.getAttribute('aria-disabled')!=='true')")
            click('加入待发送修改')
            if phone:wait("!document.querySelector('.mobile-preview')")
            open_composer_context(command,evaluate)
            wait("document.querySelectorAll(':is([data-testid=task-composer],.task-composer) textarea[aria-label^=修改要求]').length==="+str(index+1))
        wait("document.querySelectorAll(':is([data-testid=task-composer],.task-composer) textarea[aria-label^=修改要求]').length===2")
        no_overflow();screenshot('conversation-refinement/'+client+'-multiple-changes.png')
        click('发送 ↑');wait(f"{latest}.status==='succeeded'&&{latest}.id!=='{task}'")
        assert evaluate(f"{store}.artifacts[0].development.changes['home.title']==='星空探索'&&{store}.artifacts[0].development.changes['home.action']==='开始探索'")
        revised=evaluate(latest+'.artifactId')
        command('click','[data-preview-open="'+revised+'"]');wait("!!document.querySelector('[data-testid=development-workspace]')")
        menu('比较上一版',phone);wait("!!document.querySelector('[data-testid=content-diff] [data-kind=remove] [aria-label^=引用此行]')")
        command('click','[data-testid=content-diff] [data-kind=remove]')
        click(evaluate("document.querySelector('[data-testid=content-diff] [data-kind=remove] [aria-label^=引用此行]').getAttribute('aria-label')"))
        if phone:wait("!document.querySelector('.mobile-preview')")
        open_composer_context(command,evaluate)
        command('click',':is([data-testid=task-composer],.task-composer) [data-testid=context-references] :is(button[title],.reference-source)')
        wait("!!document.querySelector('[data-testid=code-preview] [data-selected=true]')")
        no_overflow();screenshot('conversation-refinement/'+client+'-code-source.png')
        check(client+' two queued element requests apply separately and deleted config lines reopen the old code source')
    command('set','viewport','1440','900');desktop()
    long='编写一份对话体验规范文档：\n\n'+'\n\n'.join(str(i)+'、'+'保持单一输入框，按需打开成果并保留阅读位置。'*3 for i in range(18))
    command('fill','[data-primary-editor=true]',long)
    visible=evaluate("document.querySelector('[data-primary-editor=true]').innerText")
    assert all(line in visible for line in long.splitlines() if line), 'long input retains every supplied line'
    canonical=evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource")
    command('press','Enter');wait(f"{latest}.status==='succeeded'&&{latest}.prompt==="+json.dumps(canonical.strip(),ensure_ascii=False))
    disclosure='[data-testid=chat-transcript] [data-message-long] [data-message-toggle]'
    command('focus',disclosure);command('press','Enter');wait("document.querySelector('"+disclosure+"')?.getAttribute('aria-expanded')==='true'")
    command('focus',disclosure);command('press','Enter');wait("document.querySelector('"+disclosure+"')?.getAttribute('aria-expanded')==='false'")
    task=evaluate(latest+'.id');artifact=evaluate(latest+'.artifactId')
    for phone in [False,True]:
        command('set','viewport',*(['390','844'] if phone else ['1440','900']))
        if phone:mobile('task','?id='+task)
        else:desktop('task/'+task)
        command('click','[data-preview-open="'+artifact+'"]');wait("!!document.querySelector('[data-testid=document-preview]')")
        wait("!!document.querySelector('[data-document-start]')")
        wait("(()=>{const node=document.querySelector('[data-resource-scroll]'),scroll=node&&(Array.from(node.querySelectorAll('.uni-scroll-view')).find(n=>['auto','scroll'].includes(getComputedStyle(n).overflowY))??node);return scroll&&scroll.scrollHeight-scroll.clientHeight>250})()")
        evaluate("(()=>{const node=document.querySelector('[data-resource-scroll]'),scroll=Array.from(node.querySelectorAll('.uni-scroll-view')).find(n=>['auto','scroll'].includes(getComputedStyle(n).overflowY))??node;scroll.scrollTop=200;scroll.dispatchEvent(new Event('scroll'))})()")
        # A real nested scrolling control must not overwrite its reader's vertical position.
        # Keep the ownership probe independent of renderer-specific code wrapping.
        evaluate("(()=>{const host=document.querySelector('[data-testid=document-preview]'),nested=document.createElement('textarea');nested.setAttribute('aria-label','scroll ownership probe');nested.style.cssText='display:block;width:160px;height:44px;overflow:auto';nested.value='nested scrolling content\\n'.repeat(30);host.append(nested);nested.scrollTop=40;if(nested.scrollTop<1)throw new Error('nested scroll probe did not overflow');nested.dispatchEvent(new Event('scroll'));nested.remove()})()")
        click('关联内容');command('find','role','button' if phone else 'menuitem','click','--name','运行详情','--exact')
        click('返回成果');wait("!!document.querySelector('[data-testid=document-preview]')")
        wait("(()=>{const node=document.querySelector('[data-resource-scroll]'),scroll=node&&(Array.from(node.querySelectorAll('.uni-scroll-view')).find(n=>['auto','scroll'].includes(getComputedStyle(n).overflowY))??node);return scroll&&Math.abs(scroll.scrollTop-200)<2})()")
        if phone:command('press','Escape');wait("!document.querySelector('.mobile-preview')")
        else:
            command('click','aside[data-open=true] header [aria-label=关闭]')
            wait("!document.querySelector('aside[data-open=true]')&&document.querySelector('aside').getAnimations().every(animation=>animation.playState==='finished')")
        command('click','[data-preview-open="'+artifact+'"]');wait("!!document.querySelector('[data-testid=document-preview]')")
        wait("(()=>{const node=document.querySelector('[data-resource-scroll]'),scroll=node&&(Array.from(node.querySelectorAll('.uni-scroll-view')).find(n=>['auto','scroll'].includes(getComputedStyle(n).overflowY))??node);return scroll&&Math.abs(scroll.scrollTop-200)<2})()")
        no_overflow();screenshot('conversation-refinement/'+('mobile' if phone else 'desktop')+'-reader-position.png')
    check('long input disclosure and associated document scroll position survive context switching on both clients')
