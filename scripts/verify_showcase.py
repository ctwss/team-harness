"""Exercise default recent history through both compiled clients."""
def verify_showcase(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check):
    store="JSON.parse(localStorage.getItem('team-harness.demo.v1'))"
    def click(name):command('find','role','button','click','--name',name,'--exact')
    for client in ['desktop','mobile']:
        desktop('settings');click('重置演示数据');click('确认')
        wait("!document.querySelector('[role=dialog]')")
        command('set','viewport','1440' if client=='desktop' else '390','900' if client=='desktop' else '844')
        if client=='desktop':
            desktop('tasks')
            assert evaluate("""document.querySelectorAll('aside button[title^="展示 ·"]').length===24""")
            screenshot('default-history/desktop-recent.png')
            command('click','aside button[title^="展示 · 01"]')
            wait("!!document.querySelector('[data-turn-id=showcase-hello]')")
            desktop('tasks')
        else:
            mobile('tasks')
            click('主导航')
            wait("document.querySelectorAll('.drawer-history .history-conversation').length===26")
            assert evaluate("Array.from(document.querySelectorAll('.drawer-history .history-conversation')).filter(b=>b.textContent.includes('展示 ·')).length===24")
            screenshot('default-history/mobile-recent.png')
            click('展示 · 01 日常问答 · 轻量回复')
            wait("!!document.querySelector('[data-turn-id=showcase-hello]')")
            mobile('tasks')
        wait(store+".conversations.filter(c=>c.id.startsWith('showcase-')).length===24")
        wait("document.querySelectorAll('[data-conversation-id]').length===26")
        if client=='mobile':
            wait("document.querySelector('[data-conversation-id=showcase-failure] .status')?.textContent==='执行失败'")
            wait("document.querySelector('[data-conversation-id=showcase-stopped] .status')?.textContent==='已停止'")
        before=evaluate(store+'.tasks.length')
        command('reload')
        wait("!!document.querySelector('[data-conversation-id]')")
        assert evaluate(store+'.tasks.length')==before
        selector='#team-search' if client=='desktop' else '#mobile-conversation-search input'
        command('fill',selector,'展示')
        wait("document.querySelectorAll('[data-conversation-id]').length===24")
        command('fill',selector,'设计选稿')
        wait("document.querySelectorAll('[data-conversation-id]').length===3")
        no_overflow()
        screenshot('default-history/'+client+'-search.png')
        command('fill',selector,'页面批注')
        wait("document.querySelectorAll('[data-conversation-id]').length===1")
        command('click','[data-conversation-id=showcase-annotation]')
        wait("!!document.querySelector('[data-turn-id=showcase-annotation]')")
        assert evaluate("!document.querySelector('aside[data-open=true],.mobile-preview')"),'sample output stays closed until requested'
        # Direct old and latest turn URLs remain valid after persistence reload.
        if client=='desktop':desktop('task/showcase-revision-2')
        else:mobile('task','?id=showcase-revision-2')
        wait("document.querySelectorAll('[data-turn-id]').length===2")
        assert evaluate(store+".shares.find(s=>s.id==='showcase-revision-share').artifact.version===1")
        screenshot('default-history/'+client+'-versions.png')
        if client=='desktop':desktop('task/showcase-team-3')
        else:mobile('task','?id=showcase-team-3')
        wait("document.querySelector('[data-testid=chat-transcript]')?.textContent.includes('李明')")
        assert evaluate("['Aria','Atlas'].every(name=>document.querySelector('[data-testid=chat-transcript]').textContent.includes(name))")
        screenshot('default-history/'+client+'-team.png')
        if client=='desktop':desktop('task/showcase-long-50')
        else:mobile('task','?id=showcase-long-50')
        wait("document.querySelectorAll('[data-turn-id]').length===50")
        if client=='desktop':
            wait("!!document.querySelector('nav[aria-label=轮次] [aria-current=true]')")
            assert evaluate("document.querySelectorAll('nav[aria-label=轮次] button').length<60")
        else:
            click('轮次');wait("!!document.querySelector('.turn-sheet [aria-current=true]')")
            assert evaluate("document.querySelectorAll('.turn-list [role=button]').length===50")
        no_overflow();screenshot('default-history/'+client+'-long.png')
        if client=='mobile':command('press','Escape')
        assert evaluate("!Array.from(document.querySelectorAll('button')).some(b=>b.textContent.includes('添加展示对话'))")
        check(client+' showcase: 24 discoverable histories, automatic startup, full recent history and idempotent reload, persisted versions, mixed authors and 50-turn navigation')
