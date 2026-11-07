"""Unified conversation behavior through both compiled clients in isolated storage."""
from verify_helpers import composer_tool
from verify_helpers import conversation_tool, STORE, reset_both, role_clicker
def verify_collaboration(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check):
    store=STORE
    click = role_clicker(command)
    def reset():
        reset_both(desktop, mobile, click, wait)
    def select(client,label,name):
        if label=='执行 Bot':
            if client=='desktop':desktop('team')
            else:mobile('team')
            command('click','[data-capabilities] [data-capability-object=developer]')
            if client=='desktop':command('click','[data-capabilities] details > summary')
            else:click('执行配置')
            click('派发任务')
            wait("!!document.querySelector('[data-primary-editor=true]') && !document.querySelector('[data-capabilities]')")
            return
        conversation_tool(command,evaluate,wait,'参与者')
        click('协调者')
        if client=='desktop':command('find','role','menuitem','click','--name',name,'--exact')
        else:
            wait("!!document.querySelector('.ms-sheet')")
            click(name)
            wait("!document.querySelector('.ms-sheet')")
        command('press','Escape')
        wait("!document.querySelector('[role=dialog][aria-label=参与者]')")
    for client in ['desktop','mobile']:
        reset();command('set','viewport','1440' if client=='desktop' else '390','900' if client=='desktop' else '844')
        if client=='desktop':desktop('tasks')
        else:mobile('tasks')
        assert evaluate("!document.querySelector('.conversation-categories') && !document.querySelector('main [class*=sectionNavigation]')")
        assert not evaluate("Array.from(document.querySelectorAll('[data-conversation-id]')).some(e=>e.textContent.includes('本轮回复已完成'))")
        assert evaluate("!document.querySelector('[data-conversation-id=workspace-discussion]')"),'untouched legacy discussion is no longer a default history'
        # The seeded teammate is a workspace member without owning a history row.
        assert evaluate(store+".members?.some(member=>member.name==='李明')"),'the seeded teammate stays a member of every conversation'
        command('click','[data-conversation-id=example-manus-team-review]')
        wait("document.querySelector('[data-testid=chat-transcript]')?.textContent.includes('李明')")
        desktop('activity') if client=='desktop' else mobile('activity')
        wait("!!document.querySelector('[data-testid=chat-transcript]') && document.querySelectorAll('[data-primary-editor=true]').length===1")
        assert not evaluate("document.querySelector('[data-testid=chat-transcript]').textContent.includes('李明')"),'the untouched workspace discussion has no seeded messages'
        dialog_selector='[role=dialog]' if client=='desktop' else '.participants-panel'
        count=evaluate(store+'.tasks.length')
        command('fill','[data-primary-editor=true]','保留参与者草稿')
        conversation_tool(command,evaluate,wait,'参与者');wait("document.querySelector('[role=dialog][aria-modal=true]')?.contains(document.activeElement) || document.querySelector('.participants-panel')?.contains(document.activeElement)")
        assert evaluate("document.querySelector('"+dialog_selector+"').textContent.includes('李明') && document.querySelector('"+dialog_selector+"')?.querySelector('[aria-label=\"提及成员 李明\"]')!==null"),'participants show avatar-initial, name and mention selection entry (TFm/TFx/TFv)'
        command('press','Escape')
        wait("!document.querySelector('"+dialog_selector+"')")
        assert evaluate("document.activeElement.getAttribute('aria-label')==='"+('参与者' if client=='desktop' else '任务操作')+"' && document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留参与者草稿'")
        conversation_tool(command,evaluate,wait,'参与者');click('提及成员 李明')
        wait("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='@李明 保留参与者草稿' && document.activeElement===document.querySelector('[data-primary-editor=true]')")
        command('press','Enter')
        wait(store+".messages.at(-1).content==='@李明 保留参与者草稿'")
        assert evaluate(store+'.tasks.length')==count
        assert evaluate(store+".messages.at(-1).recipient.kind==='human' && "+store+".messages.at(-1).conversationId==='workspace-discussion'")
        wait("document.querySelector('[data-testid=chat-transcript]').textContent.includes('@李明 保留参与者草稿')")
        desktop('tasks') if client=='desktop' else mobile('tasks')
        wait("document.querySelectorAll('[data-conversation-id=workspace-discussion]').length===1")
        command('click','[data-conversation-id=workspace-discussion]')
        wait("!!document.querySelector('[data-testid=chat-transcript]')")
        select(client,'协调者','Aria · 产品与设计')
        wait(store+".conversations.some(c=>c.id==='workspace-discussion'&&c.coordinatorId==='designer')")
        command('fill','[data-primary-editor=true]','@Atlas 测试');command('press','Enter')
        wait(store+".tasks[0].status==='running'")
        assert evaluate(store+".tasks[0].botId==='reviewer' && "+store+".tasks[0].conversationId==='workspace-discussion'")
        # Human messages can arrive while the current Bot remains running.
        command('fill','[data-primary-editor=true]','@李明 运行期间补充意见');command('press','Enter')
        wait(store+".messages.at(-1).content==='@李明 运行期间补充意见'")
        assert evaluate(store+'.tasks.length')==count+1
        wait(store+".tasks[0].status==='succeeded'")
        command('fill','[data-primary-editor=true]','测试');command('press','Enter')
        wait(store+".tasks[0].status==='succeeded' && "+store+".tasks.length==="+str(count+2))
        assert evaluate(store+".tasks[0].botId==='designer' && !"+store+".tasks[0].artifactId")
        assert evaluate("!document.querySelector('aside[data-open=true],.mobile-preview') && document.querySelectorAll('[data-primary-editor=true]').length===1")
        command('fill','[data-primary-editor=true]','@不存在 请处理');command('press','Enter')
        wait("document.body.textContent.includes('未找到收件人')")
        assert evaluate(store+'.tasks.length')==count+2
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='@不存在 请处理'")
        command('fill','[data-primary-editor=true]','让多个 Bot 协作，分析页面布局');command('press','Enter')
        wait(store+".tasks[0].prompt==='让多个 Bot 协作，分析页面布局' && "+store+".tasks[0].status==='succeeded'")
        latest=evaluate(store+'.tasks[0].id')
        disclosure='[data-turn-id="'+evaluate(store+'.tasks[0].id')+'"] [data-testid=turn-activity] [aria-expanded]'
        wait("!!document.querySelector('"+disclosure+"')")
        assert evaluate("document.querySelector('"+disclosure+"').getAttribute('aria-expanded')==='false'"),'completed teamwork defaults to a single collapsed process'
        command('focus',disclosure);command('press','Enter')
        assert evaluate("!document.querySelector('[data-testid=chat-transcript] [data-testid=collaboration-activity]')"),'message progress keeps only public steps'
        command('click','[data-turn-id="'+latest+'"] [data-testid=execution-details]')
        collaboration='[data-testid=execution-activity] [data-testid=collaboration-activity]'
        wait("(()=>{const data="+store+",node=document.querySelector('"+collaboration+"');return node&&data.tasks[0].delegations.length===2&&data.tasks[0].delegations.every(item=>node.textContent.includes(item.assignment)&&node.textContent.includes(data.bots.find(bot=>bot.id===item.botId).name))})()")
        assert evaluate("document.querySelector('"+collaboration+"').open===true"),'full details reveal member assignments'
        command('click',collaboration+' summary')
        assert evaluate("document.querySelector('"+collaboration+"').open===false")
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        command('focus',disclosure);command('press','Enter')
        wait("document.querySelector('"+disclosure+"').getAttribute('aria-expanded')==='false'")
        # Screenshot setup: collapsing can reach the bottom and remove this transient control.
        # Locate and activate it atomically so disappearance between two browser calls is harmless.
        evaluate("Array.from(document.querySelectorAll('[data-testid=chat-transcript] button,[data-testid=chat-transcript] [role=button]')).find(e=>e.textContent.trim()==='回到最新消息'&&e.getClientRects().length)?.click()")
        no_overflow();screenshot('unified-conversation/'+client+'-timeline.png')
        conversation_tool(command,evaluate,wait,'参与者');wait("document.body.textContent.includes('本次协作')")
        no_overflow();screenshot('unified-conversation/'+client+'-participants.png')
        if client=='mobile':
            assert evaluate("(()=>{const p=document.querySelector('.participants-panel'),r=p.getBoundingClientRect();return r.height<=innerHeight*.7+1&&r.bottom<=innerHeight+1&&Array.from(p.querySelectorAll('[role=button]')).every(b=>{const q=b.getBoundingClientRect();return q.width>=44&&q.height>=44})})()")
        command('press','Escape');wait("!document.querySelector('"+dialog_selector+"')")
        command('reload');wait("!!document.querySelector('[data-testid=chat-transcript]')")
        assert evaluate(store+".conversations.find(c=>c.id==='workspace-discussion').coordinatorId==='designer'")
        assert evaluate("document.querySelector('[data-testid=chat-transcript]').textContent.includes('@李明 保留参与者草稿')")
        # Both legacy activity addresses remain functional conversation entries.
        desktop('activity') if client=='desktop' else mobile('activity')
        wait("!!document.querySelector('[data-testid=chat-transcript]') && document.querySelectorAll('[data-primary-editor=true]').length===1")
        assert evaluate("document.querySelector('[data-testid=chat-transcript]').textContent.includes('@李明 保留参与者草稿')")
        check(client+' unified conversation: one list/composer, author and recipient, default coordinator, running human messages, unknown address, collapsed teamwork, legacy address, reload and focus')
        # Initial explicit addressing also keeps the independently selected coordinator.
        desktop() if client=='desktop' else mobile()
        select(client,'执行 Bot','Nova · 前端开发')
        command('fill','[data-primary-editor=true]','@Atlas 首轮测试');command('press','Enter')
        wait(store+".tasks[0].status==='succeeded'")
        initial=evaluate(store+'.tasks[0].id')
        assert evaluate(store+".tasks[0].botId==='reviewer' && "+store+".conversations.find(c=>c.id==='"+initial+"').coordinatorId==='developer'")
        command('fill','[data-primary-editor=true]','测试');command('press','Enter')
        wait(store+".tasks[0].status==='succeeded' && "+store+".tasks[0].id!=='"+initial+"'")
        assert evaluate(store+".tasks[0].botId==='developer'")
        check(client+' first addressed Bot leaves the selected default coordinator unchanged')
        # A discussion can exist before any Bot execution and keep its identity afterward.
        desktop() if client=='desktop' else mobile()
        before=evaluate(store+'.tasks.length')
        command('fill','[data-primary-editor=true]','@李明 新的协作讨论');command('press','Enter')
        wait("!!document.querySelector('[data-testid=chat-transcript]')")
        assert evaluate(store+'.tasks.length')==before
        scope=evaluate(store+'.conversations.at(-1).id')
        assert evaluate("document.querySelectorAll('[data-testid=ai-answer]').length===0")
        command('fill','[data-primary-editor=true]','测试');command('press','Enter')
        wait(store+".tasks[0].status==='succeeded' && "+store+".tasks.length==="+str(before+1))
        assert evaluate(store+'.tasks[0].conversationId')==scope
        assert evaluate("document.querySelector('[data-testid=chat-transcript]').textContent.includes('@李明 新的协作讨论')")
        if client=='desktop':
            # A conversation ID differs from the first message/turn ID in human-first histories.
            command('set','viewport','600','900')
            wait("!!document.querySelector('main [aria-label=轮次]')&&!document.querySelector('nav[aria-label=轮次]')")
            click('轮次')
            wait("!!document.querySelector('[data-turn-list]')")
            assert evaluate("document.querySelector('[data-turn-list] button:first-child').textContent.includes('@李明 新的协作讨论')")
            command('click','[data-turn-list] button:first-child')
            wait("!document.querySelector('[data-turn-list]')")
            command('set','viewport','1440','900')
        no_overflow()
        check(client+' human-first conversation retains identity and message after first Bot reply')
        # Imported discussion remains accessible when its original Task no longer exists.
        evaluate("(()=>{const s="+store+";s.messages.push({id:'legacy-orphan-check',author:'李明',content:'保留缺失任务的旧讨论',created:Date.now(),taskId:'missing-task'});localStorage.setItem('team-harness.demo.v1',JSON.stringify(s));return true})()")
        command('reload')
        desktop('tasks') if client=='desktop' else mobile('tasks')
        wait("!!document.querySelector('[data-conversation-id=\"legacy:missing-task\"]')")
        command('click','[data-conversation-id="legacy:missing-task"]')
        wait("document.querySelector('[data-testid=chat-transcript]')?.textContent.includes('保留缺失任务的旧讨论')")
        assert evaluate("document.querySelectorAll('[data-primary-editor=true]').length===1")
        check(client+' orphaned legacy discussion remains readable through the unified list')

    reset()
