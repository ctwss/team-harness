"""Read, quote, branch and recover through the two compiled conversation clients."""
import json
from verify_helpers import STORE, role_clicker, message_tool, open_composer_context, install_long_fixture


def verify_conversation_tools(command, evaluate, wait, desktop, mobile, screenshot, no_overflow, check):
    install_long_fixture(command,evaluate,wait)
    click = role_clicker(command)
    for client, width in [('desktop', 1440), ('mobile', 390)]:
        command('set', 'viewport', str(width), '900' if client == 'desktop' else '844')
        if client == 'desktop':
            desktop('task/example-project-32')
        else:
            mobile('task', '?id=example-project-32')
        wait("!!document.querySelector('[data-conversation-tools] button') && !!document.querySelector('[data-turn-id=example-project-32]')")
        assert evaluate("(()=>{const tools=document.querySelector('[data-conversation-tools]').getBoundingClientRect(),outline=document.querySelector('[data-testid=project-outline]').getBoundingClientRect();return outline.top>=tools.bottom-1})()"), 'the sticky find bar and conversation outline do not overlap'
        command('fill', '[data-primary-editor=true]', '尚未发送的补充要求')
        count = evaluate(f'{STORE}.tasks.length')
        click('查找对话')
        command('fill', '[data-testid=conversation-find-input]', '我想做一个亲子猜猜应用')
        wait("!!document.querySelector('[data-turn-id=example-project] [data-search-match]')")
        assert evaluate("document.querySelector('.th-find-count').textContent==='1 / 1'")
        assert evaluate("CSS.highlights.has('team-chat-find')"), 'the exact visible message range is highlighted'
        click('关闭查找')
        wait("!!document.querySelector('[data-turn-id=example-project-32]') && !document.querySelector('[data-search-match]')")
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='尚未发送的补充要求'")
        click('查找对话')
        command('fill', '[data-testid=conversation-find-input]', '亲子')
        wait("Number(document.querySelector('.th-find-count').textContent.split('/')[1])>1")
        click('下一处')
        wait("document.querySelector('.th-find-count').textContent.startsWith('2 /')")
        click('上一处')
        wait("document.querySelector('.th-find-count').textContent.startsWith('1 /')")
        command('fill', '[data-testid=conversation-find-input]', '不存在的精确短语xyz')
        wait("document.querySelector('.th-find-count').textContent==='没有匹配的消息'")
        assert evaluate("document.querySelector('[aria-label=下一处]').disabled")
        screenshot('conversation-tools/' + client + '-find.png')
        click('关闭查找')
        evaluate("(()=>{const data=" + STORE + ";data.theme='dark';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait("!!document.querySelector('[data-turn-id=example-project-32] [data-message-role=assistant]')")
        evaluate("document.querySelector('[data-turn-id=example-project-32] [data-message-role=assistant]').scrollIntoView({block:'center',behavior:'instant'})")
        command('wait', '150')
        # A real DOM selection crosses the same public message surface the user reads.
        selected = evaluate(r"""(()=>{const body=document.querySelector('[data-turn-id=example-project-32] [data-message-role=assistant]');const walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT);let node;while(node=walker.nextNode()){if(node.data.trim().length>12&&!node.parentElement.closest('button,[aria-hidden=true]')){const start=node.data.search(/\S/u),end=Math.min(node.data.length,start+24),range=document.createRange();range.setStart(node,start);range.setEnd(node,end);const selection=getSelection();selection.removeAllRanges();selection.addRange(range);document.dispatchEvent(new Event('selectionchange'));return selection.toString().trim()}}})()""")
        assert selected, 'visible conversation text supports selection'
        wait("!!document.querySelector('[data-testid=message-quote]:not([hidden])')")
        assert evaluate("getComputedStyle(document.querySelector('[data-testid=message-quote]')).backgroundColor!=='rgba(0, 0, 0, 0)'"), 'quote action inherits the active theme'
        assert evaluate("document.querySelector('[data-testid=message-quote]').getBoundingClientRect().height>=44"), 'quote action has a 44px target'
        screenshot('conversation-tools/' + client + '-quote-selection.png')
        click('引用这段继续问')
        open_composer_context(command, evaluate)
        wait("document.querySelector(':is([data-testid=task-composer],.task-composer) [data-testid=context-references]')?.textContent.includes('消息引用')")
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='尚未发送的补充要求'")
        assert evaluate(f'{STORE}.tasks.length') == count, 'quoting does not send or rewrite a turn'
        command('click', ':is([data-testid=task-composer],.task-composer) [data-testid=context-references] [aria-expanded]')
        wait("document.querySelector(':is([data-testid=task-composer],.task-composer) [data-testid=reference-summary]')?.textContent.includes(" + json.dumps(selected) + ")")
        command('click',':is([data-testid=task-composer],.task-composer) [data-testid=context-references] [title]')
        wait("!!document.querySelector('[data-turn-id=example-project-32] [data-search-match]')")
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='尚未发送的补充要求'")
        screenshot('conversation-tools/' + client + '-quote.png')
        no_overflow()
        # Submit and inspect persisted fixed identities, then retry a controlled failure.
        command('click', '[data-testid=composer-send]')
        wait(f'{STORE}.tasks.length>{count}')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        assert evaluate(f"{STORE}.tasks[0].references.some(ref=>ref.kind==='message'&&ref.taskId==='example-project-32'&&ref.version===1&&ref.range.end>ref.range.start)")
        latest = evaluate(f'{STORE}.tasks[0].id')
        evaluate("(()=>{const data=" + STORE + ";const task=data.tasks.find(task=>task.id===" + json.dumps(latest) + ");task.status='failed';task.failFirst=true;task.answer.text='保留失败时的部分回答';task.answer.deliveryKind='progress';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait("!!document.querySelector('[data-testid=turn-retry]')")
        click('重新执行本轮')
        wait(f"{STORE}.tasks[0].attempt===2 && {STORE}.tasks[0].attemptHistory.length===1")
        wait("!!document.querySelector('[data-testid=attempt-history]')")
        assert evaluate(f"{STORE}.tasks[0].attemptHistory[0].answer.text==='保留失败时的部分回答'")
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        click('查找对话')
        command('fill', '[data-testid=conversation-find-input]', '保留失败时的部分回答')
        wait("!!document.querySelector('[data-attempt-history=\"1\"][open] [data-message-role=assistant][data-search-match]')")
        assert evaluate("document.querySelector('.th-find-count').textContent==='1 / 1'")
        assert evaluate("CSS.highlights.has('team-chat-find')"), 'an archived attempt can be found and read after rerunning'
        screenshot('conversation-tools/' + client + '-attempt-history.png')
        click('关闭查找')
        # The new task carries the complete branch separately from an empty instruction.
        if client == 'desktop':
            desktop('task/example-project-32')
        else:
            evaluate("location.hash='/pages/index/index'")
            wait("!!document.querySelector('.screen.home [data-primary-editor=true]')")
            evaluate("location.hash='/pages/task/index?id=example-project-32'")
        wait("!!document.querySelector('[data-testid=demo-boundary]')")
        assert evaluate("document.querySelectorAll('[data-testid=demo-boundary]').length===1 && document.querySelector('[data-testid=demo-boundary]').textContent.includes('验证范围') && !document.querySelector('[data-testid=delivery-summary]')")
        message_tool(command, evaluate, wait, '在新任务中继续')
        wait("!!document.querySelector('[data-testid=branch-context]')")
        assert evaluate("document.querySelector('[data-testid=branch-context]').textContent.includes('共 32 轮')")
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource===''")
        screenshot('conversation-tools/' + client + '-branch-draft.png')
        if client=='mobile':
            command('focus', '[data-testid=branch-context] [role=button]:first-child')
            command('press', 'Enter')
        else:
            click('查看继承来源')
        wait("!!document.querySelector('[data-turn-id=example-project-32] [data-search-match]')")
        command('back')
        wait("document.querySelector('[data-testid=branch-context]')?.textContent.includes('共 32 轮')")
        command('fill', '[data-primary-editor=true]', '根据完整上下文给出新的迭代建议')
        command('click', '[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].branch?.turns.length===32")
        branch_id = evaluate(f'{STORE}.tasks[0].id')
        command('reload')
        wait("!!document.querySelector('.th-branch-origin')")
        assert evaluate(f'{STORE}.tasks[0].id') == branch_id
        assert evaluate("document.querySelector('.th-branch-origin').textContent.includes('继续自') && document.querySelector('.th-branch-origin button').getAttribute('aria-label').includes('共 32 轮')"), 'branch origin retains its source identity and inherited range'
        command('scrollintoview','.th-branch-origin button');command('click','.th-branch-origin button')
        wait("!!document.querySelector('[data-turn-id=example-project-32] [data-search-match]')")
        command('back');wait("!!document.querySelector('.th-branch-origin')")
        screenshot('conversation-tools/' + client + '-branch.png')
        no_overflow()
        # A sibling in the same conversation can cite a message outside its own ancestry.
        sibling='conversation-tools-sibling'
        evaluate("(()=>{const data="+STORE+";const source=data.tasks.find(task=>task.id==='example-project-32'),reference=data.tasks.find(task=>task.id==="+json.dumps(latest)+").references.find(ref=>ref.kind==='message');data.tasks=data.tasks.filter(task=>task.id!=="+json.dumps(sibling)+");data.tasks.unshift({id:"+json.dumps(sibling)+",title:'旁支来源核对',prompt:'引用另一条消息链中的回答',answer:{text:'沿固定引用核对原文'},contentStream:{schema:1,items:[{id:'sibling-answer',type:'answer'}]},botId:source.botId,machineId:source.machineId,runtimeId:source.runtimeId,conversationId:source.conversationId,parentTaskId:'example-project',references:[reference],status:'succeeded',attempt:1,step:4,started:Date.now()-1000,failFirst:false,chatOnly:true});localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        if client=='desktop': desktop('task/'+sibling)
        else: mobile('task','?id='+sibling)
        command('reload')
        source='[data-turn-id='+sibling+'] [data-presentation=message] [title]'
        wait('!!document.querySelector('+json.dumps(source)+')')
        assert evaluate("!document.querySelector('[data-turn-id=example-project-32]')")
        evaluate('document.querySelector('+json.dumps(source)+").scrollIntoView({block:'center',behavior:'instant'})")
        command('click',source)
        wait("!!document.querySelector('[data-turn-id=example-project-32] [data-search-match]')")
        screenshot('conversation-tools/'+client+'-branch-source.png')
        from verify_history import history_fixture
        evaluate(history_fixture())
        if client=='desktop':
            desktop('task/history-160')
        else:
            mobile('task','?id=history-160')
        command('reload')
        wait("document.querySelectorAll('[data-turn-id]').length===60 && !document.querySelector('[data-turn-id=history-1]')")
        click('查找对话')
        command('fill','[data-testid=conversation-find-input]','历史轮次 1')
        wait("!!document.querySelector('[data-turn-id=history-1] [data-search-match]') && !document.querySelector('[data-turn-id=history-160]')")
        click('关闭查找')
        wait("!!document.querySelector('[data-turn-id=history-160]') && !document.querySelector('[data-turn-id=history-1]')")
        if client=='desktop':
            command('press','Control+K')
            field='[role=dialog] input[aria-label=全局搜索]'
        else:
            click('全局搜索')
            field='.gs-search input'
        wait("!!document.querySelector("+json.dumps(field)+")")
        command('fill',field,'历史轮次 1')
        wait("document.querySelector('[data-global-kind=task]')?.textContent.includes('历史轮次 1')")
        command('click','[data-global-kind=task]')
        wait("!!document.querySelector('[data-turn-id=history-1] [data-search-match]')")
        assert evaluate("document.querySelectorAll('[data-turn-id]').length===60"), 'global search retains the full conversation and loads its matched window'
        no_overflow()
        screenshot('conversation-tools/'+client+'-history-global.png')
        if client=='desktop': desktop('task/history-160')
        else: mobile('task','?id=history-160')
        command('reload')
        wait("!!document.querySelector('[data-turn-id=history-160]') && !document.querySelector('[data-turn-id=history-1]')")
        for replacement in ['', '查询没有匹配内容xyz']:
            click('查找对话')
            cancelled=evaluate("""(async()=>{const input=document.querySelector('[data-testid=conversation-find-input]');input.value='历史轮次 1';input.dispatchEvent(new Event('input',{bubbles:true}));input.value="""+json.dumps(replacement)+""";input.dispatchEvent(new Event('input',{bubbles:true}));await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);return document.querySelector('.th-find-count').textContent==='没有匹配的消息'&&!document.querySelector('[data-search-match]')&&!CSS.highlights.has('team-chat-find')})()""")
            assert cancelled, 'clearing or replacing a query cancels a pending history-window lookup'
            click('关闭查找')
            wait("!!document.querySelector('[data-turn-id=history-160]') && !document.querySelector('[data-turn-id=history-1]')")
        marker='定位深处的同一命中词'
        long_answer='\n\n'.join(part for group in range(3) for part in [*[f'这是长消息的第 {group*16+index+1} 段阅读材料，用于核对屏幕之外的匹配文字是否真正进入可见区域。' for index in range(16)],marker])
        evaluate("(()=>{const data="+STORE+";const task=data.tasks.find(task=>task.id==='history-160');task.answer.text="+json.dumps(long_answer)+";delete task.answer.contents;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        wait("document.querySelector('[data-turn-id=history-160] [data-message-role=assistant]')?.textContent.split("+json.dumps(marker)+").length===4")
        click('查找对话')
        command('fill','[data-testid=conversation-find-input]',marker)
        for position in range(1,4):
            if position>1: click('下一处')
            wait("document.querySelector('.th-find-count').textContent==="+json.dumps(str(position)+' / 3')+" && CSS.highlights.has('team-chat-find')")
            assert evaluate("(()=>{const range=Array.from(CSS.highlights.get('team-chat-find'))[0],target=document.querySelector('[data-search-match]');let viewport=target.parentElement;while(viewport&&!/(auto|scroll)/.test(getComputedStyle(viewport).overflowY))viewport=viewport.parentElement;if(!viewport)return false;const match=range.getBoundingClientRect(),port=viewport.getBoundingClientRect(),tools=document.querySelector('[data-conversation-tools]').getBoundingClientRect();return match.height>0&&match.top>=Math.max(port.top,tools.bottom)-1&&match.bottom<=port.bottom+1})()"), 'every hit in the same long message must be visible below the sticky find bar'
        screenshot('conversation-tools/'+client+'-long-match.png')
        click('关闭查找')
        check(client + ' exact long-message match positions and cancellation of empty or unmatched pending lookups')
        check(client + ' full-history find, exact selection quote, fixed source submission, retry archive, delivery boundary and complete persistent branch')
