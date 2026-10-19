"""External capabilities stay distinct from execution environments and per-turn selection."""
from pathlib import Path
def verify_connectors(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    store="JSON.parse(localStorage.getItem('team-harness.demo.v1'))"
    def click(name):
        command('find','role','button','click','--name',name,'--exact')
    for client in clients:
        desktop('settings');click('重置演示数据');click('确认')
        wait("location.hash==='#/overview' && !document.querySelector('[role=dialog]')")
        command('set','viewport',*('1440','900') if client=='desktop' else ('390','844'))
        def directory():
            if client=='desktop':desktop('customize?section=connectors')
            else:mobile('customize','?section=connectors')
            wait("!!document.querySelector('[aria-label=搜索连接器]')")
        def home():
            if client=='desktop':click('新对话')
            else:
                click('主导航')
                wait("document.querySelector('.drawer').getAnimations({subtree:true}).every(a=>a.playState==='finished')")
                click('新对话');wait("!document.querySelector('.mask.is-open') && !!document.querySelector('textarea')")
        def picker():
            if not evaluate("!!document.querySelector('[role=dialog][aria-label=本轮设置]')"):
                click('添加内容')
                if client=='mobile':wait("Array.from(document.querySelectorAll('.ms-mask')).every(node=>node.getAnimations({subtree:true}).every(animation=>animation.playState==='finished'))")
                command('click', '.screen:not([aria-hidden=true]) .ms-sheet .ms-option:last-child') if client=='mobile' else command('find','role','menuitem','click','--name','本轮设置','--exact')
            click('本轮连接器')
        directory()
        labels=evaluate("Array.from(document.querySelectorAll('main nav[aria-label=自定义] button,.customize-categories [role=button]')).map(e=>e.textContent).join('|')")
        assert labels=='Bot|连接器|运行环境'
        if client=='mobile':
            scrollport="Array.from(document.querySelectorAll('.body .uni-scroll-view')).find(e=>getComputedStyle(e).overflowY==='auto')"
            evaluate(scrollport+".scrollTop=450")
            before_top=evaluate(scrollport+'.scrollTop')
            assert before_top>200
            click('Email 查找邮件与讨论上下文')
            wait(scrollport+'.scrollTop===0')
            wait("document.activeElement?.classList.contains('cd-back')")
            click('返回')
            wait('Math.abs('+scrollport+'.scrollTop-'+str(before_top)+')<=1')
            assert evaluate("document.activeElement?.getAttribute('data-connector')==='email'")
            evaluate(scrollport+'.scrollTop=0')
        search='input[aria-label=搜索连接器]'
        assert evaluate("document.querySelectorAll('[data-service]').length===3")
        command('fill',search,'项目议题')
        wait("document.querySelectorAll('[data-service]').length===1")
        command('fill',search,'没有这个服务')
        wait("document.body.textContent.includes('没有匹配的连接器')")
        command('focus',search);command('press','Control+a');command('press','Backspace')
        wait("document.querySelector('input[aria-label=搜索连接器]').value===''")
        click('已添加')
        wait("document.body.textContent.includes('尚未添加连接器')")
        click('全部')
        wait("document.querySelectorAll('[data-service]').length===3")
        no_overflow();screenshot('connector-polish/'+client+'-catalog.png')
        click('添加连接器')
        if client=='desktop':
            wait("!!document.querySelector('[role=dialog][aria-label=自定义连接器]')")
            assert evaluate("getComputedStyle(document.querySelector('[role=dialog][aria-label=自定义连接器]')).backgroundColor!=='rgba(0, 0, 0, 0)'")
            command('press','Escape')
            wait("!document.querySelector('[role=dialog][aria-label=自定义连接器]')")
            assert evaluate("document.activeElement?.textContent.includes('添加连接器')")
        else:
            wait("!!document.querySelector('input[aria-label=连接器名称]')")
            click('返回')
        wait("!!document.querySelector('[aria-label=搜索连接器]')")
        command('fill',search,'GitHub')
        wait("!document.querySelector('[data-page=customize],.connector-directory')?.textContent.includes('Notion')")
        click('GitHub 查阅代码仓库与项目议题')
        if client=='mobile':
            wait("Array.from(document.querySelectorAll('.cd-back')).some(e=>e.getBoundingClientRect().top>=56&&e.getBoundingClientRect().bottom<innerHeight)")
        no_overflow();screenshot('connector-polish/'+client+'-detail.png')
        click('模拟连接')
        wait(store+".appConnections.length===1")
        connection=evaluate(store+'.appConnections[0].id')
        click('返回');click('已添加')
        wait("!document.querySelector('[data-page=customize],.connector-directory')?.textContent.includes('Notion')")
        no_overflow();screenshot('connector-navigation/'+client+'-added.png')
        home();command('fill','textarea','保留连接器选择与草稿')
        command('upload','input[type=file]',str(Path(__file__).resolve().parents[1]/'tests/fixtures/chat-brief.txt'))
        wait("!!document.querySelector('[aria-label=\"移除附件 chat-brief.txt\"]')")
        picker();wait("!!document.querySelector('[role=dialog][aria-label=本轮连接器]')")
        # Installing a connector does not opt a conversation into using it.
        assert evaluate("!document.querySelector('[role=dialog][aria-label=本轮连接器] input[type=checkbox]')?.checked") if client=='desktop' else evaluate("document.querySelector('.cp-option')?.getAttribute('aria-pressed')==='false'")
        if client=='desktop':command('check','[role=dialog][aria-label=本轮连接器] input[type=checkbox]')
        else:click('GitHub 演示已连接')
        screenshot('connector-navigation/'+client+'-picker.png')
        command('press','Escape');wait("!document.querySelector('[role=dialog][aria-label=本轮连接器]')")
        assert evaluate("document.activeElement?.getAttribute('aria-label')==='本轮连接器'")
        picker();click('添加与管理')
        wait("location.hash.includes('section=connectors')")
        home();wait("document.querySelector('textarea').value==='保留连接器选择与草稿'")
        assert evaluate("!!document.querySelector('[aria-label=\"移除附件 chat-brief.txt\"]')")
        picker()
        assert evaluate("document.querySelector('[role=dialog] input[type=checkbox]')?.checked") if client=='desktop' else evaluate("document.querySelector('.cp-option')?.getAttribute('aria-pressed')==='true'")
        command('press','Escape');wait("!document.querySelector('[role=dialog][aria-label=本轮连接器]')")
        command('press','Escape');wait("!document.querySelector('[role=dialog][aria-label=本轮设置]')")
        command('focus','textarea');command('press','Enter')
        wait(store+".tasks[0].connectors?.length===1")
        task_id=evaluate(store+'.tasks[0].id')
        assert evaluate(store+'.tasks[0].connectors[0].id')==connection
        assert evaluate(store+'.tasks[0].attachments[0].name')=='chat-brief.txt'
        wait(store+".tasks[0].status==='succeeded'")
        directory();click('GitHub 查阅代码仓库与项目议题');click('断开演示连接')
        wait(store+".appConnections.length===0")
        assert evaluate(store+".tasks.find(t=>t.id==='"+task_id+"').connectors[0].id")==connection
        if client=='desktop':desktop('task/'+task_id)
        else:mobile('task','?id='+task_id)
        picker();wait("document.querySelector('[role=dialog][aria-label=本轮连接器]')?.textContent.includes('尚未添加连接器')")
        command('press','Escape');directory()
        click('添加连接器')
        if client=='desktop':
            command('fill','input[maxlength="60"]','知识工具')
            command('fill','input[type=url]','https://tools.example/mcp')
        else:
            click('连接方式');click('API');wait("!document.querySelector('.ms-sheet')")
            command('fill','input[aria-label=连接器名称]','知识工具')
            command('fill','input[aria-label=服务地址]','https://tools.example/mcp')
        no_overflow();screenshot('connector-polish/'+client+'-custom-form.png')
        click('模拟连接')
        kind='mcp' if client=='desktop' else 'api'
        wait(store+".appConnections.some(c=>c.name==='知识工具'&&c.definitionId==='"+kind+"')")
        command('reload');wait("document.body.textContent.includes('知识工具')")
        no_overflow();screenshot('connector-navigation/'+client+'-custom-detail.png')
        if client=='mobile':
            for width,height in [(320,568),(390,568),(430,932)]:
                command('set','viewport',str(width),str(height));no_overflow()
            command('set','viewport','390','844')
        check(client+' connector directory, filters, mock install, explicit per-turn selection, draft/focus retention, immutable history, custom MCP/API and refresh')
