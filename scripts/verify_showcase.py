"""Five sustained histories, discovered and operated through both compiled product clients."""
import json
from verify_helpers import conversation_tool, STORE, reset_both, reset_desktop, reset_mobile, role_clicker
def verify_recent_showcases(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,client):
    click=role_clicker(command)
    phone=client=='mobile'
    draft='旧演示草稿仍保留，但不进入最近对话'
    def visit_seed():
        if phone:mobile('task','?id=task-demo')
        else:desktop('task/task-demo')
        wait("!!document.querySelector('[data-primary-editor=true]')")
    def history():
        if phone:mobile('tasks')
        else:desktop('tasks')
    visit_seed()
    command('fill','[data-primary-editor=true]',draft)
    history()
    wait("!!document.querySelector('[data-conversation-id=task-demo]')")
    if phone:command('find','role','button','click','--name','主导航','--exact')
    wait("document.querySelectorAll('[data-recent-conversation-id]').length===5")
    assert evaluate("Array.from(document.querySelectorAll('[data-recent-conversation-id]')).map(node=>node.dataset.recentConversationId).sort().join(',')==='example-business-review,example-knowledge-project,example-login-project,example-project,example-release-project'"),'recent history contains only current long demos'
    no_overflow();screenshot('long-showcases/'+client+'-recent-retired-draft.png')
    if phone:command('press','Escape')
    visit_seed()
    assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource")==draft,'hidden recent entry retains its draft and direct URL'
    command('fill','[data-primary-editor=true]','')
    # Opening the legacy route can persist conversation metadata; reset only this test's fixture.
    reset_mobile(mobile, click, wait) if phone else reset_desktop(desktop, click, wait)
    history()
    wait("document.querySelectorAll('[data-conversation-id]').length===5")
    check(client+' recent history excludes drafted retired demos while full history, direct URL and draft remain available')

def verify_showcase(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    store=STORE
    click = role_clicker(command)
    for client in clients:
        phone=client=='mobile'
        button='[role=button]' if phone else 'button'
        # Each client owns its drafts. Reset both through product controls for a clean default fixture.
        reset_both(desktop, mobile, click, wait)
        command('set','viewport','390' if phone else '1440','844' if phone else '900')
        verify_recent_showcases(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,client)
        def visit(root,last):
            if phone:mobile('task','?id='+root+'-'+str(last))
            else:desktop('task/'+root+'-'+str(last))
            wait("document.querySelectorAll('[data-turn-id][data-state]:not([data-state=message])').length==="+str(last))
            assert evaluate("!document.querySelector('aside[data-open=true],.mobile-preview')"),'no automatic preview'
            assert evaluate("document.querySelectorAll('[data-primary-editor=true]').length===1")
        def close_preview():
            command('click',('.mobile-preview .preview-head' if phone else 'aside[data-open=true] header')+' [aria-label=关闭]')
            wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        if phone:
            mobile('artifacts')
            wait("!!document.querySelector('.artifact-title')")
            assert evaluate("!Array.from(document.querySelectorAll('.artifact-title')).some(node=>node.textContent==='星河产品官网')"),'retired seed artifact is absent from the default library'
        else:
            desktop('artifacts')
            assert evaluate("!document.querySelector('[data-preview-open=artifact-demo]')")
        if phone:mobile('tasks');click('主导航')
        else:desktop('tasks')
        wait("document.querySelectorAll('[data-recent-conversation-id]').length===5")
        screenshot('long-showcases/'+client+'-recent.png')
        command('click','[data-recent-conversation-id=example-knowledge-project]')
        wait("document.querySelectorAll('[data-turn-id]').length===16")
        assert evaluate("!document.querySelector('aside[data-open=true],.mobile-preview')")
        if phone:mobile('tasks')
        else:desktop('tasks')
        wait("document.querySelectorAll('[data-conversation-id]').length===5")
        count=evaluate(store+'.tasks.length')
        command('reload');wait("document.querySelectorAll('[data-conversation-id]').length===5")
        assert evaluate(store+'.tasks.length')==count
        def choose(label,value):
            click(label)
            command('find','role','button' if phone else 'menuitem','click','--name',value,'--exact')
            wait("!document.querySelector('[role=menu],.ms-sheet')")
        click('筛选')
        click('任务类别');screenshot('long-showcases/'+client+'-category-menu.png');command('press','Escape')
        assert evaluate("document.activeElement?.getAttribute('aria-label')==='任务类别'")
        for category,count in [('问答与学习',0),('调研与决策',1),('写作与内容',1),('数据分析',1),('设计与开发',2),('工作规划与处理',0)]:
            choose('任务类别',category)
            wait("document.querySelectorAll('[data-conversation-id]').length==="+str(count))
        choose('任务类别','数据分析');choose('展示能力','文档与选区修改')
        selector='#mobile-conversation-search input' if phone else '#team-search'
        command('fill',selector,'经营')
        wait("document.querySelectorAll('[data-conversation-id]').length===1&&!!document.querySelector('[data-conversation-id=example-business-review]')")
        no_overflow();screenshot('long-showcases/'+client+'-filters.png')
        command('fill',selector,'不存在的任务');wait("document.querySelectorAll('[data-conversation-id]').length===0")
        assert evaluate("document.body.textContent.includes('没有符合条件的对话')")
        click('清除筛选');wait("document.querySelectorAll('[data-conversation-id]').length===5")
        no_overflow();screenshot('long-showcases/'+client+'-list.png')
        visit('example-knowledge-project',16)
        assert evaluate("document.querySelectorAll('[data-testid=turn-completion]').length===1 && !!document.querySelector('[data-turn-id=example-knowledge-project-16] [data-testid=turn-completion]')"), 'only the latest completed reply carries the completion label in a long history'
        if phone:
            wait("(()=>{const r=document.querySelector('[data-testid=project-outline] summary').getBoundingClientRect();return r.top>=40&&r.bottom<innerHeight-110})()")
        command('click','[data-testid=project-outline] summary')
        wait("!!document.querySelector('[data-testid=project-outline][open]')")
        click('03 · 分工核验')
        wait("document.querySelector('[data-turn-id=example-knowledge-project-9]').getBoundingClientRect().top>=40&&document.querySelector('[data-turn-id=example-knowledge-project-9]').getBoundingClientRect().top<240")
        relation='[data-turn-id=example-knowledge-project-9]'
        toggle=relation+' [data-testid=progress-toggle]'
        command('scrollintoview',toggle)
        if evaluate("document.querySelector('"+toggle+"').getAttribute('aria-expanded')!=='true'"):command('click',toggle)
        wait("!!document.querySelector('"+relation+" [data-testid=inline-collaboration-activity]') && !!document.querySelector('"+relation+" [data-testid=inline-collaboration-results]')")
        assert evaluate("document.querySelector('"+relation+" [data-testid=inline-collaboration-activity]').textContent.includes('Aria')"), 'saved collaborators are visible in the expanded old process'
        assert evaluate("document.querySelectorAll('"+relation+" [data-testid=inline-collaboration-results] button, "+relation+" [data-testid=inline-collaboration-results] [role=button]').length>=2"), 'saved related tasks remain navigable'
        screenshot('long-showcases/'+client+'-knowledge.png')
        preview='[data-preview-open=artifact-example-knowledge-project-14]'
        assert evaluate("document.querySelector('"+preview+"').parentElement.querySelector('[data-testid=artifact-inline-preview]')?.textContent.includes('前置检查')"), 'the old fixed document displays its actual content inline'
        assert evaluate("document.querySelector('"+preview+"').parentElement.querySelector('[data-testid=artifact-inline-preview]').getAttribute('aria-hidden')==='true'"), 'the visual duplicate stays out of the accessibility tree'
        if phone:
            assert evaluate("""(()=>{const h=document.querySelector('"""+preview+"""').parentElement.querySelector('.document-header'),i=h.querySelector('[data-icon]').getBoundingClientRect(),t=h.querySelector('.result-name').getBoundingClientRect();return i.right<=t.left+1&&Math.abs((i.top+i.height/2)-(t.top+t.height/2))<16})()"""), 'mobile document icon and title share a left-aligned row'
        actions='[data-task-result]:has('+preview+') [aria-label=成果操作]'
        command('scrollintoview',actions);command('click',actions)
        wait("!!document.querySelector("+("'[role=menu]'" if not phone else "'.ms-sheet'")+")")
        if not phone:
            assert evaluate("""(()=>{const m=document.querySelector('[role=menu]').getBoundingClientRect(),b=document.querySelector("""+json.dumps(actions)+""").getBoundingClientRect();return m.top>=b.bottom-2||m.bottom<=b.top+2})()"""), 'the document action menu is positioned outside its trigger'
        command('press','Escape')
        wait("!document.querySelector("+("'[role=menu]'" if not phone else "'.ms-mask'")+")")
        command('click','[data-preview-open=artifact-example-knowledge-project-14]')
        wait("document.querySelector('[data-testid=document-preview]')?.textContent.includes('10篇')")
        assert evaluate("document.querySelector('[data-testid=document-preview]').textContent.includes('前置检查')")
        no_overflow();screenshot('long-showcases/'+client+'-decision.png');close_preview()
        visit('example-business-review',18)
        command('click','[data-testid=project-outline] summary');click('01 · 数据与口径')
        wait("document.querySelector('[data-turn-id=example-business-review]').getBoundingClientRect().top>=40&&document.querySelector('[data-turn-id=example-business-review]').getBoundingClientRect().top<240")
        channel='[data-turn-id=example-business-review-2] [data-testid=conversation-data]'
        command('scrollintoview',channel)
        command('click',channel+' '+button+':last-of-type')
        assert evaluate("document.querySelector('"+channel+" li').textContent.includes('广告')")
        command('click',channel+' '+button+':first-of-type')
        wait("document.querySelectorAll('"+channel+" tbody tr').length===3")
        assert evaluate("document.querySelector('"+channel+" tbody tr').textContent.includes('14000')")
        command('scrollintoview',channel)
        wait("document.querySelector('"+channel+"').getBoundingClientRect().top>=40&&document.querySelector('"+channel+"').getBoundingClientRect().bottom<innerHeight-110")
        no_overflow();screenshot('long-showcases/'+client+'-data.png')
        command('click','[data-preview-open=artifact-example-business-review-16]')
        wait("document.querySelector('[data-testid=document-preview]')?.textContent.includes('8.57%')")
        assert evaluate("document.querySelector('[data-testid=document-preview]').textContent.includes('32000')")
        no_overflow();screenshot('long-showcases/'+client+'-report.png');close_preview()
        visit('example-release-project',19)
        assert evaluate("document.querySelector('[data-testid=chat-transcript]').textContent.includes('李明')")
        assert evaluate("['Aria','Atlas'].every(name=>document.querySelector('[data-testid=chat-transcript]').textContent.includes(name))")
        command('click','[data-preview-open=artifact-example-release-project-8]')
        wait("!!document.querySelector('[data-testid=document-preview]')")
        click('更多操作')
        if phone:
            wait("!!document.querySelector('.ms-sheet')")
            command('eval',"Array.from(document.querySelectorAll('.ms-sheet [role=button]')).find(e=>e.textContent.trim()==='比较上一版')?.click();true")
            wait("!document.querySelector('.ms-mask')")
        else:
            command('find','role','menuitem','click','--name','比较上一版','--exact')
        wait("!!document.querySelector('[data-testid=content-diff] [data-kind=add]')")
        assert evaluate(store+".shares.find(s=>s.id==='example-release-project-share').artifact.version===1")
        no_overflow();screenshot('long-showcases/'+client+'-article-diff.png');close_preview()
        command('scrollintoview','[data-turn-id=example-release-project-19]')
        assert evaluate(store+".artifacts.find(a=>a.id==='artifact-example-release-project-19').reviewRequired===true")
        no_overflow();screenshot('long-showcases/'+client+'-review.png')
        visit('example-login-project',17)
        command('fill','[data-primary-editor=true]','保留我的排障草稿')
        # Failed turns retry; stopped turns prepare a continuation without sending or replacing a draft.
        last='[data-turn-id=example-login-project-17]'
        command('scrollintoview',last)
        click('重新执行本轮')
        wait(store+".tasks.find(t=>t.id==='example-login-project-17').attempt===2")
        click('停止')
        wait(store+".tasks.find(t=>t.id==='example-login-project-17').status==='cancelled'")
        screenshot('long-showcases/'+client+'-stopped.png')
        count=evaluate(store+'.tasks.length')
        click('继续')
        wait("document.activeElement===document.querySelector('[data-primary-editor=true]') && document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留我的排障草稿\\n\\n继续完成上一条任务'")
        assert evaluate(store+'.tasks.length')==count,'continue prepares a draft without creating a turn'
        assert evaluate(store+".tasks.some(t=>t.id==='example-login-project-17'&&t.status==='cancelled'&&t.attempt===2)"),'continuation does not retry the stopped attempt'
        no_overflow();screenshot('long-showcases/'+client+'-continued.png')
        if phone:
            conversation_tool(command,evaluate,wait,'轮次');wait("!!document.querySelector('.turn-sheet [aria-current=true]')")
            assert evaluate("document.querySelectorAll('.turn-list [role=button]').length===17")
            screenshot('long-showcases/'+client+'-turns.png');command('press','Escape')
        else:assert evaluate("!!document.querySelector('nav[aria-label=轮次] [aria-current=true]')")
        desktop('settings');command('find','role','button','click','--name','外观','--exact');command('focus','[data-section=theme] button[aria-label=深色]');command('press','Enter');wait("document.documentElement.dataset.theme==='dark'")
        command('set','viewport','390' if phone else '1024','568' if phone else '600')
        if phone:mobile('tasks')
        else:desktop('tasks')
        no_overflow();screenshot('long-showcases/'+client+'-dark-short.png')
        desktop('settings');command('find','role','button','click','--name','外观','--exact');command('focus','[data-section=theme] button[aria-label=浅色]');command('press','Enter');wait("document.documentElement.dataset.theme==='light'")
        command('press','Escape');wait("!document.querySelector('[data-settings-dialog]')")
        command('set','viewport','390' if phone else '1440','844' if phone else '900')
        if phone:mobile('tasks')
        else:desktop('tasks')
        # Replace disposable examples with the recorded transcripts, retaining the edited draft.
        evaluate("sessionStorage.setItem('verification-pre-rebuild',localStorage.getItem('team-harness.demo.v1'));true")
        if phone:
            click('主导航')
            wait("!!document.querySelector('.mask.is-open .drawer') && document.querySelector('.drawer').getAnimations({subtree:true}).every(a=>a.playState==='finished')")
        command('click','[data-testid=reference-rebuild]')
        wait(store+".recordedCatalog==='manus-long-v1'")
        assert evaluate(store+".tasks.some(t=>t.id==='example-login-project-17')"), 'the history with an unsent user draft is retained'
        if phone:command('press','Escape')
        for key,label,count in [('family','亲子应用',4),('login','登录排障',4),('release','产品发布',3),('business','经营复盘',3),('knowledge','知识库选型',4)]:
            if phone:
                click('主导航')
                wait("!!document.querySelector('.mask.is-open .drawer') && document.querySelector('.drawer').getAnimations({subtree:true}).every(a=>a.playState==='finished')")
            root='example-manus-long-'+key
            command('click','[data-recent-conversation-id='+root+']')
            wait("!!document.querySelector('[data-turn-id="+root+'-'+str(count)+"]')")
            assert evaluate(store+".tasks.filter(t=>t.id.startsWith('"+root+"')).length==="+str(count))
            assert evaluate("document.querySelectorAll('[data-testid=turn-completion]').length<=1")
            if key=='release':
                assert evaluate("""(()=>{const h=document.querySelector('[data-turn-id=example-manus-long-release] [data-testid=ai-answer] h1');return h&&getComputedStyle(h).fontSize==='30px'})()"""), 'first-level captured headings use the recovered 1.875em rule on both clients'
            if key=='login':
                if phone:
                    conversation_tool(command,evaluate,wait,'轮次')
                    command('click','.turn-list [role=button]:nth-child(2)')
                else:
                    command('focus','nav[aria-label=轮次] [aria-current=true]')
                    command('press','Home');command('press','ArrowDown');command('press','Enter');command('press','Escape')
                wait("!!document.querySelector('[data-turn-id=example-manus-long-login-2] .md-code-block, [data-turn-id=example-manus-long-login-2] .md-code')")
                assert evaluate("""(()=>{const card=document.querySelector('[data-turn-id=example-manus-long-login-2] .md-code-block, [data-turn-id=example-manus-long-login-2] .md-code');return !!card&&card.textContent.includes('text')&&card.textContent.includes('授权服务器')&&!!card.querySelector('button[aria-label=复制代码]')})()"""), 'the observed code language, source and copy control appear together in the code block'
                assert evaluate("document.querySelector('[data-turn-id=example-manus-long-login-2] blockquote')?.textContent.includes('身份提供商已经完成登录，并同意授权')"), 'the observed explanatory quote retains its quote presentation'
                assert evaluate("""(()=>{const answer=document.querySelector('[data-turn-id=example-manus-long-login-2] [data-testid=ai-answer]'),quote=answer?.querySelector('blockquote'),p=quote?.querySelector('p');if(!quote||!p)return false;const s=getComputedStyle(quote),r=quote.getBoundingClientRect(),a=answer.getBoundingClientRect();return parseFloat(s.borderLeftWidth)===3&&Math.abs(r.left-a.left)<1&&getComputedStyle(p).color===s.color})()"""), 'the quote aligns with the answer and uses the observed border and muted text'
        assert evaluate(store+".tasks.find(t=>t.id==='example-manus-long-family-3').status==='failed'")
        assert evaluate(store+".tasks.find(t=>t.id==='example-manus-long-family-4').recoveryOf==='example-manus-long-family-3'")
        assert evaluate(store+".tasks.find(t=>t.id==='example-manus-long-knowledge').answer.includes('先不急着比较产品')")
        assert evaluate(store+".tasks.some(t=>t.id==='example-login-project-17')")
        assert evaluate("""(()=>{const h=document.querySelector('[data-turn-id=example-manus-long-knowledge] [data-testid=ai-answer] h2');return h&&getComputedStyle(h).fontSize==='24px'})()"""), 'the captured answer heading follows Manus at 1.5 times the 16px message text'
        if not phone:
            assert evaluate("""(()=>{const h=document.querySelector('[data-turn-id=example-manus-long-knowledge] [data-testid=ai-answer] h2'),list=h?.nextElementSibling;if(!list||list.tagName!=='OL')return false;const gap=list.getBoundingClientRect().top-h.getBoundingClientRect().bottom;return Math.abs(gap-1)<1&&getComputedStyle(list).paddingTop==='0px'})()"""), 'the heading and following list use the observed one-pixel separation'
        assert evaluate("""(()=>{const a=document.querySelector('[data-turn-id=example-manus-long-knowledge] [data-testid=ai-answer]'),h=a?.querySelector('h2+ol>li strong'),item=a?.querySelector('h2+ol>li>ol>li');if(!h||!item)return false;const r=document.createRange();r.selectNodeContents(item);const gap=r.getBoundingClientRect().top-h.getBoundingClientRect().top;return gap>=32&&gap<=40})()"""), 'the captured nested list keeps the observed question-to-option spacing'
        assert evaluate("""(()=>{const a=document.querySelector('[data-turn-id=example-manus-long-knowledge] [data-testid=ai-answer]'),headings=[...a.querySelectorAll('h2')].slice(0,4);return headings.length===4&&headings.every((h,i)=>{const list=h.nextElementSibling;return list?.tagName==='OL'&&list.querySelectorAll(':scope>li').length===[5,4,3,4][i]&&[...list.querySelectorAll(':scope>li')].every(li=>li.querySelector(':scope>ol')||li.textContent.includes('你们目前使用哪些工具'))})})()"""), 'the full captured questionnaire keeps each numbered question and its nested options'
        command('reload');wait("!!document.querySelector('[data-turn-id=example-manus-long-knowledge-4]')")
        assert evaluate(store+".tasks.filter(t=>t.id.startsWith('example-manus-long-knowledge')).length===4")
        no_overflow();screenshot('long-showcases/'+client+'-recorded-knowledge.png')
        check(client+' five rebuilt Manus histories preserve recorded prompts, replies, failure/recovery and drafted history after reload')
        check(client+' five long histories: discovery, combined filters, chapters, sources, actual CSV sorting/table, report, fixed article diff, review, failed retry and stopped continuation with retained draft')
        # Only the isolated test browser is restored, so the next client can exercise the old fixture.
        evaluate("localStorage.setItem('team-harness.demo.v1',sessionStorage.getItem('verification-pre-rebuild'));sessionStorage.removeItem('verification-pre-rebuild');true")
        command('reload')
