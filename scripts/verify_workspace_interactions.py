"""Manus-style question → tool → files → fixed reference, using real UI entries."""
import json
import zipfile
from tempfile import TemporaryDirectory
from pathlib import Path
from verify_helpers import STORE, reset_desktop, role_clicker, open_composer_context


def verify_resource_readers(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check):
    """Recorded fixture data, then real steps, tabs and history controls on both clients."""
    click = role_clicker(command)
    for client in ('desktop', 'mobile'):
        command('set', 'viewport', '1440' if client == 'desktop' else '390', '900' if client == 'desktop' else '844')
        reset_desktop(desktop, click, wait)
        evaluate("""(()=>{const d=JSON.parse(localStorage.getItem('team-harness.demo.v1')),t=d.tasks.find(t=>t.id==='task-demo');
        const oldTrace={schema:1,groups:[{id:'old-records',title:'历史构建',items:[{id:'record-terminal',type:'tool',tool:'terminal',title:'历史构建',status:'failed',output:{kind:'terminal',command:'npm run build',output:'旧记录不会被新尝试覆盖'}}]}]};
        t.attempt=2;t.status='succeeded';t.step=4;t.failFirst=false;delete t.pausedAt;delete t.question;
        t.attemptHistory=[{attempt:1,status:'failed',started:t.started,step:2,answer:'保留的第一次尝试',workTrace:oldTrace}];
        const artifact={id:'workspace-artifact',taskId:t.id,title:'资源工作区说明',version:1,approved:false,kind:'document',content:'# 资源工作区说明\\n\\n'+('这是保留阅读位置的长文档。\\n\\n'.repeat(100)),created:t.started};d.artifacts.push(artifact);t.artifactId=artifact.id;
        t.workTrace={schema:1,groups:[{id:'workspace-records',title:'核对与生成',items:[
        {id:'record-search',type:'tool',tool:'browser',title:'检索工作区交互参考',status:'succeeded',output:{kind:'browser',title:'工作区交互参考',query:'资源页签与阅读位置',summary:'以下为本地验收保存的示例结果。',results:[{title:'资源身份与固定版本',url:'https://example.org/resources',summary:'同一资源复用页签，不同版本独立保存。'},{title:'历史记录与阅读位置',url:'https://example.org/history',summary:'回看历史时保留当前执行状态。'}]}},
        {id:'record-file',type:'tool',tool:'file',title:'更新工作区说明',status:'succeeded',output:{kind:'file',operation:'write',before:'# 修改前\\n\\n原始说明。',content:'# 修改后\\n\\n已补充资源切换和历史定位。'},resources:{artifactIds:[artifact.id]}},
        {id:'record-terminal',type:'tool',tool:'terminal',title:'检查生成结果',status:'succeeded',output:{kind:'terminal',command:'npm run build',output:'当前尝试的构建通过'}}]}]};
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
        group='[data-turn-id=task-demo] [data-step-group-id=workspace-records]'
        wait('!!document.querySelector('+json.dumps(group)+')')
        if evaluate('document.querySelector('+json.dumps(group+' [data-testid=step-group-toggle]')+')?.getAttribute("aria-expanded")!=="true"'):
            command('click',group+' [data-testid=step-group-toggle]')
        command('scrollintoview',group+' [data-step-item-id=record-search]')
        command('click',group+' [data-step-item-id=record-search]')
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
        command('click','[data-testid=tool-detail] [role=button][aria-pressed=false]' if client=='mobile' else '[data-testid=tool-detail] button[aria-pressed=false]')
        wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('原始说明')")
        screenshot('resource-workspace/'+client+'-file-before.png')
        command('click','[data-testid=tool-detail] [role=button][aria-pressed=false]' if client=='mobile' else '[data-testid=tool-detail] button[aria-pressed=false]')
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
        wait('!!document.querySelector('+json.dumps(group)+')')
        if evaluate('document.querySelector('+json.dumps(group+' [data-testid=step-group-toggle]')+')?.getAttribute("aria-expanded")!=="true"'):
            command('click',group+' [data-testid=step-group-toggle]')
        command('scrollintoview',group+' [data-step-item-id=record-search]')
        command('click',group+' [data-step-item-id=record-search]')
        wait("document.querySelectorAll('[data-testid=tool-detail] .th-search-results article').length===2")
        no_overflow()
        screenshot('resource-workspace/'+client+'-dark-search.png')
        if client=='mobile':
            command('set','viewport','1180','820')
            wait("document.querySelector('.mobile-preview')?.getAttribute('data-docked')==='true'")
            no_overflow()
            screenshot('resource-workspace/mobile-tablet-dark.png')
        check(client+' resource readers: saved search results, exact old attempt, before/after content, fixed document tabs, scroll restoration, deduplication, keyboard switch, close focus and latest record without execution changes; dark theme and mobile tablet')


def verify_workspace_interactions(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check):
    verify_resource_readers(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check)
    click = role_clicker(command)
    for client in ('desktop', 'mobile'):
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
        assert evaluate(f'{STORE}.tasks[0].question.response===undefined')
        assert evaluate('!!document.querySelector(' + json.dumps(card) + ')')
        assert evaluate("!document.body.textContent.includes('这个问题已结束，请回到当前对话继续。')")
        evaluate("(()=>{const data=" + STORE + ";data.machines.find(machine=>machine.id===data.tasks[0].machineId).connected=true;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('click', '[data-testid=composer-send]')
        wait('!!document.querySelector(' + json.dumps(turn + ' [data-testid=question-answered]') + ')')
        wait('document.activeElement===document.querySelector(' + json.dumps(turn + ' [data-testid=question-answered]') + ')')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        wait('document.querySelector(' + json.dumps(turn + ' [data-testid=ai-answer]') + ')?.getAttribute(\'data-display-settled\')===\'true\'')
        assert evaluate(f'{STORE}.tasks[0].started') == original_time
        assert evaluate(f'{STORE}.tasks[0].question.response.selected.length===2')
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
        assert evaluate("document.querySelector('[data-testid=attachment-reader-body]').textContent.length>0")
        assert evaluate("(()=>{const body=document.querySelector('[data-testid=attachment-reader-body]');body.scrollTop=body.scrollHeight;return body.scrollTop>0})()")
        assert evaluate("(()=>{const close=document.querySelector('[role=dialog] header [aria-label=关闭]').getBoundingClientRect();return close.top>=0&&close.bottom<=innerHeight})()")
        screenshot('manus-refinement-20261025/'+client+'-material-scrolled.png')
        if client == 'desktop':
            evaluate("""(()=>{const reader=document.querySelector('[data-testid=attachment-reader-body]');window.__attachmentExit=[];const sample=()=>{if(!reader.isConnected)return;if(reader.closest('[inert]'))window.__attachmentExit.push({length:reader.textContent.length,dialog:!!reader.closest('[role=dialog]')});requestAnimationFrame(sample)};requestAnimationFrame(sample)})()""")
        command('press', 'Escape')
        wait("!document.querySelector('[data-testid=attachment-reader-body]')")
        if client == 'desktop':
            frames=evaluate('window.__attachmentExit')
            assert frames and all(frame['length']>0 and not frame['dialog'] for frame in frames), 'file-library preview retains its content during an inert exit without modal keyboard ownership: '+str(frames)
            assert evaluate("document.activeElement?.matches('[data-testid=tool-detail] [data-context-file-open]')"), 'file preview returns focus to its library row'
        wait("!!document.querySelector('[data-testid=tool-detail]')")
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
        row = '[data-recent-conversation-id="example-project"]'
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
        wait("!!document.querySelector('[data-download-archive]')")
        assert evaluate("document.querySelector('[aria-label=全选成果]').type==='checkbox'")
        command('click','[aria-label=全选成果]')
        wait("!document.querySelector('[data-download-archive]').matches(':disabled,[disabled=true],[aria-disabled=true]')")
        destination=Path(__file__).resolve().parents[1]/'reports/manus-refinement-20261025'/(client+'-delivery.zip')
        destination.parent.mkdir(parents=True,exist_ok=True)
        command('download','[data-download-archive]',str(destination))
        expected=evaluate("document.querySelectorAll('[data-resource-family]').length")
        with zipfile.ZipFile(destination) as archive:
            assert len(archive.namelist())==expected
            assert archive.testzip() is None
            assert all(archive.read(name).decode('utf8').startswith('# ') for name in archive.namelist())
        screenshot('manus-refinement-20261025/'+client+'-delivery.png')
        no_overflow()
        check(client+' batch selection uses real checkboxes and downloads a valid UTF-8 ZIP with every selected generated artifact')
