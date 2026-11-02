"""Manus-style question → tool → files → fixed reference, using real UI entries."""
import json
import zipfile
from tempfile import TemporaryDirectory
from pathlib import Path
from verify_helpers import STORE, reset_desktop, role_clicker, open_composer_context, install_long_fixture


def verify_resource_readers(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check, clients=('desktop','mobile')):
    """Recorded fixture data, then real steps, tabs and history controls on both clients."""
    click = role_clicker(command)
    for client in clients:
        command('set', 'viewport', '1440' if client == 'desktop' else '390', '900' if client == 'desktop' else '844')
        reset_desktop(desktop, click, wait);install_long_fixture(command,evaluate,wait)
        evaluate("""(()=>{const d=JSON.parse(localStorage.getItem('team-harness.demo.v1')),t=d.tasks.find(t=>t.id==='task-demo');
        const oldTrace={schema:1,items:[{id:'record-terminal',type:'tool',tool:'terminal',title:'历史构建',status:'failed',output:{kind:'terminal',command:'npm run build',output:'旧记录不会被新尝试覆盖'}}]};
        t.attempt=2;t.status='succeeded';t.step=4;t.failFirst=false;delete t.pausedAt;
        t.attemptHistory=[{attempt:1,status:'failed',started:t.started,step:2,answer:{text:'保留的第一次尝试'},contentStream:oldTrace}];
        const artifact={id:'workspace-artifact',taskId:t.id,title:'资源工作区说明',version:1,approved:false,kind:'document',content:'# 资源工作区说明\\n\\n'+('这是保留阅读位置的长文档。\\n\\n'.repeat(100)),created:t.started};d.artifacts.push(artifact);t.artifactId=artifact.id;
        t.contentStream={schema:1,items:[
        {id:'record-search',type:'tool',tool:'browser',title:'检索工作区交互参考',status:'succeeded',output:{kind:'browser',title:'工作区交互参考',query:'资源页签与阅读位置',summary:'以下为本地验收保存的示例结果。',results:[{title:'资源身份与固定版本',url:'https://example.org/resources',summary:'同一资源复用页签，不同版本独立保存。'},{title:'历史记录与阅读位置',url:'https://example.org/history',summary:'回看历史时保留当前执行状态。'}]}},
        {id:'record-file',type:'tool',tool:'file',title:'更新工作区说明',status:'succeeded',output:{kind:'file',operation:'write',before:'# 修改前\\n\\n原始说明。',content:'# 修改后\\n\\n已补充资源切换和历史定位。'},resources:{artifactIds:[artifact.id]}},
        {id:'record-terminal',type:'tool',tool:'terminal',title:'检查生成结果',status:'succeeded',output:{kind:'terminal',command:'npm run build',output:'当前尝试的构建通过'}},{id:'workspace-answer',type:'answer'},{id:'workspace-artifact-event',type:'artifact',artifactId:artifact.id}]};
        localStorage.setItem('team-harness.demo.v1',JSON.stringify(d))})()""")
        if client == 'desktop':
            desktop('task?id=task-demo')
            command('reload')
            wait('window.__TEAM_APP__?.ready === true')
        else:
            mobile('task', '?id=task-demo')
        wait("!!document.querySelector('[data-turn-id=task-demo] [data-testid=progress-toggle]')")
        progress='[data-turn-id=task-demo] [data-testid=progress-toggle]'
        def expand_progress():
            wait("document.querySelector('[data-turn-id=task-demo] [data-testid=ai-answer]')?.getAttribute('data-display-settled')==='true'")
            if evaluate('document.querySelector('+json.dumps(progress)+').getAttribute("aria-expanded")!=="true"'):
                command('scrollintoview',progress)
                wait("(()=>{const button=document.querySelector("+json.dumps(progress)+");const rect=button.getBoundingClientRect();return button.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2))})()")
                command('click',progress)
        expand_progress()
        group='[data-turn-id=task-demo] [data-step-group-id="content-work:record-search"]'
        group_toggle=group+' [data-testid=step-group-toggle]'
        def open_recorded_search():
            wait('!!document.querySelector('+json.dumps(group)+')')
            if evaluate('document.querySelector('+json.dumps(group_toggle)+')?.getAttribute("aria-expanded")!=="true"'):
                command('scrollintoview',group_toggle)
                wait("(()=>{const b=document.querySelector("+json.dumps(group_toggle)+"),r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
                command('click',group_toggle)
                wait('document.querySelector('+json.dumps(group_toggle)+')?.getAttribute("aria-expanded")==="true"')
            recorded_search=group+' [data-step-item-id=record-search]'
            wait('!!document.querySelector('+json.dumps(recorded_search)+')')
            command('scrollintoview',recorded_search)
            command('click',recorded_search)
        open_recorded_search()
        wait("document.querySelectorAll('[data-testid=tool-detail] .th-search-results article').length===2")
        assert evaluate("document.querySelector('[data-testid=tool-history]').textContent.includes('记录 2 / 4')")
        no_overflow()
        screenshot('resource-workspace/'+client+'-search.png')
        click('上一条记录')
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('旧记录不会被新尝试覆盖')")
        assert evaluate("document.querySelector('[data-testid=tool-history]').textContent.includes('第 1 次尝试')")
        click('下一条记录')
        click('下一条记录')
        wait("document.querySelector('[data-testid=tool-detail]')?.dataset.toolKind==='file'")
        if client=='desktop':command('find','role','button','click','--name','修改前','--exact')
        else:command('click','[data-testid=tool-detail] [role=button][aria-pressed=false]')
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('原始说明')")
        screenshot('resource-workspace/'+client+'-file-before.png')
        if client=='desktop':
            command('find','role','button','click','--name','内容差异','--exact')
            wait("!!document.querySelector('[data-testid=tool-file-diff]')")
            assert evaluate("(()=>{const n=document.querySelector('[data-testid=tool-file-diff]'),removed=[...n.querySelectorAll('[data-kind=remove]')].map(x=>x.textContent).join(''),added=[...n.querySelectorAll('[data-kind=add]')].map(x=>x.textContent).join('');return removed.includes('原始说明。')&&added.includes('已补充资源切换和历史定位。')&&!removed.includes('已补充')&&!added.includes('原始说明')})()"), 'the diff separates the recorded removed and added lines'
            screenshot('resource-workspace/desktop-file-diff.png')
            command('find','role','button','click','--name','修改后','--exact')
        else:command('click','[data-testid=tool-detail] [role=button][aria-pressed=false]')
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('已补充资源切换')")
        command('click','[data-testid=tool-detail] [data-resource-artifact=workspace-artifact]')
        wait("Array.from(document.querySelectorAll('[data-testid=resource-tabs] [role=tab]')).filter(node=>!node.closest('[inert],[aria-hidden=true]')).length===2")
        screenshot('resource-workspace/'+client+'-document-tabs.png')
        reader="[data-resource-scroll^='workspace-artifact:']"
        scroll="(()=>{const root=document.querySelector("+json.dumps(reader)+");return [...(root?.querySelectorAll('.uni-scroll-view')??[])].find(node=>['auto','scroll'].includes(getComputedStyle(node).overflowY))??root})()"
        wait(scroll+'.scrollHeight>'+scroll+'.clientHeight+500')
        evaluate(scroll+'.scrollTop=420')
        wait(scroll+'.scrollTop>400')
        command('click','[data-resource-tab=tool]')
        wait("document.querySelector('[data-testid=tool-detail]')?.dataset.toolKind==='file'")
        command('click','[data-testid=tool-detail] [data-resource-artifact=workspace-artifact]')
        assert evaluate("Array.from(document.querySelectorAll('[data-testid=resource-tabs] [role=tab]')).filter(node=>!node.closest('[inert],[aria-hidden=true]')).length===2"), 'reopening a fixed resource deduplicates its tab'
        wait(scroll+'.scrollTop>400')
        command('focus','[data-resource-tab=tool]')
        command('press','Home')
        wait("document.querySelector('[data-resource-tab=tool]')?.getAttribute('aria-selected')==='true'&&document.activeElement?.getAttribute('data-resource-tab')==='tool'")
        click('返回最新记录')
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('当前尝试的构建通过')")
        if client=='desktop':assert evaluate("!document.querySelector('[data-testid=tool-file-diff]') && ![...document.querySelectorAll('[data-testid=tool-detail] button')].some(b=>b.textContent==='内容差异')"), 'a different tool event without before/after content must not expose a diff'
        assert evaluate(f"{STORE}.tasks.find(t=>t.id==='task-demo').status==='succeeded'")
        if client == 'mobile':
            command('set','viewport','320','568')
        no_overflow()
        screenshot('resource-workspace/'+client+'-latest.png')
        command('focus','[data-resource-tab=tool]')
        command('press','End')
        wait("document.querySelector('[data-resource-tab^=artifact]')?.getAttribute('aria-selected')==='true'&&document.activeElement?.getAttribute('data-resource-tab')?.startsWith('artifact:')")
        click('关闭资源 · 资源工作区说明')
        wait("Array.from(document.querySelectorAll('[data-testid=resource-tabs] [role=tab]')).filter(node=>!node.closest('[inert],[aria-hidden=true]')).length===1&&document.activeElement?.getAttribute('data-resource-tab')==='tool'")
        evaluate("(()=>{const data="+STORE+";data.theme='dark';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait("!!document.querySelector('[data-turn-id=task-demo] [data-testid=progress-toggle]')")
        expand_progress()
        open_recorded_search()
        wait("document.querySelectorAll('[data-testid=tool-detail] .th-search-results article').length===2")
        no_overflow()
        screenshot('resource-workspace/'+client+'-dark-search.png')
        if client=='mobile':
            command('set','viewport','1180','820')
            wait("document.querySelector('.mobile-preview')?.getAttribute('data-docked')==='true'")
            no_overflow()
            screenshot('resource-workspace/mobile-tablet-dark.png')
        check(client+' resource readers: saved search results, exact old attempt, before/after content, fixed document tabs, scroll restoration, deduplication, keyboard switch, close focus and latest record without execution changes; dark theme'+(' and mobile tablet' if client=='mobile' else ''))


def verify_question_between_work(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    click=role_clicker(command)
    for client in clients:
        command('set','viewport','1440' if client=='desktop' else '390','900' if client=='desktop' else '844')
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','生成需求文档，请先确认')
        command('press','Enter')
        wait("!!document.querySelector('[data-testid=question-card]')")
        task_id=evaluate(f'{STORE}.tasks[0].id')
        turn='[data-turn-id="'+task_id+'"]'
        evaluate("(()=>{const data="+STORE+";data.tasks[0].contentStream.items.unshift({id:'before-answer-note',type:'chat',text:'本地演示：先检查材料，再询问用户。'});localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait('!!document.querySelector('+json.dumps(turn+' [data-testid=question-card]')+')')
        command('click',turn+' [data-testid=question-card] .th-question-option:first-child')
        command('click',turn+' [data-testid=question-card] .th-workspace-primary')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        wait('document.querySelector('+json.dumps(turn+' [data-testid=ai-answer]')+')?.getAttribute("data-display-settled")==="true"')
        def assert_order():
            kinds=evaluate('(()=>{const root=document.querySelector('+json.dumps(turn)+');const nodes=[...root.querySelectorAll("[data-content-id]")].filter(n=>!n.parentElement.closest("[data-content-id]"));return nodes.filter(n=>n.querySelector("[data-testid=turn-activity], [data-testid=question-answered]")).map(n=>n.querySelector("[data-testid=question-answered]")?"question":"activity")})()')
            assert kinds==['activity','question','activity'], 'recorded process stays on each side of the answered question: '+str(kinds)
            assert evaluate(f"{STORE}.tasks[0].contentStream.items[0].id==='before-answer-note' && {STORE}.tasks[0].contentStream.items[1].type==='question'")
        assert_order()
        command('reload')
        wait('document.querySelectorAll('+json.dumps(turn+' [data-testid=progress-toggle]')+').length===2')
        assert_order()
        toggles=turn+' [data-testid=progress-toggle]'
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(toggles)+')).every(node=>node.textContent.includes("执行记录")&&!node.textContent.includes("工作了"))'), 'segment titles do not attribute the whole turn duration to each part'
        for index in (0,1):
            # Each toggle is in its own content wrapper, so use its segment identity.
            button=turn+' [data-content-id$="'+(':stream:before-answer-note' if index==0 else ':stream:'+task_id+':1:inputs')+'"] [data-testid=progress-toggle]'
            command('scrollintoview',button)
            if evaluate('document.querySelector('+json.dumps(button)+').getAttribute("aria-expanded")!=="true"'):command('click',button)
        assert evaluate('document.querySelectorAll('+json.dumps(toggles+'[aria-expanded=true]')+').length===2'), 'the two segments can be expanded independently'
        no_overflow();screenshot('manus-workspace-20261025/'+client+'-question-between-work.png')
        check(client+' recorded work, user answer and resumed work retain order through reload and independent expansion')


def verify_immediate_choice(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    """A recorded single-choice question sends on selection on both clients."""
    click=role_clicker(command)
    root='example-manus-long-expense'
    for client in clients:
        # Import through the visible desktop navigation before switching to a phone viewport.
        command('set','viewport','1416','827')
        reset_desktop(desktop,click,wait)
        wait(f"{STORE}.tasks.some(t=>t.id==={json.dumps(root)})")
        # Reconstruct the observed waiting state in this isolated browser profile.
        evaluate("""(()=>{const data="""+STORE+""",task=data.tasks.find(t=>t.id==='example-manus-long-expense');
        const q=task.contentStream.items.find(item=>item.type==='question').question;
        delete q.response;delete q.replyInNextTurn;task.status='running';task.started=Date.now();task.step=1;
        task.events=[{status:'queued',at:task.started},{status:'running',at:task.started+1}];
        data.tasks=data.tasks.filter(t=>!t.id.startsWith('example-manus-long-expense-'));
        localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""")
        if client=='desktop':desktop('task?id='+root);command('reload')
        else:
            command('set','viewport','390','844')
            mobile('task','?id='+root)
        card='[data-turn-id="'+root+'"] [data-testid=question-card]'
        wait('!!document.querySelector('+json.dumps(card)+')')
        wait("document.querySelector('[data-testid=question-card]').getAnimations({subtree:true}).every(a=>a.effect?.getTiming().iterations===Infinity||a.playState==='finished')")
        reading=evaluate("""(async()=>{const question=document.querySelector("""+json.dumps(card)+"""),root=question.closest('[data-testid=chat-transcript]');let port=root.parentElement;while(port&&!['auto','scroll'].includes(getComputedStyle(port).overflowY))port=port.parentElement;
        if(!port||question.offsetHeight<=port.clientHeight-40)throw Error('recorded question does not overflow the reading viewport');
        const before=port.scrollTop;if("""+json.dumps(client)+"""==='desktop')port.dispatchEvent(new WheelEvent('wheel',{deltaY:30,bubbles:true}));
        else for(const [type,y] of [['touchstart',200],['touchmove',170]]){const event=new Event(type);Object.defineProperty(event,'touches',{value:[{clientY:y}]});port.dispatchEvent(event)}
        port.scrollTop=Math.min(port.scrollHeight-port.clientHeight,before+60);port.dispatchEvent(new Event('scroll'));await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const reading=port.scrollTop;window.dispatchEvent(new Event('resize'));await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const after=port.scrollTop;port.scrollTop=port.scrollHeight-port.clientHeight;port.dispatchEvent(new Event('scroll'));await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const bottom=port.scrollTop;window.dispatchEvent(new Event('resize'));await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        return {before,reading,after,bottom,bottomAfter:port.scrollTop}})()""")
        assert reading['reading']>reading['before']+10, 'the long question has room for an actual downward reading position: '+repr(reading)
        assert abs(reading['after']-reading['reading'])<=2, 'layout refresh preserves manual reading inside an oversized question: '+repr(reading)
        assert abs(reading['bottomAfter']-reading['bottom'])<=2, 'reaching the bottom of an oversized question does not re-enable following and jump to its start: '+repr(reading)
        check(client+' long question preserves downward reading through a layout refresh')
        if client=='desktop':
            assert evaluate("(()=>{const n=document.querySelector('[data-testid=question-preview] .th-question-preview-excerpt');return n?.querySelector('h2')?.textContent==='产品与实现' && !!n.querySelector('li') && n.textContent.includes('结构') && n.hasAttribute('inert')})()"), 'the desktop thumbnail renders the recorded Markdown structure in an inert clipped preview'
        else:
            assert evaluate("document.querySelector('[data-testid=question-preview] .th-question-preview-subheading')?.textContent==='产品与实现' && !document.querySelector('[data-testid=question-preview] .th-question-preview-excerpt').textContent.includes('##')"), 'the compact preview presents the observed heading and first section without raw Markdown'
        if client=='desktop':
            def thumbnail_ratio():return evaluate("(()=>{const r=document.querySelector('[data-testid=question-preview] .th-question-preview-excerpt').getBoundingClientRect();return Math.abs(r.width/r.height-16/9)<0.02})()")
            assert thumbnail_ratio(), 'the desktop plan thumbnail keeps the recorded 16:9 shape'
            command('set','viewport','900','700');wait("innerWidth===900")
            assert thumbnail_ratio(), 'the thumbnail keeps its proportions in a narrow desktop window'
            command('set','viewport','1416','827');wait("innerWidth===1416")
        command('scrollintoview',card+' [data-testid=question-preview]')
        if client=='desktop':
            command('focus',card+' [data-testid=question-preview]')
            assert evaluate("(()=>{const root=document.querySelector('[data-testid=question-preview]'),inside=root.querySelector('.th-question-preview-excerpt'),link=document.createElement('a');link.href='#';inside.append(link);link.focus();const stayed=document.activeElement===root;link.remove();return stayed})()"), 'inert thumbnail contents cannot take focus from the preview control'
            command('press','Enter')
        else:command('click',card+' [data-testid=question-preview]')
        wait("document.querySelector('[data-testid=question-document]')?.textContent.includes('费阅移动应用：实施方案')")
        assert evaluate("!!document.querySelector('[data-testid=question-document] .th-project-code-tree [data-code-file-id=plan][aria-current=page]') && !!document.querySelector('[data-testid=question-document] [data-testid=project-code-markdown-preview]')"), 'the observed plan opens the project code workspace and its selected file'
        assert evaluate("(()=>{const root=document.querySelector('[data-testid=project-code-markdown-preview]'),h1=root?.querySelector('h1'),h2=root?.querySelector('h2'),p=root?.querySelector('p');return !!(h1&&h2&&p)&&getComputedStyle(h1).fontSize==='30px'&&getComputedStyle(h1).marginTop==='0px'&&getComputedStyle(h2).fontSize==='24px'&&getComputedStyle(p).fontSize==='16px'&&getComputedStyle(p).lineHeight==='24px'})()"), 'the document reader uses the recovered heading and paragraph typography'
        if client=='desktop':
            assert evaluate("(()=>{const t=document.querySelector('[data-testid=question-document] .th-project-code-toolbar');return t?.querySelector('button:first-child')?.disabled && t.querySelector('[aria-label=设置未采集]')?.disabled && t.querySelector('[aria-label=数据库未采集]')?.disabled})()"), 'a plan without a matching artifact cannot open preview or simulated administration'
            geometry=evaluate("(()=>{const r=document.querySelector('[data-testid=project-code-markdown-preview]'),h=r.querySelector('h1'),p=r.parentElement,header=p.querySelector(':scope > header');return {header:header.getBoundingClientRect().height,gap:h.getBoundingClientRect().top-header.getBoundingClientRect().bottom,scroll:p.scrollTop,padding:getComputedStyle(r).paddingTop,margin:getComputedStyle(h).marginTop}})()")
            assert abs(geometry['header']-37)<1 and abs(geometry['gap']-48)<1 and geometry['scroll']==0, 'desktop document header and initial title follow the recorded vertical geometry: '+repr(geometry)
            assert evaluate("(()=>{const r=document.querySelector('[data-testid=project-code-markdown-preview]');return getComputedStyle(r.querySelector('h1')).fontFamily===getComputedStyle(r.querySelector('p')).fontFamily})()"), 'the desktop document title uses the system font for closer Chinese reference alignment'
            assert evaluate("(()=>{const excerpt=document.querySelector('[data-testid=question-preview] .th-question-preview-excerpt');return excerpt.scrollHeight>excerpt.clientHeight && getComputedStyle(excerpt).overflowY==='hidden'})()"), 'the thumbnail clips the full recorded excerpt while the reader exposes its contents'
            assert evaluate("(()=>{const tabs=document.querySelector('[data-testid=resource-tabs]').getBoundingClientRect(),toolbar=document.querySelector('[data-testid=question-document] .th-project-code-toolbar').getBoundingClientRect();return Math.abs(tabs.bottom-toolbar.top)<2})()"), 'the project toolbar follows the resource tabs without an extra reader header'
            assert evaluate("(()=>{const label=document.querySelector('[data-testid=resource-tabs] [data-resource-tab^=\"project:\"] span');return label.scrollWidth<=label.clientWidth+1})()"), 'the project tab keeps the observed title readable'
        assert evaluate("(()=>{const tree=document.querySelector('[data-testid=question-document] .th-project-code-tree').textContent;return tree.includes('.gitignore')&&!tree.includes('TODO.md')&&!tree.includes('expo-env.d.ts')})()"), 'the initial project tree uses the earlier observed state'
        assert evaluate("document.querySelector('[data-testid=question-document]').textContent.includes('完整原文件未采集')")
        assert evaluate("document.querySelector('[data-testid=question-document]').textContent.includes('视觉探索') && document.querySelector('[data-testid=question-document]').textContent.includes('Expo Router 根布局和入口')"), 'the reader includes the additional sections observed in the official task'
        command('click','[data-testid=question-document] [data-testid=project-code-preview-toggle]')
        wait("document.querySelector('[data-testid=question-document] [data-testid=tool-output]')?.textContent.includes('## 视觉探索')")
        if client=='desktop':assert evaluate("Math.abs(document.querySelector('[data-testid=question-document] .th-project-code-file > header').getBoundingClientRect().height-37)<1"), 'the same compact file header remains in source mode'
        command('click','[data-testid=question-document] [data-testid=project-code-preview-toggle]')
        wait("!!document.querySelector('[data-testid=question-document] [data-testid=project-code-markdown-preview]')")
        no_overflow();screenshot('expense-recording/'+client+'-question-document.png')
        if client=='desktop':
            # Probe whether the question can scroll to the position seen in the official capture.
            evaluate("document.querySelector('[data-testid=question-preview]').scrollIntoView({block:'start',inline:'nearest',behavior:'instant'})")
            screenshot('expense-recording/desktop-question-scroll-probe.png')
        wait("(()=>{const n=document.querySelector('[data-testid=resource-tabs] .th-resource-tab-close'),r=n.getBoundingClientRect();return r.width>0&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
        command('click','[data-testid=resource-tabs] [data-active] .th-resource-tab-close')
        wait("!document.querySelector('[data-testid=question-document]')")
        if client=='desktop':
            wait("document.activeElement===document.querySelector("+json.dumps(card+' [data-testid=question-preview]')+")")
            command('scrollintoview',card+' [data-testid=question-preview]');command('focus',card+' [data-testid=question-preview]');command('press','Space')
            wait("!!document.querySelector('[data-testid=question-document] .th-project-code-tree')")
            command('click','[data-testid=resource-tabs] [data-active] .th-resource-tab-close')
            wait("!document.querySelector('[data-testid=question-document]')")
            wait("document.activeElement===document.querySelector("+json.dumps(card+' [data-testid=question-preview]')+")")
            check('desktop plan thumbnail blocks inner focus, opens with Enter and Space, and restores focus after closing')
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(t=>t.id==="+json.dumps(root)+");delete task.contentStream.items.find(i=>i.type==='question').question.preview.project;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('!!document.querySelector('+json.dumps(card+' [data-testid=question-preview]')+')')
        command('scrollintoview',card+' [data-testid=question-preview]');command('click',card+' [data-testid=question-preview]')
        wait("!!document.querySelector('[data-testid=question-document].th-question-document')")
        assert evaluate("!document.querySelector('[data-testid=question-document] .th-project-code-tree')"), 'a plan without explicit project identity remains an independent reader'
        command('click','[data-testid=resource-tabs] [data-active] .th-resource-tab-close')
        wait("!document.querySelector('[data-testid=question-document]')")
        if client=='desktop':
            note=card+' textarea'
            command('scrollintoview',note)
            sizing=evaluate("(()=>{const n=document.querySelector("+json.dumps(note)+"),s=getComputedStyle(n);return {supported:CSS.supports('field-sizing','content'),resize:s.resize,height:n.getBoundingClientRect().height,padding:s.padding}})()")
            assert sizing['supported'] and sizing['resize']=='none' and abs(sizing['height']-40)<1, 'empty recorded answer starts at 40px without a manual resize grip: '+repr(sizing)
            command('fill',note,'第一行\n第二行\n第三行\n第四行')
            assert evaluate("(()=>{const n=document.querySelector("+json.dumps(note)+");return n.getBoundingClientRect().height>40 && n.getBoundingClientRect().height<160})()"), 'multi-line answer grows to show its contents'
            screenshot('expense-recording/desktop-question-answer-multiline.png')
            command('fill',note,'\n'.join(['较长的回答']*15))
            assert evaluate("(()=>{const n=document.querySelector("+json.dumps(note)+");return Math.abs(n.getBoundingClientRect().height-160)<1 && n.scrollHeight>n.clientHeight && getComputedStyle(n).overflowY==='auto'})()"), 'long answer is capped at 160px and remains scrollable'
            wait("(()=>{const n=document.querySelector("+json.dumps(note)+"),c=document.querySelector('[data-testid=composer-activity]'),b=n.form.querySelector('[type=submit]'),r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2),jump=document.querySelector('[data-testid=chat-latest]')?.getBoundingClientRect();return document.activeElement===n && n.getBoundingClientRect().bottom<=c.getBoundingClientRect().top+1 && r.bottom<=c.getBoundingClientRect().top+1 && b.contains(hit) && (!jump || r.right<=jump.left || jump.right<=r.left || r.bottom<=jump.top || jump.bottom<=r.top)})()")
            screenshot('expense-recording/desktop-question-answer-long.png')
            command('fill',note,'')
            assert evaluate("Math.abs(document.querySelector("+json.dumps(note)+").getBoundingClientRect().height-40)<1"), 'clearing an answer restores the compact height'
            command('set','viewport','900','700');wait('innerWidth===900 && innerHeight===700')
            long_answer='\n'.join(['较长的回答']*14)
            command('fill',note,long_answer)
            submit=card+' button[type=submit]'
            wait("(()=>{const n=document.querySelector("+json.dumps(note)+"),b=n.form.querySelector('[type=submit]'),r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2),port=document.querySelector('[data-testid=chat-transcript]').getBoundingClientRect();return document.activeElement===n && b.contains(hit) && n.getBoundingClientRect().top>=port.top-1})()")
            no_overflow();screenshot('expense-recording/desktop-question-answer-narrow.png')
            command('click',submit)
            wait(f"{STORE}.tasks.find(t=>t.id==={json.dumps(root)}).contentStream.items.find(i=>i.type==='question').question.response?.text==="+json.dumps(long_answer,ensure_ascii=False))
            check('desktop narrow window submits the complete long question answer by clicking its visible button')
            evaluate("""(()=>{const data="""+STORE+""",task=data.tasks.find(t=>t.id==='example-manus-long-expense');
            const q=task.contentStream.items.find(item=>item.type==='question').question;
            delete q.response;delete q.replyInNextTurn;task.status='running';task.started=Date.now();task.step=1;
            task.events=[{status:'queued',at:task.started},{status:'running',at:task.started+1}];
            data.tasks=data.tasks.filter(t=>!t.id.startsWith('example-manus-long-expense-'));
            localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""")
            command('set','viewport','1416','827');command('reload');wait('!!document.querySelector('+json.dumps(card)+')')
            check('desktop recorded question answer grows and scrolls within the observed height bounds')
        command('scrollintoview',card+' textarea');command('fill',card+' textarea','先输入的其他想法')
        command('scrollintoview',card+' .th-question-option:first-child')
        command('click',card+' .th-question-option:first-child')
        wait(f"{STORE}.tasks.find(t=>t.id==={json.dumps(root)}).contentStream.items.find(i=>i.type==='question').question.response?.selected[0]==='continue'")
        assert evaluate(f"{STORE}.tasks.find(t=>t.id==={json.dumps(root)}).contentStream.items.find(i=>i.type==='question').question.response.text===''"),'choosing an immediate option does not append an earlier custom answer'
        assert evaluate("document.querySelector('.th-question-reply')?.textContent.trim()==='按方案继续，先预留会计系统接入'"), 'the choice is immediately shown as the user reply'
        command('reload')
        wait("!!document.querySelector('[data-testid=question-answered] .th-question-reply')")
        no_overflow();screenshot('expense-recording/'+client+'-answered.png')
        evaluate("""(()=>{const data="""+STORE+""",task=data.tasks.find(t=>t.id==='example-manus-long-expense');
        const q=task.contentStream.items.find(item=>item.type==='question').question;
        delete q.response;delete q.replyInNextTurn;task.status='running';task.started=Date.now();task.step=1;
        task.events=[{status:'queued',at:task.started},{status:'running',at:task.started+1}];
        data.tasks=data.tasks.filter(t=>!t.id.startsWith('example-manus-long-expense-'));
        localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""")
        command('reload');wait('!!document.querySelector('+json.dumps(card)+')')
        note=card+' textarea';command('scrollintoview',note);command('fill',note,'自定义回答')
        evaluate('(()=>{const input=document.querySelector('+json.dumps(note)+');input.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",isComposing:true,bubbles:true,cancelable:true}))})()')
        assert evaluate(f"!{STORE}.tasks.find(t=>t.id==={json.dumps(root)}).contentStream.items.find(i=>i.type==='question').question.response"),'IME composition does not submit the answer'
        command('focus',note);command('press','Shift+Enter')
        assert evaluate('document.querySelector('+json.dumps(note)+').value.includes("\\n")'),'Shift+Enter keeps a newline'
        command('fill',note,'自定义回答\n第二行');command('focus',note);command('press','Enter')
        wait(f"{STORE}.tasks.find(t=>t.id==={json.dumps(root)}).contentStream.items.find(i=>i.type==='question').question.response?.text==='自定义回答\\n第二行'")
        assert evaluate(f"{STORE}.tasks.find(t=>t.id==={json.dumps(root)}).contentStream.items.find(i=>i.type==='question').question.response.selected.length===0"),'the custom answer does not include an option'
        check(client+' immediate choice clears an earlier note; Enter, Shift+Enter and IME keep distinct answer behavior')
        def load_deferred(fixture):
            evaluate("""(()=>{const data="""+STORE+""",task=data.tasks.find(t=>t.id==='example-manus-long-expense');
            const event=task.contentStream.items.find(item=>item.type==='question');event.question="""+json.dumps(fixture,ensure_ascii=False)+""";event.id=event.question.id;
            task.status='running';task.started=Date.now();task.step=1;task.events=[{status:'queued',at:task.started},{status:'running',at:task.started+1}];
            data.tasks=data.tasks.filter(t=>!t.id.startsWith('example-manus-long-expense-'));
            localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""")
            command('reload');wait('document.querySelector('+json.dumps(card)+')?.dataset.questionMode==="deferred"')
        multi={'schema':1,'id':'deferred-multi-demo','prompt':'请选择**需要的功能**','multiple':True,'presentation':'deferred','options':[{'id':'capture','label':'票据拍摄'},{'id':'approval','label':'审批'}]}
        load_deferred(multi)
        assert evaluate('document.querySelector('+json.dumps(card+' .th-question-prompt strong')+')?.textContent==="需要的功能"'),'the recorded question uses the same Markdown presentation as the assistant body'
        command('scrollintoview',card+' .th-question-option:first-child');command('click',card+' .th-question-option:first-child');command('click',card+' .th-question-option:nth-child(2)')
        note=card+' textarea';command('fill',note,'另外支持预算');assert evaluate('document.querySelectorAll('+json.dumps(card+' [aria-pressed=true]')+').length===2'),'multiple choices remain selected when a note is typed'
        command('focus',note);command('press','Enter')
        response=f"{STORE}.tasks.find(t=>t.id==={json.dumps(root)}).contentStream.items.find(i=>i.type==='question').question.response"
        wait(response+"?.text==='另外支持预算'")
        assert evaluate(response+".selected.join(',')==='capture,approval'"),'the deferred answer retains both ordered options and its text'
        command('click','[data-testid=question-answered] summary');wait("document.querySelector('[data-testid=question-answered] details')?.open")
        assert evaluate("document.querySelector('[data-testid=question-answered] textarea[readonly]')?.value==='另外支持预算'")
        free={'schema':1,'id':'deferred-free-demo','prompt':'还有什么要求？','multiple':False,'presentation':'deferred','options':[]}
        load_deferred(free)
        assert evaluate('document.querySelector('+json.dumps(card+' textarea')+').getAttribute("aria-label")==="你的回答"'),'an optionless deferred question names its answer field'
        command('fill',card+' textarea','仅文字回答');command('focus',card+' textarea');command('press','Enter');wait(response+"?.text==='仅文字回答'")
        assert evaluate("document.querySelector('[data-testid=question-answered] summary').textContent.includes('显示回答')")
        command('click','[data-testid=question-answered] summary');wait("document.querySelector('[data-testid=question-answered] details')?.open")
        assert evaluate("document.querySelector('[data-testid=question-answered] textarea[readonly]')?.value==='仅文字回答'")
        no_overflow();check(client+' deferred multiple-choice and optionless questions submit and reopen their recorded answer')


def verify_recorded_child(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    click=role_clicker(command)
    for client in clients:
        command('set','viewport','1416','827')
        reset_desktop(desktop,click,wait)
        wait(f"{STORE}.tasks.some(t=>t.id==='example-manus-long-expense-4')")
        if client=='desktop':
            desktop('task?id=example-manus-long-expense-4')
        else:
            command('set','viewport','390','844')
            mobile('task','?id=example-manus-long-expense-4')
        budget_card='[data-turn-id="example-manus-long-expense-3"] [data-preview-open]'
        wait('!!document.querySelector('+json.dumps(budget_card)+')')
        command('scrollintoview',budget_card);command('click',budget_card)
        assert evaluate('!document.querySelector('+json.dumps('[data-turn-id="example-manus-long-expense-3"] [data-mobile-project-action]')+')'), 'an earlier view does not expose later project controls'
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='2'")
        if client=='mobile':
            command('click','[data-testid=expense-options-close]')
            wait("!document.querySelector('[data-testid=expense-preview]')")
        turn='[data-turn-id="example-manus-long-expense-4"]'
        toggle=turn+' [data-testid=progress-toggle]'
        wait('!!document.querySelector('+json.dumps(toggle)+')')
        assert evaluate('document.querySelector('+json.dumps(toggle)+').textContent.includes("工作了 9m 58s")'), 'the failed run retains its observed work duration'
        command('scrollintoview',toggle)
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")!=="true"'):command('click',toggle)
        card=turn+' [data-job-id="expense-recording:job:receipt-example"] :is(button,uni-button)'
        command('scrollintoview',card)
        if client=='desktop':
            assert evaluate("(()=>{const card=document.querySelector('[data-job-id=\\\"expense-recording:job:receipt-example\\\"]'),intro=document.querySelector('[data-step-item-id=\\\"expense-recording:travel-intro\\\"]');if(!card||!intro)return false;const r=card.getBoundingClientRect(),t=intro.getBoundingClientRect(),hit=document.elementFromPoint(r.left+1,r.top+r.height/2);return Math.abs(r.left-(t.left-8))<1&&Math.abs(r.right-(t.right+8))<1&&card.contains(hit)})()"), 'the embedded card extends beyond the text on both sides without clipping its clickable border'
        command('click',card)
        wait("document.querySelector('[data-testid=child-detail]')?.textContent.includes('pnpm check')")
        assert evaluate("document.querySelector('[data-testid=child-detail]').dataset.childStatus==='succeeded'")
        if client=='mobile':
            assert evaluate("document.querySelector('.mobile-preview .preview-head').textContent.includes('制作用于虚构报销流程的示例收据组件')"), 'the selected child name appears in the workspace header'
        else:
            assert evaluate("document.querySelector('[data-testid=resource-tabs] [aria-selected=true]').textContent.includes('子代理') && document.querySelector('[data-testid=job-panel-header]').textContent.includes('制作用于虚构报销流程的示例收据组件') && !document.querySelector('[data-testid=child-detail] h2')"), 'the shared job tab and selected child header match their separate source roles'
        assert evaluate("[...document.querySelectorAll('.th-child-result code')].map(node=>node.textContent).join('|')==='/home/ubuntu/feiyue/components/demo-receipt.tsx|pnpm check'"), 'recorded child result preserves its inline-code formatting'
        assert evaluate("document.querySelectorAll('[data-testid=resource-tabs] [role=tab]').length>=2"), 'the existing application and child keep independent tabs'
        if client=='desktop':
            # The official capture shows the fourth user prompt at y=195. Align
            # the reading position using a normal scroll gesture before comparing.
            top=evaluate("document.querySelector('[data-turn-id=example-manus-long-expense-4] [data-user-message]').getBoundingClientRect().top")
            if top<195:command('scroll','up',str(round(195-top)),'--selector','[data-chat-scroll]')
            command('mouse','move','1300','700')
            wait("document.getAnimations().every(a=>a.effect?.getTiming().iterations===Infinity||a.playState!=='running')")
        no_overflow();screenshot('expense-recording/'+client+'-recorded-child-collapsed.png')
        command('click','.th-child-more')
        wait("document.querySelector('.th-child-more')?.getAttribute('aria-expanded')==='true' && document.querySelector('.th-child-assignment')?.textContent.includes('isDemoReceipt')")
        command('click','.th-child-steps summary')
        assert evaluate("document.querySelectorAll('.th-child-steps [data-child-step]').length===7 && document.querySelector('.th-child-steps').open")
        no_overflow();screenshot('expense-recording/'+client+'-recorded-child.png')
        # A short string can exceed three rendered lines; measurement follows
        # layout and automatically exposes focused content below the fold.
        evaluate("(()=>{const c=document.querySelector('[data-child-assignment-content]');c.textContent='一\\n二\\n三\\n四\\n';c.style.whiteSpace='pre-wrap';const a=document.createElement('a');a.href='#';a.textContent='可聚焦内容';c.append(a)})()")
        wait("document.querySelector('[data-testid=child-detail]').hasAttribute('data-child-overflow')")
        command('click','.th-child-more');wait("document.querySelector('.th-child-more').getAttribute('aria-expanded')==='false'")
        command('focus','[data-child-assignment-content] a');wait("document.querySelector('.th-child-more').getAttribute('aria-expanded')==='true'")
        evaluate("document.querySelector('[data-child-assignment-content]').textContent='短内容'")
        wait("!document.querySelector('[data-testid=child-detail]').hasAttribute('data-child-overflow')")
        command('click','[data-testid=resource-tabs] .th-resource-tab[data-active] .th-resource-tab-close')
        wait("!document.querySelector('[data-testid=child-detail]')")
        if client=='mobile' and evaluate("!!document.querySelector('[data-testid=expense-preview]')"):
            command('click','[data-testid=expense-options-close]')
            wait("!document.querySelector('[data-testid=expense-preview]')")
        summary=turn+' [data-step-item-id="expense-recording:travel-1"]'
        command('scrollintoview',summary+' [data-testid=recorded-summary-toggle]')
        command('click',summary+' [data-testid=recorded-summary-toggle]')
        action=summary+' [data-testid=recorded-action]:is(button,[role=button])'
        command('scrollintoview',action);command('click',action)
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('MONTHLY_BUDGET_CENTS')")
        wait("!!document.querySelector('[data-testid=tool-output] .shiki')")
        assert evaluate("document.querySelector('.th-project-code-file').textContent.includes('并非完整文件')")
        assert evaluate("(()=>{const n=document.querySelector('[data-testid=project-code-provenance]');return n?.getClientRects().length>0&&n.getAttribute('title')?.includes('并非完整文件')&&n.textContent.includes('并非完整文件')})()"), 'the partial source remains visibly identified and accessible'
        assert evaluate("document.querySelector('[data-testid=tool-output]').textContent.trimStart().startsWith('import type')"), 'the provenance notice must not become a fabricated source line'
        assert evaluate("document.querySelector('[data-testid=tool-output]').textContent.includes('export type PolicyEvaluation') && document.querySelector('[data-testid=tool-output]').textContent.includes('missing_rece…')"), 'visible source lines are retained and the clipped identifier stays explicitly truncated'
        assert evaluate("new Set([...document.querySelectorAll('[data-testid=tool-output] .shiki span[style*=color]')].map(n=>getComputedStyle(n).color)).size>1"), 'the observed TypeScript is displayed with syntax colors'
        assert evaluate("getComputedStyle(document.querySelector('[data-testid=tool-output] .shiki')).fontSize") == ('13px' if client=='desktop' else '11px'), 'source typography uses the intended desktop and narrow-screen sizes'
        assert evaluate("(()=>{const n=document.querySelectorAll('[data-testid=tool-output] .shiki .line');return n.length>1&&Math.abs(n[1].getBoundingClientRect().top-n[0].getBoundingClientRect().top-19)<1})()"), 'syntax-highlighted source uses the measured 19px row height without inserted blank rows'
        if client=='mobile':
            assert evaluate("document.querySelector('.mobile-preview .preview-head').textContent.includes('费阅') && !document.querySelector('.mobile-preview .preview-head').textContent.includes('正在创建')"), 'a completed file read must not claim an active write'
        no_overflow();screenshot('expense-recording/'+client+'-recorded-tool.png')
        active_tab=evaluate("document.querySelector('[data-testid=resource-tabs] [role=tab][aria-selected=true]').dataset.resourceTab")
        tab_count=evaluate("document.querySelectorAll('[data-testid=resource-tabs] [role=tab]').length")
        command('click','[data-testid=tool-detail] .th-project-code-toolbar button:first-child')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='2'")
        assert evaluate("document.querySelector('[data-testid=resource-tabs] [role=tab][aria-selected=true]').dataset.resourceTab") == active_tab, 'the captured file and its preview use the same version tab'
        assert evaluate("document.querySelectorAll('[data-testid=resource-tabs] [role=tab]').length") == tab_count, 'switching views must not create a duplicate application tab'
        command('click','[data-testid=development-toolbar] [aria-label=代码]')
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('MONTHLY_BUDGET_CENTS')")
        wait("(()=>{const n=document.querySelector('[data-testid=resource-tabs] .th-resource-tab[data-active] .th-resource-tab-close'),r=n.getBoundingClientRect();return r.width>0&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
        command('click','[data-testid=resource-tabs] .th-resource-tab[data-active] .th-resource-tab-close')
        wait("!document.querySelector('[data-testid=resource-tabs] [role=tab][aria-selected=true]') && ![...document.querySelectorAll('[data-testid=tool-output]')].some(n=>!n.closest('[inert],[aria-hidden=true]'))")
        assert evaluate("!document.activeElement?.closest('[inert],[aria-hidden=true]')"), 'closing the reader must not leave focus in the hidden panel'
        check(client+' recorded child and file excerpt open independently from their original events')
        if client=='desktop':
            # The official reference was captured after the recovery turn; keep
            # the latest conversation selected while revisiting the earlier job.
            desktop('task?id=example-manus-long-expense-5')
            latest_preview='[data-turn-id="example-manus-long-expense-5"] [data-preview-open]'
            wait('!!document.querySelector('+json.dumps(latest_preview)+')')
            command('scrollintoview',latest_preview);command('click',latest_preview)
            wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='3'")
            wait('!!document.querySelector('+json.dumps(toggle)+')')
            command('scrollintoview',toggle)
            if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")!=="true"'):command('click',toggle)
            command('scrollintoview',card);command('click',card)
            wait("document.querySelector('[data-testid=child-detail]')?.textContent.includes('pnpm check')")
            summary_toggle=summary+' [data-testid=recorded-summary-toggle]'
            if evaluate('document.querySelector('+json.dumps(summary_toggle)+')?.getAttribute("aria-expanded")==="true"'):
                command('scrollintoview',summary_toggle);command('click',summary_toggle)
                wait('document.querySelector('+json.dumps(summary_toggle)+')?.getAttribute("aria-expanded")==="false"')
            for _ in range(4):
                top=evaluate("document.querySelector('[data-turn-id=example-manus-long-expense-4] [data-user-message]').getBoundingClientRect().top")
                if abs(top-195)<=1:break
                command('scroll','up' if top<195 else 'down',str(round(abs(195-top))),'--selector','[data-chat-scroll]')
            command('mouse','move','1300','700')
            wait("document.getAnimations().every(a=>a.effect?.getTiming().iterations===Infinity||a.playState!=='running')")
            no_overflow();screenshot('expense-recording/desktop-recorded-child-latest.png')
            check('desktop latest conversation revisits the fourth-turn child with its original event identity')


def verify_expense_preview(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    click=role_clicker(command)
    task='example-manus-long-expense-5'
    for client in clients:
        command('set','viewport','1416','827')
        reset_desktop(desktop,click,wait)
        wait(f"{STORE}.artifacts.some(a=>a.taskId==={json.dumps(task)} && a.version===3)")
        if client=='desktop':desktop('task?id='+task)
        else:
            command('set','viewport','390','844');mobile('task','?id='+task)
        card='[data-turn-id="'+task+'"] [data-preview-open]'
        wait('!!document.querySelector('+json.dumps(card)+')')
        command('scrollintoview',card);command('click',card)
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='3'")
        assert evaluate("document.querySelector('[data-testid=expense-preview]').textContent.includes('本地演示')")
        toolbar='[data-testid=development-toolbar]'
        if client=='desktop':
            command('click',toolbar+' [aria-label=代码]')
            wait("!!document.querySelector('[data-code-file-id=plan]')")
            command('scrollintoview','[data-code-file-id=plan]');command('click','[data-code-file-id=plan]')
            wait("!!document.querySelector('[data-testid=project-code-markdown-preview]')")
            command('set','viewport','820','700')
            wait("!!document.querySelector('[data-preview-only=true] main[inert]') && !!document.querySelector('aside[data-open=true] [data-testid=project-code-markdown-preview]')")
            assert evaluate("document.querySelector('[data-code-file-id=plan]')?.getAttribute('aria-current')==='page'")
            no_overflow()
            screenshot('expense-recording/desktop-narrow-code.png')
            command('focus','aside[data-open=true]')
            command('press','Escape')
            wait("!document.querySelector('aside[data-open=true]') && !document.querySelector('main[inert]')")
            wait('document.activeElement===document.querySelector('+json.dumps(card)+')')
            command('click',card)
            wait("!!document.querySelector('[data-preview-only=true] [data-testid=project-code-markdown-preview]')")
            command('set','viewport','1416','827')
            wait("!document.querySelector('[data-preview-only=true]') && !!document.querySelector('aside[data-open=true] [data-testid=project-code-markdown-preview]')")
            assert evaluate("document.querySelector('[data-code-file-id=plan]')?.getAttribute('aria-current')==='page'")
            preview_button=toolbar+' button[aria-label=预览]'
            command('focus',preview_button)
            assert evaluate('document.activeElement===document.querySelector('+json.dumps(preview_button)+')'), 'the preview button must receive keyboard focus after resizing'
            command('press','Enter')
            wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='3'")
            check('desktop narrow workspace retains the selected file across resizing, supports keyboard preview and restores focus after closing')
        command('click',toolbar+' [aria-label=设置]')
        wait("(()=>{const n=document.querySelector('[data-testid=project-admin]');return n?.dataset.pane==='settings'&&n.getClientRects().length>0})()")
        assert evaluate("document.querySelector('[data-testid=project-admin]').textContent.includes('本地模拟')"), 'settings must identify their local-only scope'
        command('click','[data-testid=project-admin] [data-settings-section=backend]')
        wait("document.querySelector('[data-testid=project-admin]').textContent.includes('未连接后端服务')")
        command('click','[data-testid=project-admin] [data-settings-section=general]')
        wait("!!document.querySelector('[data-testid=project-manage-build]')")
        if client=='desktop':
            command('set','viewport','600','700')
            wait("!!document.querySelector('[data-preview-only=true] [data-testid=project-admin]')")
            assert evaluate("(()=>{const a=document.querySelector('[data-testid=project-admin]'),b=a?.querySelector('[data-testid=project-manage-build]'),p=b?.parentElement?.parentElement;return !!b && !!p && a.scrollWidth<=a.clientWidth+1 && p.scrollWidth<=p.clientWidth+1 && a.textContent.includes('本地模拟')})()"), 'narrow desktop settings must not clip the build controls or simulation notice'
            command('scrollintoview','[data-testid=project-manage-build]')
            command('focus','[data-testid=project-manage-build]');command('press','Enter')
            wait("!!document.querySelector('[role=dialog][aria-label=构建与发布]')")
            command('press','Escape');wait("!document.querySelector('[role=dialog][aria-label=构建与发布]')")
            command('set','viewport','1416','827')
            wait("!document.querySelector('[data-preview-only=true]') && !!document.querySelector('[data-testid=project-manage-build]')")
            check('desktop narrow project settings keep the mock build dialog reachable by keyboard')
        command('click','[data-testid=project-badge]')
        assert evaluate("document.querySelector('[data-testid=project-badge]').getAttribute('aria-checked')==='true'")
        command('click','[data-testid=project-manage-build]')
        wait("!!document.querySelector('[role=dialog][aria-label=构建与发布]')")
        command('click','[role=dialog][aria-label=构建与发布] [role=tab]:last-child')
        wait("document.querySelector('[role=dialog][aria-label=构建与发布] [role=tab]:last-child').getAttribute('aria-selected')==='true'")
        assert evaluate("document.querySelector('[role=dialog][aria-label=构建与发布]').textContent.includes('未接入应用构建和发布')")
        assert evaluate("(()=>{const n=[...document.querySelectorAll('[role=dialog][aria-label=构建与发布] [data-testid=project-build-action],[role=dialog][aria-label=构建与发布] [data-testid=project-publish-action]')];return n.length===2&&n.every(item=>item.disabled===true||item.getAttribute('disabled')==='true')})()"), 'local mock must not expose real build or publish actions'
        command('press','Escape')
        wait("!document.querySelector('[role=dialog][aria-label=构建与发布]')")
        command('click',toolbar+' [aria-label=数据库]')
        wait("(()=>{const n=document.querySelector('[data-testid=project-admin]');return n?.dataset.pane==='database'&&n.getClientRects().length>0})()")
        assert evaluate("document.querySelector('[data-testid=project-admin]').textContent.includes('未连接数据库')")
        if client=='desktop':
            assert evaluate("(()=>{const a=document.querySelector('[data-testid=project-admin]'),note=[...a.querySelectorAll('p')].find(n=>n.textContent.includes('未连接数据库')),empty=[...a.querySelectorAll('div')].find(n=>n.textContent.trim()==='暂无数据');if(!note||!empty)return false;const range=document.createRange();range.selectNodeContents(empty);return range.getBoundingClientRect().top-note.getBoundingClientRect().bottom<40})()"), 'the empty-table state follows the database notice near the toolbar'
            assert evaluate("(()=>{const n=document.querySelector('[data-testid=project-admin] nav[aria-label=数据库分页]');return !!n && n.querySelector('[aria-current=page]')?.textContent==='1' && [...n.querySelectorAll('button')].length===2 && [...n.querySelectorAll('button')].every(b=>b.disabled)})()"), 'empty local data shows page one with both navigation controls disabled'
            screenshot('expense-recording/desktop-database-empty.png')
            command('set','viewport','600','700')
            wait("!!document.querySelector('[data-preview-only=true] [data-testid=project-admin]')")
            assert evaluate("(()=>{const f=document.querySelector('[data-testid=project-admin] footer');return !!f && f.scrollWidth<=f.clientWidth+1})()"), 'database pagination fits the narrow desktop workspace'
            command('set','viewport','1416','827');wait("!document.querySelector('[data-preview-only=true]')")
        if client=='mobile':
            command('set','viewport','320','844');no_overflow();command('set','viewport','390','844')
        command('click','[data-testid=project-db-columns]')
        wait("!!document.querySelector('[data-testid=project-admin] [data-column=email]')")
        command('click','[data-testid=project-admin] [data-column=email]')
        assert evaluate("document.querySelector('[data-testid=project-admin] [data-column=email]').getAttribute('aria-checked')==='false'")
        command('click','[data-testid=project-page-size]')
        command('click','[data-testid=project-admin] [data-page-size="25"]')
        assert evaluate("document.querySelector('[data-testid=project-page-size]').textContent.includes('25')")
        command('click','[data-testid=project-db-refresh]')
        wait("document.querySelector('[data-testid=project-admin]').textContent.includes('本地模拟数据已刷新')")
        command('click',toolbar+' :is(button,uni-button)[aria-label=预览]')
        wait("(()=>{const n=document.querySelector('[data-testid=expense-preview]');return n?.dataset.expenseRelease==='3'&&n.getClientRects().length>0})()")
        command('click',toolbar+' [aria-label=设置]')
        wait("(()=>{const n=document.querySelector('[data-testid=project-badge]');return n?.getAttribute('aria-checked')==='true'&&n.getClientRects().length>0})()")
        command('click',toolbar+' :is(button,uni-button)[aria-label=预览]')
        wait("(()=>{const n=document.querySelector('[data-testid=expense-preview]');return n?.dataset.expenseRelease==='3'&&n.getClientRects().length>0})()")
        history='[data-testid=development-toolbar] [aria-label=版本历史]'
        dialog='[role=dialog][aria-label=版本历史]'
        command('focus',history);command('press','Enter')
        wait("document.querySelector('[role=dialog][aria-label=版本历史] [data-version-id]:nth-child(2)')!==null")
        assert evaluate("document.querySelectorAll('[role=dialog][aria-label=版本历史] [data-version-id]').length===3"), 'history must use the actual fixed versions'
        assert evaluate("document.querySelector('[role=dialog][aria-label=版本历史] [data-version-id]:first-child').getAttribute('aria-pressed')==='true'")
        command('press','Escape')
        wait("!document.querySelector('[role=dialog][aria-label=版本历史]')")
        wait("document.activeElement?.getAttribute('aria-label')==='版本历史'")
        command('click',history)
        wait("!!document.querySelector('[role=dialog][aria-label=版本历史] [data-version-id]:nth-child(2)')")
        command('focus',dialog+' [data-version-id]:nth-child(2)');command('press','Enter')
        wait("document.querySelector('[role=dialog][aria-label=版本历史] [data-version-id]:nth-child(2)').getAttribute('aria-pressed')==='true'")
        assert evaluate("document.querySelector('[role=dialog][aria-label=版本历史] [aria-label=所选版本详情]').textContent.includes('v2')"), 'selection must update the actual version detail'
        command('click',dialog+' [aria-label=所选版本详情] > :is(button,uni-button)')
        wait("!document.querySelector('[role=dialog][aria-label=版本历史]') && document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='2'")
        wait("document.activeElement?.getAttribute('aria-label')==='版本历史'")
        command('click',history)
        wait("!!document.querySelector('[role=dialog][aria-label=版本历史] [data-version-id]:nth-child(3)')")
        command('click',dialog+' [data-version-id]:nth-child(3)')
        command('click',dialog+' [aria-label=所选版本详情] > :is(button,uni-button)')
        wait("!document.querySelector('[role=dialog][aria-label=版本历史]') && document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='1'")
        command('click',toolbar+' [aria-label=代码]')
        wait("document.querySelector('[data-testid=project-code-markdown-preview]')?.textContent.includes('产品与实现')")
        first_folder='[data-testid=project-code-folder][data-folder-name=lib]'
        command('scrollintoview',first_folder);command('click',first_folder)
        wait("!!document.querySelector("+json.dumps(first_folder)+").parentElement.querySelector('[data-testid=project-folder-unrecorded]')")
        assert evaluate("!document.querySelector('[data-code-file-id=policy]') && !document.querySelector('[data-code-file-id=todo]') && !!document.querySelector('[data-code-file-id=plan]')"), 'v1 must not show excerpts first observed in later versions'
        no_overflow();screenshot('expense-recording/'+client+'-expense-v1-plan.png')
        command('click',first_folder)
        if client=='desktop':
            evaluate("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>new Promise(resolve=>{window.__finishVersionCopy=resolve})}});true")
            command('focus','[data-testid=project-code-copy]');command('press','Enter')
            wait("typeof window.__finishVersionCopy==='function'")
        command('click',toolbar+' :is(button,uni-button)[aria-label=预览]')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='1'")
        command('click',history)
        wait("!!document.querySelector('[role=dialog][aria-label=版本历史] [data-version-id]:first-child')")
        command('click',dialog+' [data-version-id]:first-child')
        command('click',dialog+' [aria-label=所选版本详情] > :is(button,uni-button)')
        wait("!document.querySelector('[role=dialog][aria-label=版本历史]') && document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='3'")
        if client=='desktop':
            command('click',toolbar+' [aria-label=代码]')
            wait("!!document.querySelector('[data-testid=project-code-copy]')")
            evaluate("window.__finishVersionCopy();delete window.__finishVersionCopy;true")
            evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
            assert evaluate("document.querySelector('[data-testid=project-code-copy]')?.getAttribute('aria-label')==='复制文件内容'"), 'a previous version cannot mark the current version as copied'
            evaluate("delete navigator.clipboard;true")
            command('click',toolbar+' :is(button,uni-button)[aria-label=预览]')
            wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='3'")
        assert evaluate("(()=>{const n=document.querySelector('[data-testid=development-toolbar]');return !!n&&!n.textContent.includes('全部页面')&&!n.querySelector('[aria-label=选择引用],[aria-label=添加批注],[aria-label=显示选项]')})()"), 'the expense preview must not offer page tools it cannot use'
        assert evaluate("(()=>{const s=getComputedStyle(document.querySelector('.th-expense-quick [type=button]'));return s.borderTopWidth==='0px'&&s.display==='flex'})()"), 'quick actions must use the designed controls on both clients'
        assert evaluate("document.querySelector('[data-testid=expense-options]').getAttribute('aria-expanded')==='false'")
        command('click','[data-testid=expense-options]')
        wait("document.querySelector('[data-testid=expense-options]').getAttribute('aria-expanded')==='true' && !!document.querySelector('[data-testid=artifact-provenance] [aria-label=上一版本]:not([disabled])')")
        command('click','[data-preview-mode] [aria-label=比较上一版]')
        wait("document.querySelector('[data-testid=content-diff]')?.textContent.includes('仅比较已记录的交付说明')")
        assert evaluate("!document.querySelector('[data-testid=content-diff] [aria-label^=引用]')"), 'delivery summaries must not be offered as original source lines'
        command('click','[data-preview-mode] [aria-label=返回成果]')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='3'")
        command('click','[data-testid=artifact-provenance] [aria-label=上一版本]')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='2'")
        if evaluate("document.querySelector('[data-testid=expense-options]').getAttribute('aria-expanded')!=='true'"):command('click','[data-testid=expense-options]')
        command('click','[data-testid=artifact-provenance] [aria-label=下一版]')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='3'")
        assert evaluate("document.querySelectorAll('[data-testid=resource-tabs] [data-resource-tab^=\"project:\"]').length===1"), 'switching fixed versions must reuse the application tab'
        if evaluate("document.querySelector('[data-testid=expense-options]').getAttribute('aria-expanded')==='true'"):command('click','[data-testid=expense-options]')
        no_overflow();screenshot('expense-recording/'+client+'-expense-home.png')
        command('click','[data-testid=development-toolbar] [aria-label=代码]')
        if client=='desktop':
            folder='[data-testid=project-code-folder][data-folder-name=lib]'
            command('scrollintoview',folder);command('click',folder)
            wait("!!document.querySelector('[data-code-file-id=policy]')")
            command('click','[data-code-file-id=policy]');command('click',folder)
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('MONTHLY_BUDGET_CENTS')")
        assert evaluate("document.querySelector('.th-project-code-file').textContent.includes('v2 的片段')"), 'the code view must identify the recorded version and incomplete source'
        if client=='desktop':assert evaluate("(()=>{const tree=document.querySelector('.th-project-code-tree').getBoundingClientRect(),pane=document.querySelector('[data-testid=development-scroll]').getBoundingClientRect();return Math.abs(tree.width-180)<1&&Math.abs(tree.left-pane.left)<1&&document.querySelector('[data-testid=development-toolbar]').getBoundingClientRect().height===56})()"), 'the recorded desktop tree begins at the workspace edge and preserves the observed dimensions'
        assert evaluate("document.querySelector('.th-project-code-tree').textContent.includes('.manus-starter-init.json') && document.querySelector('.th-project-code-tree').textContent.includes('tsconfig.json')"), 'the root tree preserves full observed names, including entries below the viewport'
        folder='[data-testid=project-code-folder][data-folder-name=lib]'
        assert evaluate("document.querySelector("+json.dumps(folder)+").getAttribute('aria-expanded')==='false' && !document.querySelector('[data-code-file-id=policy]')"), 'the captured code view keeps lib collapsed even while its file is open'
        command('scrollintoview',folder);command('focus',folder);command('press','Enter')
        wait("document.querySelector("+json.dumps(folder)+").getAttribute('aria-expanded')==='true' && !!document.querySelector('[data-code-file-id=policy]')")
        command('click',folder);wait("document.querySelector("+json.dumps(folder)+").getAttribute('aria-expanded')==='false' && !document.querySelector('[data-code-file-id=policy]')")
        assert evaluate("document.querySelector('[data-testid=tool-output]').textContent.includes('MONTHLY_BUDGET_CENTS')"), 'collapsing a directory must not change the open file'
        command('click',folder);wait("document.querySelector("+json.dumps(folder)+").getAttribute('aria-expanded')==='true' && !!document.querySelector('[data-code-file-id=policy]')")
        unknown='[data-testid=project-code-folder][data-folder-name=".expo"]'
        command('scrollintoview',unknown);command('click',unknown)
        wait("document.querySelector("+json.dumps(unknown)+").parentElement.querySelector('[data-testid=project-folder-unrecorded]')?.textContent.includes('未采集')")
        command('click',unknown)
        no_overflow();screenshot('expense-recording/'+client+'-expense-code.png')
        plan='[data-code-file-id=plan]'
        command('scrollintoview',plan);command('focus',plan);command('press','Enter')
        wait("document.querySelector('[data-testid=project-code-markdown-preview]')?.textContent.includes('视觉探索')")
        assert evaluate("document.querySelector('[data-testid=project-code-provenance]').getAttribute('title').includes('未取得原文件')"), 'the shared recorded plan remains labeled as an excerpt'
        assert evaluate("document.querySelector('[data-testid=project-code-markdown-preview]').textContent.includes('Expo Router 根布局和入口')"), 'the file tree opens the same observed plan as the question card'
        if client=='desktop':assert evaluate("getComputedStyle(document.querySelector('[data-testid=project-code-markdown-preview] ul:not(.contains-task-list)')).paddingLeft==='26px'"), 'ordinary document lists keep their original indentation'
        todo='[data-code-file-id=todo]'
        command('scrollintoview',todo);command('focus',todo);command('press','Enter')
        wait("document.querySelector('[data-testid=project-code-markdown-preview]')?.textContent.includes('交付范围与当前状态')")
        assert evaluate("document.querySelector('.th-project-code-file').textContent.includes('未取得原文件')"), 'the v3 preview must identify reconstructed content'
        assert evaluate("document.querySelectorAll('[data-testid=project-code-markdown-preview] input[type=checkbox]').length===14"), 'the observed checklist remains structured in the preview'
        assert evaluate("getComputedStyle(document.querySelector('[data-testid=project-code-markdown-preview] li:has(input[type=checkbox])')).listStyleType==='none'"), 'checklist items must not gain extra list bullets'
        if client=='desktop':assert evaluate("(()=>{const root=document.querySelector('[data-testid=project-code-markdown-preview]'),heading=root.querySelector('h1'),list=root.querySelector('ul.contains-task-list'),checkbox=list?.querySelector('input[type=checkbox]');return !!(heading&&list&&checkbox) && getComputedStyle(list).paddingLeft==='0px' && Math.abs(heading.getBoundingClientRect().left-checkbox.getBoundingClientRect().left)<2})()"), 'the project checklist aligns its checkbox column with the document heading'
        assert evaluate("document.querySelector('[aria-label=\"原文件未取得，不能下载\"]').disabled"), 'the unknown original cannot be downloaded'
        if client=='mobile':assert evaluate("[...document.querySelectorAll('.th-project-file-actions [type=button]')].every(n=>{const r=n.getBoundingClientRect();return r.width>=44&&r.height>=44})"), 'mobile file actions keep a 44px touch target'
        no_overflow();screenshot('expense-recording/'+client+'-project-code-markdown-preview.png')
        if client=='desktop':
            command('set','viewport','1392','654');no_overflow();screenshot('expense-recording/desktop-project-code-markdown-preview-1392.png');command('set','viewport','1416','827')
            reader='.th-project-code-file'
            assert evaluate("(()=>{const n=document.querySelector("+json.dumps(reader)+");return !!n&&n.scrollHeight>n.clientHeight+200})()"), 'the file reader scrolls independently of the project tree'
            tree_top=evaluate("document.querySelector('.th-project-code-tree').getBoundingClientRect().top")
            command('focus',reader);command('press','PageDown')
            wait("document.querySelector("+json.dumps(reader)+").scrollTop>40")
            command('scroll','down','420','--selector',reader)
            wait("document.querySelector("+json.dumps(reader)+").scrollTop>200")
            saved=evaluate("document.querySelector("+json.dumps(reader)+").scrollTop")
            assert evaluate("Math.abs(document.querySelector('.th-project-code-tree').getBoundingClientRect().top-"+str(tree_top)+")<2"), 'reading a file does not scroll the project tree'
            assert evaluate("(()=>{const n=document.querySelector("+json.dumps(reader)+"),h=n.querySelector('header');return Math.abs(h.getBoundingClientRect().top-n.getBoundingClientRect().top)<2})()"), 'file actions stay visible while the document scrolls'
            screenshot('expense-recording/desktop-project-code-scrolled.png')
            command('scrollintoview',plan);command('click',plan)
            wait("document.querySelector('[data-code-file-id=plan]')?.getAttribute('aria-current')==='page' && document.querySelector("+json.dumps(reader)+").scrollTop<2")
            command('scrollintoview',todo);command('click',todo)
            wait("document.querySelector('[data-code-file-id=todo]')?.getAttribute('aria-current')==='page' && Math.abs(document.querySelector("+json.dumps(reader)+").scrollTop-"+str(saved)+")<3")
            command('click','[data-testid=project-code-preview-toggle]')
            wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('交付范围与当前状态')")
            source='[data-testid=tool-output][data-format=markdown]'
            wait("!!document.querySelector('[data-format=markdown] .shiki .line')")
            command('focus',source);command('press','ArrowRight')
            wait("document.querySelector("+json.dumps(source)+").scrollLeft>0")
            saved_source=evaluate("""(async()=>{const n=document.querySelector("""+json.dumps(source)+""");let previous=-1,stable=0;for(let i=0;i<180;i++){await new Promise(requestAnimationFrame);const current=n.scrollLeft;stable=Math.abs(current-previous)<.1?stable+1:0;if(stable>=5)return current;previous=current}throw new Error('horizontal scrolling did not settle')})()""")
            assert saved_source>0, 'keyboard scrolling reaches a nonzero source position'
            command('click','[data-testid=project-code-preview-toggle]')
            wait("!!document.querySelector('[data-testid=project-code-markdown-preview]') && Math.abs(document.querySelector("+json.dumps(reader)+").scrollTop-"+str(saved)+")<3")
            command('scroll','up','2000','--selector',reader)
            wait("document.querySelector("+json.dumps(reader)+").scrollTop<2")
            # Resolve the clipboard only after a different file is selected.
            # Its old completion must not change the new file's copy control.
            evaluate("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>new Promise(resolve=>{window.__finishProjectCopy=resolve})}});true")
            command('click','[data-testid=project-code-copy]')
            wait("typeof window.__finishProjectCopy==='function'")
            command('scrollintoview',plan);command('click',plan)
            wait("document.querySelector('[data-code-file-id=plan]')?.getAttribute('aria-current')==='page'")
            evaluate("window.__finishProjectCopy();delete window.__finishProjectCopy;true")
            evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
            assert evaluate("document.querySelector('[data-testid=project-code-copy]')?.getAttribute('aria-label')==='复制文件内容'"), 'completion for the previous file must not mark the new file as copied'
            evaluate("window.__copyRequests=[];Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>new Promise((resolve,reject)=>window.__copyRequests.push({resolve,reject}))}});window.__savedCopyCommand=document.execCommand;document.execCommand=()=>false;true")
            command('focus','[data-testid=project-code-copy]');command('press','Enter');command('press','Enter')
            wait("window.__copyRequests.length===2")
            evaluate("window.__copyRequests[1].resolve();true")
            wait("document.querySelector('[data-testid=project-code-copy]')?.getAttribute('aria-label')==='已复制'")
            evaluate("window.__copyRequests[0].reject(new Error('older copy failed'));true")
            evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
            assert evaluate("document.querySelector('[data-testid=project-code-copy]')?.getAttribute('aria-label')==='已复制' && !document.querySelector('.th-project-copy-status')?.textContent.includes('无法自动复制')"), 'an older failed copy cannot replace the latest successful feedback'
            evaluate("document.execCommand=window.__savedCopyCommand;delete window.__savedCopyCommand;delete window.__copyRequests;true")
            evaluate("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(new Error('simulated clipboard failure'))}});window.__savedCopyCommand=document.execCommand;document.execCommand=()=>false;true")
            command('focus','[data-testid=project-code-copy]');command('press','Enter')
            wait("document.querySelector('.th-project-copy-status')?.textContent.includes('无法自动复制')")
            evaluate("delete navigator.clipboard;document.execCommand=window.__savedCopyCommand;delete window.__savedCopyCommand;true")
            command('scrollintoview',todo);command('click',todo)
            wait("document.querySelector('[data-code-file-id=todo]')?.getAttribute('aria-current')==='page'")
        command('click','[data-testid=project-code-preview-toggle]')
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('交付范围与当前状态')")
        assert evaluate("document.querySelector('[data-testid=project-code-preview-toggle]').getAttribute('aria-label')==='显示预览'"), 'the source toggle exposes the inverse action'
        wait("!!document.querySelector('[data-format=markdown] .shiki .line')")
        assert evaluate("getComputedStyle(document.querySelector('[data-format=markdown] .shiki .line')).whiteSpace==="+json.dumps('pre' if client=='desktop' else 'pre-wrap')), 'Markdown source wrapping matches the selected client'
        if client=='desktop':wait("Math.abs(document.querySelector('[data-testid=tool-output][data-format=markdown]').scrollLeft-"+str(saved_source)+")<2")
        assert evaluate("(()=>{const n=document.querySelectorAll('[data-format=markdown] .shiki .line');return n.length>1&&n[1].getBoundingClientRect().top-n[0].getBoundingClientRect().bottom<=2})()"), 'source lines must not gain an extra blank row between entries'
        if client=='desktop':
            command('set','viewport','1392','654');no_overflow();screenshot('expense-recording/desktop-expense-todo-source-1392.png');command('set','viewport','1416','827')
        command('click','[data-testid=project-code-copy]')
        wait("document.querySelector('[data-testid=project-code-copy]')?.getAttribute('aria-label')==='已复制'")
        no_overflow();screenshot('expense-recording/'+client+'-expense-todo-source.png')
        command('scrollintoview',folder);command('click',folder)
        wait("document.querySelector("+json.dumps(folder)+").getAttribute('aria-expanded')==='false'")
        command('click','[data-testid=development-toolbar] :is(button,uni-button)[aria-label=预览]')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='3'")
        command('click','[data-testid=development-toolbar] [aria-label=代码]')
        wait("document.querySelector('[data-testid=project-code-preview-toggle]')?.getAttribute('aria-label')==='显示预览' && document.querySelector('[data-testid=tool-output]')?.textContent.includes('交付范围与当前状态')")
        assert evaluate("document.querySelector("+json.dumps(folder)+").getAttribute('aria-expanded')==='false' && !document.querySelector('[data-code-file-id=policy]')"), 'directory state survives switching workspace modes'
        if client=='desktop':
            reader='[data-testid=tool-output][data-format=markdown]'
            wait("!!document.querySelector('[data-format=markdown] .shiki .line')")
            wait("Math.abs(document.querySelector("+json.dumps(reader)+").scrollLeft-"+str(saved_source)+")<2")
            saved_reopen=evaluate("document.querySelector("+json.dumps(reader)+").scrollLeft")
        if client=='mobile':
            command('click','[data-testid=expense-options-close]')
            wait("!document.querySelector('.mobile-preview')")
        else:
            command('click','[data-testid=resource-tabs] .th-resource-tab[data-active] .th-resource-tab-close')
            wait("(()=>{const n=document.querySelector('[data-testid=project-code-preview-toggle]'),p=n?.closest('aside');return !n||!!p&&p.getAttribute('aria-hidden')==='true'&&p.hasAttribute('inert')&&p.getBoundingClientRect().width===0})()")
        command('scrollintoview',card);command('click',card)
        wait("document.querySelector('[data-testid=project-code-preview-toggle]')?.getAttribute('aria-label')==='显示预览' && document.querySelector('[data-testid=tool-output]')?.textContent.includes('交付范围与当前状态')")
        if client=='desktop':
            wait("!!document.querySelector('[data-format=markdown] .shiki .line') && Math.abs(document.querySelector('[data-testid=tool-output][data-format=markdown]').scrollLeft-"+str(saved_reopen)+")<3")
        assert evaluate("document.querySelector("+json.dumps(folder)+").getAttribute('aria-expanded')==='false'"), 'directory state survives closing and reopening the project'
        command('click','[data-testid=project-code-preview-toggle]')
        wait("!!document.querySelector('[data-testid=project-code-markdown-preview]')")
        command('scrollintoview',folder);command('click',folder)
        wait("document.querySelector("+json.dumps(folder)+").getAttribute('aria-expanded')==='true' && !!document.querySelector('[data-code-file-id=policy]')")
        command('click','[data-code-file-id=policy]')
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('MONTHLY_BUDGET_CENTS')")
        command('click','[data-testid=development-toolbar] :is(button,uni-button)[aria-label=预览]')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='3'")
        command('click','[data-testid=expense-start]')
        command('click','[data-testid=expense-sample]')
        wait("!!document.querySelector('[data-testid=expense-amount]')")
        assert evaluate("document.querySelector('.th-expense-receipt').textContent.includes('虚构示例')")
        command('fill','[data-testid=expense-amount]','300.00')
        assert evaluate("document.querySelector('.th-expense-receipt').textContent.includes('¥268.00')"), 'the fictional receipt stays independent of form edits'
        command('click','.th-expense-check input')
        command('scrollintoview','[data-testid=expense-submit]')
        wait("(()=>{const n=document.querySelector('[data-testid=expense-submit]'),r=n.getBoundingClientRect();return r.width>0&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
        command('click','[data-testid=expense-submit]')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseStatus==='pending-first'")
        command('scrollintoview','[data-testid=expense-approve]')
        command('click','[data-testid=expense-approve]')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseStatus==='pending-second'")
        command('reload')
        wait('!!document.querySelector('+json.dumps(card)+')')
        command('scrollintoview',card);command('click',card)
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseStatus==='pending-second'")
        command('scrollintoview','[data-testid=expense-approve]')
        command('click','[data-testid=expense-approve]')
        wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseStatus==='approved'")
        assert evaluate("document.querySelector('[data-testid=expense-preview]').textContent.includes('两级审批已完成')")
        no_overflow();screenshot('expense-recording/'+client+'-expense-approved.png')
        check(client+' expense preview preserves fictional receipt, edited fields and two approval stages across reload')


def verify_expense_components(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    verify_immediate_choice(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients)
    verify_recorded_child(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients)


def verify_recovered_tool_history(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    click=role_clicker(command)
    for client in clients:
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['390','844']))
        reset_desktop(desktop,click,wait);install_long_fixture(command,evaluate,wait)
        evaluate("""(()=>{const data=JSON.parse(localStorage.getItem('team-harness.demo.v1'));
        const task=data.tasks.find(item=>item.id==='task-demo');
        task.status='succeeded';task.answer.text='本地演示：处理失败后继续执行。';task.answer.deliveryKind='result';
        delete task.pausedAt;
        task.contentStream={schema:1,items:[
        {id:'recover-failed',type:'tool',tool:'terminal',title:'第一次操作失败',status:'failed',output:{kind:'terminal',command:'false',output:'exit 1'}},
        {id:'recover-success',type:'tool',tool:'terminal',title:'调整后完成',status:'succeeded',output:{kind:'terminal',command:'true',output:'exit 0'}},{id:'recover-answer',type:'answer'},{id:'recover-artifact',type:'artifact',artifactId:task.artifactId}]};
        localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()""")
        if client=='desktop':desktop('task?id=task-demo');command('reload')
        else:mobile('task','?id=task-demo')
        turn='[data-turn-id=task-demo]'
        wait('document.querySelector('+json.dumps(turn+' [data-testid=ai-answer]')+')?.getAttribute("data-display-settled")==="true"')
        assert evaluate('!document.querySelector('+json.dumps(turn+' [data-testid=turn-time-divider]')+')'), 'an unknown seed timestamp is not displayed as a 1970 date'
        progress=turn+' [data-testid=progress-toggle]'
        if evaluate('document.querySelector('+json.dumps(progress)+').getAttribute("aria-expanded")!=="true"'):
            command('scrollintoview',progress);command('click',progress)
        group=turn+' [data-step-group-id="content-work:recover-failed"]'
        batch=group+' [data-testid=step-group-toggle]'
        wait('!!document.querySelector('+json.dumps(batch)+')')
        assert evaluate('document.querySelector('+json.dumps(batch)+').getAttribute("aria-expanded")==="false"'), 'settled tool history starts collapsed'
        assert evaluate('!document.querySelector('+json.dumps(group+' [data-step-item-id=recover-failed]')+')'), 'the old failed action is not presented as the current action'
        command('scrollintoview',batch);command('click',batch)
        wait('document.querySelector('+json.dumps(group+' [data-step-item-id=recover-failed]')+')?.dataset.toolStatus==="failed"')
        assert evaluate('document.querySelector('+json.dumps(group+' [data-step-item-id=recover-success]')+')?.dataset.toolStatus==="succeeded"'), 'expanding history preserves both outcomes'
        no_overflow();screenshot('manus-authority-20261030/'+client+'-recovered-tool-history.png')
        check(client+' a recovered failure stays in collapsed history and is inspectable after a successful delivery')


def verify_workspace_interactions(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check, clients=('desktop','mobile')):
    from verify_approval import verify_approval
    verify_approval(command,evaluate,wait,desktop,mobile,no_overflow,check,clients)
    verify_recovered_tool_history(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients)
    verify_question_between_work(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients)
    verify_resource_readers(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check,clients)
    click = role_clicker(command)
    for client in clients:
        command('set', 'viewport', '1440' if client == 'desktop' else '390', '900' if client == 'desktop' else '844')
        reset_desktop(desktop, click, wait)
        if client == 'mobile':
            mobile()
        with TemporaryDirectory(prefix='th-manus-material-') as temporary:
            material=Path(temporary)/'任务材料.md'
            material.write_text(('# 输入材料\n\n## 阅读边界\n\n请保留本轮结论与关键验证。\n\n'*80)[:3900])
            command('upload', 'input[type=file]', str(material))
        command('fill', '[data-primary-editor=true]', '生成需求文档，请先确认，多选呈现方式')
        command('press', 'Enter')
        wait("!!document.querySelector('[data-testid=question-card]')")
        task_id = evaluate(f'{STORE}.tasks[0].id')
        original_time = evaluate(f'{STORE}.tasks[0].started')
        turn = '[data-turn-id="' + task_id + '"]'
        card = turn + ' [data-testid=question-card]'
        assert evaluate('document.querySelector(' + json.dumps(turn) + ').dataset.state===\'paused\'')
        assert evaluate(f'{STORE}.tasks[0].artifactId===undefined')
        command('reload')
        wait('!!document.querySelector(' + json.dumps(card) + ')')
        command('click', card + ' .th-question-option:nth-child(1)')
        command('click', card + ' .th-question-option:nth-child(2)')
        assert evaluate('document.querySelectorAll(' + json.dumps(card + ' [aria-pressed=true]') + ').length===2')
        command('click', card + ' .th-question-supplement > summary')
        command('fill', card + ' textarea', '请保留验证结论')
        assert evaluate('!!document.querySelector(' + json.dumps(card + ' textarea[aria-label]') + ')')
        if client == 'mobile':
            assert evaluate('getComputedStyle(document.querySelector(' + json.dumps(card + ' textarea') + ')).fontSize===\'16px\'')
        command('reload')
        wait('document.querySelectorAll(' + json.dumps(card + ' [aria-pressed=true]') + ').length===2')
        assert evaluate('document.querySelector(' + json.dumps(card + ' textarea') + ').value') == '请保留验证结论'
        assert evaluate("document.querySelector('[data-primary-editor=true]').textContent") == '请保留验证结论'
        no_overflow()
        screenshot('manus-workspace-20261025/' + client + '-question.png')
        # A controlled connection failure exercises the real submit/error path.
        evaluate("(()=>{const data=" + STORE + ";data.machines.find(machine=>machine.id===data.tasks[0].machineId).connected=false;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('click', card + ' .th-workspace-primary')
        wait("document.body.textContent.includes('执行连接已断开，请先重新连接。')")
        assert evaluate(f"{STORE}.tasks[0].contentStream.items.find(item=>item.type==='question').question.response===undefined")
        assert evaluate('!!document.querySelector(' + json.dumps(card) + ')')
        assert evaluate("!document.body.textContent.includes('这个问题已结束，请回到当前对话继续。')")
        evaluate("(()=>{const data=" + STORE + ";data.machines.find(machine=>machine.id===data.tasks[0].machineId).connected=true;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('click', '[data-testid=composer-send]')
        wait('!!document.querySelector(' + json.dumps(turn + ' [data-testid=question-answered]') + ')')
        wait('document.activeElement===document.querySelector(' + json.dumps(turn + ' [data-testid=question-answered]') + ')')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        wait('document.querySelector(' + json.dumps(turn + ' [data-testid=ai-answer]') + ')?.getAttribute(\'data-display-settled\')===\'true\'')
        assert evaluate('(()=>{const turn=document.querySelector('+json.dumps(turn)+'),question=turn.querySelector("[data-testid=question-answered]"),activity=turn.querySelector("[data-testid=turn-activity]");return !!question&&!!activity&&!!(question.compareDocumentPosition(activity)&Node.DOCUMENT_POSITION_FOLLOWING)})()'), 'a question answered before work remains before the resulting process'
        assert evaluate(f'{STORE}.tasks[0].started') == original_time
        assert evaluate(f"{STORE}.tasks[0].contentStream.items.find(item=>item.type==='question').question.response.selected.length===2")
        assert evaluate(f'{STORE}.artifacts.filter(item=>item.taskId==={json.dumps(task_id)}).length===1')
        assert evaluate(f'({STORE}.queuedTurns??[]).length===0')
        check(client + ' persisted multiple-choice question resumes once and preserves original message order')
        command('fill', '[data-primary-editor=true]', '保留的续聊草稿')
        command('scrollintoview', turn + ' [data-testid=progress-toggle]')
        command('focus', turn + ' [data-testid=progress-toggle]')
        command('press', 'Enter')
        command('click', turn + ' [data-step-group-id]:first-child [data-testid=step-group-toggle]')
        tool = turn + ' [data-step-group-id]:first-child [data-step-item-id][data-tool-status]'
        wait("document.getAnimations().every(animation=>animation.effect?.getTiming().iterations===Infinity||animation.playState!=='running')")
        command('click', tool)
        wait("!!document.querySelector('[data-testid=tool-detail]')")
        assert evaluate("document.querySelectorAll('[data-testid=tool-detail] [data-context-file-open]').length===1")
        assert evaluate("document.querySelectorAll('[data-testid=tool-detail] [data-resource-artifact]').length===0")
        screenshot('manus-workspace-20261025/' + client + '-tool.png')
        command('click', '[data-testid=tool-detail] [data-context-file-open]')
        wait("!!document.querySelector('[data-testid=attachment-reader-body]')")
        assert evaluate("!!document.querySelector('[data-testid=workspace-attachment]')"), 'tool files use the workspace reader'
        assert evaluate("document.querySelector('[data-testid=attachment-reader-body]').textContent.length>0")
        assert evaluate("(()=>{let node=document.querySelector('[data-testid=attachment-reader-body]');while(node){const style=getComputedStyle(node);if(node.scrollHeight>node.clientHeight&&['auto','scroll'].includes(style.overflowY)){node.scrollTop=node.scrollHeight;return node.scrollTop>0}node=node.parentElement}return false})()"), 'the actual workspace reader scrolls through the long file'
        assert evaluate("(()=>{const close=document.querySelector('aside[data-open=true] header [aria-label=关闭],.mobile-preview .preview-head [aria-label=关闭]').getBoundingClientRect();return close.top>=0&&close.bottom<=innerHeight})()")
        screenshot('manus-refinement-20261025/'+client+'-material-scrolled.png')
        command('click','[data-testid=resource-tabs] [data-active] .th-resource-tab-close')
        wait("!document.querySelector('[data-testid=attachment-reader-body]')")
        wait("!!document.querySelector('[data-testid=tool-detail]')")
        wait("document.activeElement?.matches('[data-testid=resource-tabs] [role=tab][aria-selected=true]')")
        artifact_id = evaluate(f'{STORE}.tasks[0].artifactId')
        click('关联内容')
        if client == 'desktop':
            command('click', '[data-related-option="context:files"]')
        else:
            click('文件')
        wait("!!document.querySelector('[data-testid=conversation-file-library] [data-resource-artifact]')")
        command('click', '[data-testid=conversation-file-library] [data-resource-artifact]')
        wait("!document.querySelector('[data-testid=tool-detail]')")
        wait("!!document.querySelector('aside[data-open=true],.mobile-preview')")
        if client == 'desktop':
            command('click', 'aside[data-open=true] header [aria-label=关闭]')
        else:
            command('click', '.mobile-preview .preview-head [aria-label=关闭]')
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        # Re-enter the shared session library through the related-content menu.
        click('关联内容')
        if client == 'desktop':
            command('click', '[data-related-option="context:files"]')
        else:
            click('文件')
        wait("!!document.querySelector('[data-testid=conversation-file-library]')")
        library = '[data-testid=conversation-file-library]'
        assert evaluate('!!document.querySelector(' + json.dumps(library + ' input[aria-label="搜索本次对话的文件"]') + ')')
        command('fill', library + ' input', '不存在的名字')
        if client == 'mobile':
            assert evaluate('getComputedStyle(document.querySelector(' + json.dumps(library + ' input') + ')).outlineStyle===\'none\'')
            assert evaluate('getComputedStyle(document.querySelector(' + json.dumps(library + ' input') + ')).fontSize===\'16px\'')
        wait('document.querySelectorAll(' + json.dumps(library + ' [data-resource-artifact]') + ').length===0')
        assert evaluate('document.querySelector(' + json.dumps(library) + ').textContent.includes(\'没有匹配\')')
        command('focus', library + ' input')
        command('press', 'Control+A')
        command('press', 'Backspace')
        wait('document.querySelectorAll(' + json.dumps(library + ' [data-resource-artifact]') + ').length===1')
        if client == 'mobile':
            # Rotate and split-screen while retaining the file surface and draft.
            for width, height in [(834,1194),(1180,820),(1024,768),(320,568),(390,844)]:
                command('set', 'viewport', str(width), str(height))
                wait("document.querySelector('.mobile-preview').getAttribute('data-docked')===" + ("'true'" if width >= 1024 else "'false'"))
                if width >= 1024:
                    initial_width = evaluate("document.querySelector('.mobile-preview').getBoundingClientRect().width")
                    command('focus','.tablet-divider')
                    command('press','ArrowLeft')
                    wait("document.querySelector('.mobile-preview').getBoundingClientRect().width>"+str(initial_width))
                    click('展开阅读')
                    wait("document.querySelector('.mobile-preview').getBoundingClientRect().width>window.innerWidth-5")
                    click('恢复分栏')
                    wait("!!document.querySelector('.tablet-divider')")
                no_overflow()
                assert evaluate("document.querySelector('.mobile-preview').getAttribute('role')===" + ("'region'" if width >= 1024 else "'dialog'"))
                assert evaluate("!!document.querySelector('[data-primary-editor=true]').closest('[inert]')") == (width < 1024)
                assert evaluate("Array.from(document.querySelectorAll('.mobile-preview .th-resource-action')).every(node=>node.getBoundingClientRect().width>=44&&node.getBoundingClientRect().height>=44)")
                assert evaluate('!!document.querySelector(' + json.dumps(library) + ')')
                command('focus', library + ' input')
                assert evaluate("getComputedStyle(document.querySelector('.mobile-preview')).outlineStyle==='none'")
                assert evaluate('getComputedStyle(document.querySelector(' + json.dumps(library + ' .th-resource-search') + ')).outlineOffset===\'-2px\'')
                screenshot('manus-workspace-20261025/mobile-files-' + str(width) + '.png')
        command('click', library + ' [aria-label^="引用到对话"]')
        wait("!document.querySelector('[data-testid=conversation-file-library]')")
        wait("document.activeElement===document.querySelector('[data-primary-editor=true]')")
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留的续聊草稿'")
        open_composer_context(command,evaluate)
        assert evaluate("!!document.querySelector('[data-testid=composer-context-details]')")
        assert evaluate("document.querySelector('[data-testid=composer-context-details]').textContent.includes('v1')")
        command('press', 'Escape')
        command('fill', '[data-primary-editor=true]', '请根据引用完善这份文档')
        command('press', 'Enter')
        wait(f'{STORE}.tasks[0].id!=={json.dumps(task_id)}')
        assert evaluate(f'{STORE}.tasks[0].references.some(ref=>ref.artifactId==={json.dumps(artifact_id)}&&ref.version===1)')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        check(client + ' tool detail → uploaded reader → result preview → searchable library → fixed reference → continued conversation')
        assert evaluate(f'{STORE}.artifacts.some(item=>item.previousArtifactId==={json.dumps(artifact_id)}&&item.version===2)')
        click('关联内容')
        if client == 'desktop':
            command('click', '[data-related-option="context:files"]')
        else:
            click('文件')
        wait('!!document.querySelector(' + json.dumps(library + ' .th-resource-versions') + ')')
        assert evaluate('document.querySelectorAll(' + json.dumps(library + ' [data-resource-family]') + ').length===1')
        command('fill', library + ' input[type=search]', '需求')
        command('click', library + ' .th-resource-versions > summary')
        screenshot('manus-workspace-20261025/' + client + '-file-versions.png')
        command('click', library + ' [data-resource-artifact="' + artifact_id + '"]')
        wait("!!document.querySelector('aside[data-open=true],.mobile-preview')")
        assert evaluate("document.querySelector('aside[data-open=true] header,.mobile-preview .preview-head').textContent.includes('v1')")
        command('click', 'aside[data-open=true] header [aria-label=关闭]' if client == 'desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        click('关联内容')
        if client == 'desktop':
            command('click', '[data-related-option="context:files"]')
        else:
            click('文件')
        wait('!!document.querySelector(' + json.dumps(library + ' .th-resource-versions[open]') + ')')
        assert evaluate('document.querySelector(' + json.dumps(library + ' input[type=search]') + ').value') == '需求'
        command('click', 'aside[data-open=true] header [aria-label=关闭]' if client == 'desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        check(client + ' file library groups revisions and opens the selected historical version')
        revised_id = evaluate(f'{STORE}.tasks[0].id')
        revised_turn = '[data-turn-id="' + revised_id + '"]'
        command('scrollintoview', revised_turn + ' [data-testid=progress-toggle]')
        command('focus', revised_turn + ' [data-testid=progress-toggle]')
        command('press', 'Enter')
        command('click', revised_turn + ' [data-step-group-id]:first-child [data-testid=step-group-toggle]')
        wait("document.getAnimations().every(animation=>animation.effect?.getTiming().iterations===Infinity||animation.playState!=='running')")
        command('click', revised_turn + ' [data-step-group-id]:first-child [data-step-item-id][data-tool-status]')
        wait('document.querySelector(\'[data-testid=tool-detail]\')?.getAttribute(\'data-tool-id\')?.startsWith(' + json.dumps(revised_id + ':') + ')')
        command('click', 'aside[data-open=true] header [aria-label=关闭]' if client == 'desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        # Sidebar actions target another conversation without navigating away.
        command('fill', '[data-primary-editor=true]', '侧栏操作保留草稿')
        if client == 'mobile':
            click('主导航')
            wait("document.querySelector('.mask.is-modal')?.getAnimations({subtree:true}).every(animation=>animation.playState==='finished')")
        row = '[data-recent-conversation-id="example-manus-long-expense"]'
        if client == 'desktop' and not evaluate('document.querySelector(' + json.dumps(row) + ')?.getClientRects().length>0'):
            click('展开或收起导航')
        wait('!!document.querySelector(' + json.dumps(row) + ')')
        if client == 'desktop':
            command('hover',row)
        actions = row + ' + div button' if client == 'desktop' else '.drawer-history-row:has(' + row + ') .drawer-history-actions [role=button]'
        command('click', actions)
        if client == 'desktop':
            command('find','role','menuitem','click','--name','重命名任务','--exact')
        else:
            click('重命名任务')
        command('fill', '[aria-label=任务标题]' if client == 'mobile' else '[role=dialog] input', '侧栏独立重命名')
        click('保存')
        wait(f'{STORE}.conversations.some(item=>item.title===\'侧栏独立重命名\')')
        assert evaluate(f'{STORE}.tasks[0].id!==\'task-demo\'')
        if client == 'mobile':
            command('press', 'Escape')
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='侧栏操作保留草稿'")
        no_overflow()
        screenshot('manus-workspace-20261025/' + client + '-sidebar.png')
        check(client + ' sidebar menu renames its own target and preserves the current conversation draft')

        # Theme and reduced motion retain the same answer/stop controls.
        evaluate("(()=>{const data=" + STORE + ";data.theme='dark';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('set','media','dark','reduced-motion')
        command('reload')
        wait("!!document.querySelector('[data-primary-editor=true]')")
        command('fill','[data-primary-editor=true]','生成需求文档，先确认，自由回答')
        command('press','Enter')
        wait("!!document.querySelector('[data-testid=question-card]')")
        assert evaluate("document.querySelectorAll('[data-testid=question-card] .th-question-option').length===0")
        assert evaluate("document.querySelector('[data-testid=question-card] .th-workspace-primary').matches(':disabled,[disabled=true],[disabled=\"\"],[aria-disabled=true]')")
        command('click','[data-testid=question-card] .th-question-supplement > summary')
        command('fill','[data-testid=question-card] textarea','深色模式下的自由回答')
        wait("!document.querySelector('[data-testid=question-card] .th-workspace-primary').matches(':disabled,[disabled=true],[disabled=\"\"],[aria-disabled=true]')")
        assert evaluate("getComputedStyle(document.querySelector('.th-workspace-primary')).backgroundColor!==getComputedStyle(document.querySelector('.th-workspace-primary')).color")
        no_overflow()
        screenshot('manus-workspace-20261025/' + client + '-question-dark.png')
        command('click','[data-testid=question-card] .th-workspace-primary')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        command('fill','[data-primary-editor=true]','生成需求文档，请先确认')
        command('press','Enter')
        wait("!!document.querySelector('[data-testid=question-card]')")
        assert evaluate("document.querySelector('[data-testid=question-card] .th-question-hint').textContent.includes('选择一项')")
        if client == 'mobile':
            command('set','viewport','320','568')
            command('reload')
            wait("document.querySelector('.th-question-heading')?.getBoundingClientRect().top>=50")
            assert evaluate("document.querySelector('.th-question-heading').getBoundingClientRect().bottom<document.querySelector('[data-testid=task-composer-editor]').getBoundingClientRect().top")
            screenshot('manus-refinement-20261025/mobile-question-short.png')
            command('set','viewport','390','844')
        click('停止')
        wait("!document.querySelector('[data-testid=question-card]')")
        assert evaluate(f"{STORE}.tasks[0].status==='cancelled' && !{STORE}.tasks[0].artifactId")
        no_overflow()
        check(client + ' free-text answer and single-choice stop remain usable in dark theme with reduced motion')
        command('set','media','light')

        # The complete-project fixture contains distinct deliverables and fixed versions.
        install_long_fixture(command,evaluate,wait)
        if client == 'desktop':
            desktop('task/example-project-32')
        else:
            mobile('task','?id=example-project-32')
        click('关联内容')
        if client == 'desktop':
            command('focus', '[role=menuitem]:has([data-related-option="context:files"])')
            command('press','Enter')
        else:
            click('文件')
        wait("!!document.querySelector('[data-file-batch-open]')")
        command('click','[data-file-batch-open]')
        wait("!!document.querySelector('[data-download-archive]')")
        assert evaluate("document.querySelector('[aria-label=全选文件]').type==='checkbox'")
        command('click','[aria-label=全选文件]')
        wait("!document.querySelector('[data-download-archive]').matches(':disabled,[disabled=true],[aria-disabled=true]')")
        with TemporaryDirectory(prefix='th-manus-delivery-') as temporary:
            destination=Path(temporary)/(client+'-delivery.zip')
            command('scrollintoview','[data-download-archive]')
            command('download','[data-download-archive]',str(destination))
            expected=evaluate("document.querySelectorAll('[data-batch-entry]').length")
            with zipfile.ZipFile(destination) as archive:
                assert len(archive.namelist())==expected
                assert archive.testzip() is None
                assert all(archive.read(name).decode('utf8').startswith('# ') for name in archive.namelist())
        screenshot('manus-refinement-20261025/'+client+'-delivery.png')
        no_overflow()
        check(client+' batch selection uses real checkboxes and downloads a valid UTF-8 ZIP with every selected generated artifact')
