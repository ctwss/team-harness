"""Exercise state selection and real components on a task-owned origin."""
import json
import threading

from expense_workbench import PRESETS, make_server
from expense_workbench_automation import reach_preset, visible_expression
from verify_helpers import is_local_resource


def verify_expense_workbench(command,evaluate,wait,screenshot,check,delivery,clients=('desktop','mobile')):
    server = make_server(delivery)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = 'http://127.0.0.1:' + str(server.server_port)
    try:
        command('set','viewport','1416','827');command('open',base+'/_checkpoint/')
        wait("document.querySelectorAll('#turn option').length===5 && !document.querySelector('[data-client=desktop]').disabled")
        assert evaluate("document.querySelector('#event').value==='accounting-question' && document.querySelector('#phase').value==='present'"), 'the waiting question is directly selectable'
        screenshot('expense-workbench/catalog.png')
        command('click','[data-client=desktop]')
        wait("location.hash.includes('/task?id=') && !!document.querySelector('[data-testid=question-card]')")
        assert evaluate("Date.now()===Number(sessionStorage.getItem('team-harness.checkpoint.clock')) && !JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks[0].contentStream.items.find(x=>x.type==='question').question.response"), 'the workbench opens the real unanswered state at its fixed clock'
        command('scrollintoview','[data-testid=question-preview]');command('click','[data-testid=question-preview]')
        wait(visible_expression('[data-testid=question-document] .th-project-code-tree'))
        assert evaluate("(()=>{const t=document.querySelector('[data-testid=question-document] .th-project-code-tree');return ['git','ts','js','json','css','document'].every(k=>t.querySelector('[data-file-kind='+k+'][aria-hidden=true]')) && [...t.querySelectorAll('[data-testid=project-code-file]')].every(x=>x.textContent.trim().length>0)})()"), 'project tree distinguishes file types without adding decorative text to accessible names'
        screenshot('expense-workbench/desktop-question-reader.png')
        command('click','[data-testid=resource-tabs] .th-resource-tab[data-active] .th-resource-tab-close')
        wait('!'+visible_expression('[data-testid=question-document]'))
        check('workbench selects the recorded waiting question and opens its desktop project reader')
        if 'mobile' in clients:
            command('open',base+'/_checkpoint/');wait("document.querySelectorAll('#turn option').length===5")
            command('select','#turn','travel');command('select','#event','receipt-example');command('select','#phase','running')
            command('set','viewport','390','844');command('click','[data-client=mobile]')
            wait("location.hash.includes('/pages/task/index?id=') && !!document.querySelector('[data-step-item-id$=\":receipt-example\"][data-job-status=running]')")
            card='[data-step-item-id$=":receipt-example"]'
            assert evaluate("Date.now()===Number(sessionStorage.getItem('team-harness.checkpoint.clock'))"), 'the new selection replaces the frozen clock'
            command('scrollintoview',card+' :is(button,uni-button)');command('click',card+' :is(button,uni-button)')
            wait("document.querySelector('[data-testid=child-detail]')?.dataset.childStatus==='running'")
            assert evaluate("!document.querySelector('[data-testid=child-detail] .th-child-result')"), 'simulated running state does not contain the final result'
            screenshot('expense-workbench/mobile-running-child.png')
        for client in clients:
            for preset in PRESETS:
                reached=reach_preset(command,evaluate,wait,base,client,preset,server.checkpoint_catalog)
                assert reached['preset']==preset['id'] and reached['client']==client
                if client=='desktop' and preset['id']=='plan-source':
                    wait("!!document.querySelector('[data-testid=question-document] [data-format=markdown] .shiki .line')")
                    assert evaluate("getComputedStyle(document.querySelector('[data-testid=question-document] [data-format=markdown] .shiki .line')).whiteSpace==='pre-wrap'"), 'the separately opened question document retains its existing source wrapping'
                if client=='desktop' and preset['id']=='plan-preview':
                    assert evaluate("(()=>{const n=document.querySelector('[data-testid=question-preview] .th-question-preview-excerpt'),h=n?.querySelector('h2');return !!h && Math.abs(h.getBoundingClientRect().top-n.getBoundingClientRect().top-15)<1})()"), 'the plan thumbnail leaves the observed top inset below its border'
                screenshot('expense-workbench/'+client+'-'+preset['id']+'.png')
                if client=='desktop' and preset['id']=='recovery-todo':
                    command('set','viewport','1392','654')
                    folder='[data-testid=project-code-folder][data-folder-name=lib]'
                    if evaluate('document.querySelector('+json.dumps(folder)+')?.getAttribute("aria-expanded")==="true"'):command('click',folder)
                    wait("document.querySelector('[data-code-file-id=todo]')?.getAttribute('aria-current')==='page' && !!document.querySelector('[data-testid=project-code-markdown-preview] h1')")
                    assert evaluate("!!document.querySelector('[data-testid=project-code-preview-toggle][aria-label=显示代码] [data-icon=codeXml][aria-hidden=true]')"), 'preview exposes the recorded code action icon and accessible label'
                    command('mouse','move','0','0')
                    screenshot('expense-workbench/desktop-todo-1392-preview.png')
                    command('click','[data-testid=project-code-preview-toggle]')
                    wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('交付范围与当前状态') && document.querySelector('[data-code-file-id=todo]')?.getAttribute('aria-current')==='page'")
                    assert evaluate("!!document.querySelector('[data-testid=project-code-preview-toggle][aria-label=显示预览] [data-icon=eye][aria-hidden=true]')"), 'source exposes the recorded preview action icon and accessible label'
                    source='[data-testid=tool-output][data-format=markdown]'
                    wait('(()=>{const n=document.querySelector('+json.dumps(source)+');return !!n?.querySelector("pre.shiki")&&n.scrollWidth>n.clientWidth+100})()')
                    assert evaluate("getComputedStyle(document.querySelector('[data-testid=tool-output] pre.shiki')).paddingTop==='15px'"), 'project source leaves the observed top inset above the first row'
                    assert evaluate("(()=>{const p=document.querySelector('[data-testid=tool-output] pre.shiki'),lines=[...p.querySelectorAll('.line')].slice(0,8),height=parseFloat(getComputedStyle(p).lineHeight);return lines.length===8&&lines.every((n,i)=>getComputedStyle(n).whiteSpace==='pre'&&n.getBoundingClientRect().height<=height+1&&(!i||Math.abs(n.getBoundingClientRect().top-lines[i-1].getBoundingClientRect().top-height)<1))})()"), 'desktop Markdown source keeps consecutive recorded lines on single visual rows'
                    assert evaluate('document.querySelector('+json.dumps(source)+').scrollLeft===0'), 'source opens at the beginning of the line'
                    command('mouse','move','0','0')
                    screenshot('expense-workbench/desktop-todo-1392-source.png')
                    command('focus',source)
                    assert evaluate('document.activeElement===document.querySelector('+json.dumps(source)+')'), 'source scroll region is keyboard focusable'
                    command('press','ArrowRight')
                    wait('document.querySelector('+json.dumps(source)+').scrollLeft>0')
                    check('desktop recorded TODO remains selected when switching preview and source at the reference viewport')
                check(client+' automatic preset reaches '+preset['id']+' with matching identities')
        if 'desktop' in clients:
            preset=next(item for item in PRESETS if item['id']=='plan-preview')
            for view,position in (('preview','bottom'),('source','60')):
                reached=reach_preset(command,evaluate,wait,base,'desktop',preset,server.checkpoint_catalog,'plan',view,position)
                assert reached['event']=='accounting-question' and reached['attempt']==1 and reached['fileId']=='plan' and reached['fileView']==view and reached['fileScroll']==(int(position) if position.isdecimal() else position) and 'artifactId' not in reached
                assert evaluate("document.activeElement?.matches('[data-resource-scroll]') && document.querySelector('[data-testid=question-document] [data-code-file-id=plan]')?.getAttribute('aria-current')==='page'")
                assert evaluate("!!document.querySelector("+json.dumps('[data-testid=question-document] '+('[data-testid=project-code-markdown-preview]' if view=='preview' else '[data-testid=tool-output]'))+")")
                screenshot('expense-workbench/desktop-initial-plan-'+view+'-'+position+'.png')
                reader='[data-testid=question-document] .th-project-code-file'
                saved=evaluate('document.querySelector('+json.dumps(reader)+').scrollTop')
                command('reload');wait("!!document.querySelector('[data-testid=question-preview]')")
                command('scrollintoview','[data-testid=question-preview]');command('click','[data-testid=question-preview]')
                wait("!!document.querySelector('[data-testid=question-document] [data-testid=project-code-markdown-preview]')")
                if view=='source':
                    command('scroll','down','120','--selector',reader)
                    wait('document.querySelector('+json.dumps(reader)+')?.scrollTop>100')
                    preview_saved=evaluate('document.querySelector('+json.dumps(reader)+').scrollTop')
                    command('click','[data-testid=question-document] [data-testid=project-code-preview-toggle]')
                wait('Math.abs(document.querySelector('+json.dumps(reader)+')?.scrollTop-'+str(saved)+')<2')
                if view=='source':
                    command('click','[data-testid=question-document] [data-testid=project-code-preview-toggle]')
                    wait('Math.abs(document.querySelector('+json.dumps(reader)+')?.scrollTop-'+str(preview_saved)+')<2')
                    command('click','[data-testid=question-document] [data-testid=project-code-preview-toggle]')
                    wait('Math.abs(document.querySelector('+json.dumps(reader)+')?.scrollTop-'+str(saved)+')<2')
                assert evaluate("document.querySelector('[data-testid=question-document] [data-code-file-id=plan]')?.getAttribute('aria-current')==='page'"), 'refresh restores the original question file and its reading position'
            try:reach_preset(command,evaluate,wait,base,'desktop',preset,server.checkpoint_catalog,'todo')
            except ValueError as error:assert 'absent from the selected question' in str(error)
            else:raise AssertionError('a later artifact file must not be opened in the initial question')
            check('desktop question workbench restores its recorded plan view and position and rejects later artifact files')
            for preset_id,expanded,focus in (('child-running','assignment','assignment'),('child-succeeded','both','activity'),('child-succeeded','none','assignment')):
                preset=next(item for item in PRESETS if item['id']==preset_id)
                reached=reach_preset(command,evaluate,wait,base,'desktop',preset,server.checkpoint_catalog,child_expand=expanded,child_focus=focus)
                assert reached['childExpand']==expanded and reached['childFocus']==focus
                assert evaluate("document.querySelector('[data-child-assignment-toggle]').getAttribute('aria-expanded')==="+json.dumps('true' if expanded in ('assignment','both') else 'false'))
                assert evaluate("document.querySelector('.th-child-steps').open==="+str(expanded in ('activity','both')).lower())
                assert evaluate("document.activeElement.matches("+json.dumps('[data-child-assignment-toggle]' if focus=='assignment' else '.th-child-steps > summary')+")")
                screenshot('expense-workbench/desktop-'+preset_id+'-'+expanded+'.png')
            check('desktop child workbench restores expansion and focus using the selected job identity')
            for preset_id,panel,version in (('recovery-preview','settings',3),('recovery-version2','database',2)):
                preset=next(item for item in PRESETS if item['id']==preset_id)
                reached=reach_preset(command,evaluate,wait,base,'desktop',preset,server.checkpoint_catalog,project_panel=panel)
                assert reached['projectPanel']==panel and evaluate("document.querySelector('[data-resource-tab][aria-selected=true] small')?.textContent==='v"+str(version)+"'")
                if panel=='settings':
                    assert evaluate("(()=>{const n=document.querySelector('[data-testid=project-admin]');return n.textContent.includes('高级')&&n.textContent.includes('项目操作')&&!!n.querySelector('[data-project-copy]')&&n.textContent.includes('发布移动应用')})()"), 'settings expose advanced and project operation blocks'
                    command('click','[data-project-copy]');wait("document.querySelector('[data-project-copy-status]')?.textContent.includes('已创建本地模拟副本')")
                if panel=='database':
                    assert evaluate("(()=>{const n=document.querySelector('[data-testid=project-admin]');return n.querySelectorAll('[data-db-table]').length===2&&n.textContent.includes('Manus Auth')&&!!n.querySelector('[data-project-db-settings]')})()"), 'database exposes users and Manus Auth tables with a settings action'
                screenshot('expense-workbench/desktop-v'+str(version)+'-'+panel+'.png')
            check('desktop workbench restores version-bound simulated project panels')
            for preset_id,version in (('recovery-preview',1),('recovery-preview',3),('recovery-version2',2),('recovery-version2',3)):
                preset=next(item for item in PRESETS if item['id']==preset_id)
                reached=reach_preset(command,evaluate,wait,base,'desktop',preset,server.checkpoint_catalog,project_panel='history',history_version=version)
                assert reached['historyVersion']==version and evaluate("document.querySelector('[data-testid=version-expense-thumbnail]')?.dataset.artifactId==="+json.dumps(reached['historyArtifactId']))
                if version==3:assert evaluate("document.querySelector('[role=dialog][aria-label=版本历史] [data-version-id]').textContent.includes('790d4fa') && !!document.querySelector('[role=dialog][aria-label=版本历史] [data-commit-meta]')"), 'the recorded history exposes the official commit hash and metadata'
                screenshot('expense-workbench/desktop-'+preset_id+'-history-v'+str(version)+'.png')
            check('desktop workbench restores the selected history version without changing the open artifact')
            for preset_id,file_id,view,position in (('recovery-preview','todo','preview','bottom'),('recovery-preview','todo','preview','60'),('recovery-version2','policy','source','top')):
                preset=next(item for item in PRESETS if item['id']==preset_id)
                injected=False
                def evaluate_with_other_family(expression):
                    nonlocal injected
                    result=evaluate(expression)
                    if preset_id=='recovery-version2' and not injected and "t?.status==='succeeded'" in expression:
                        evaluate("(()=>{const d=JSON.parse(localStorage.getItem('team-harness.demo.v1')),a=d.artifacts.find(x=>x.version===2),f=a.projectCode.files.find(x=>x.id==='policy');a.projectCode.files.push({...f,id:'policy-test-only',path:'lib/isolated-test-policy.ts',content:f.content+'\\n// 仅隔离测试',notice:'仅隔离测试',embeddedNotice:'仅隔离测试'});d.artifacts.unshift({...a,id:'unrelated-version-2',taskId:'unrelated-task',version:99});localStorage.setItem('team-harness.demo.v1',JSON.stringify(d))})()")
                        injected=True
                        command('reload')
                        wait('!!document.querySelector('+json.dumps('[data-preview-open='+json.dumps(result)+']')+')')
                    return result
                reached=reach_preset(command,evaluate_with_other_family,wait,base,'desktop',preset,server.checkpoint_catalog,file_id,view,position)
                assert reached['fileId']==file_id and reached['fileView']==view and reached['fileScroll']==(int(position) if position.isdecimal() else position) and reached['artifactId']
                if preset_id=='recovery-version2':assert injected and reached['artifactId']!='unrelated-version-2'
                screenshot('expense-workbench/desktop-file-'+file_id+'-'+position+'.png')
                if preset_id=='recovery-version2':
                    command('set','viewport','1024','600')
                    source='[data-testid=tool-output]'
                    wait('(()=>{const n=document.querySelector('+json.dumps(source)+');return !!n?.querySelector("pre.shiki") && n.scrollWidth>n.clientWidth+50})()')
                    command('focus',source)
                    assert evaluate('document.activeElement===document.querySelector('+json.dumps(source)+')'), 'project TypeScript source must offer a keyboard-focusable scroll region'
                    command('press','ArrowRight');wait('document.querySelector('+json.dumps(source)+').scrollLeft>0')
                    settle="""(async()=>{const n=document.querySelector("""+json.dumps(source)+""");let previous=-1,stable=0;for(let i=0;i<180;i++){await new Promise(requestAnimationFrame);const current=n.scrollLeft;stable=Math.abs(current-previous)<.1?stable+1:0;if(stable>=5)return current;previous=current}throw new Error('horizontal scrolling did not settle')})()"""
                    saved=evaluate(settle)
                    assert saved>0, 'keyboard navigation must reach a nonzero source position'
                    alternate='[data-code-file-id=policy-test-only]'
                    command('scrollintoview',alternate);command('click',alternate)
                    wait('document.querySelector('+json.dumps(alternate)+')?.getAttribute("aria-current")==="page" && document.querySelector('+json.dumps(source)+')?.textContent.includes("仅隔离测试") && document.querySelector('+json.dumps(source)+').scrollLeft===0')
                    command('focus',source);command('press','ArrowRight');command('press','ArrowRight');command('press','ArrowRight')
                    wait('document.querySelector('+json.dumps(source)+').scrollLeft>0')
                    other=evaluate(settle)
                    assert other>saved+5, 'independent source files must exercise distinct horizontal positions'
                    command('scrollintoview','[data-code-file-id=policy]');command('click','[data-code-file-id=policy]')
                    wait('document.querySelector("[data-code-file-id=policy]")?.getAttribute("aria-current")==="page" && Math.abs(document.querySelector('+json.dumps(source)+').scrollLeft-'+str(saved)+')<2')
                    command('scrollintoview',alternate);command('click',alternate)
                    wait('document.querySelector('+json.dumps(alternate)+')?.getAttribute("aria-current")==="page" && Math.abs(document.querySelector('+json.dumps(source)+').scrollLeft-'+str(other)+')<2')
                    command('scrollintoview','[data-code-file-id=plan]');command('click','[data-code-file-id=plan]')
                    wait("document.querySelector('[data-code-file-id=plan]')?.getAttribute('aria-current')==='page'")
                    command('scrollintoview','[data-code-file-id=policy]');command('click','[data-code-file-id=policy]')
                    wait('document.querySelector("[data-code-file-id=policy]")?.getAttribute("aria-current")==="page" && !!document.querySelector('+json.dumps(source)+'+" pre.shiki") && Math.abs(document.querySelector('+json.dumps(source)+').scrollLeft-'+str(saved)+')<2')
                    check('desktop project TypeScript sources preserve independent keyboard scroll positions across same-type and Markdown file switches')
            preset=next(item for item in PRESETS if item['id']=='recovery-preview')
            try:reach_preset(command,evaluate,wait,base,'desktop',preset,server.checkpoint_catalog,'todo','source','1000000')
            except ValueError as error:assert 'scroll position is unreachable' in str(error)
            else:raise AssertionError('an unreachable reading offset must fail')
            preset=next(item for item in PRESETS if item['id']=='recovery-version2')
            try:reach_preset(command,evaluate,wait,base,'desktop',preset,server.checkpoint_catalog,'todo')
            except ValueError as error:assert 'unavailable in the selected artifact version' in str(error)
            else:raise AssertionError('a file from a later version must not be opened')
            check('desktop workbench selects recorded files and reading positions and rejects a file unavailable in the chosen version')
            preset=next(item for item in PRESETS if item['id']=='travel-tool-detail')
            reached=reach_preset(command,evaluate,wait,base,'desktop',preset,server.checkpoint_catalog)
            task=reached['taskId']
            evaluate("(()=>{const d=JSON.parse(localStorage.getItem('team-harness.demo.v1')),t=d.tasks.find(x=>x.id==="+json.dumps(task)+"),e=t.contentStream.items.find(x=>x.id==="+json.dumps(task+':1:travel-1')+"),w=e.observedActions[0].detail.workspace,f=w.files.find(x=>x.id==='policy');w.files.push({...f,id:'same-text',path:'same-text.txt',language:'text'});w.tree.push({name:'same-text.txt',folder:false});e.observedActions.push({...structuredClone(e.observedActions[0]),title:'隔离测试：另一条工具记录'});localStorage.setItem('team-harness.demo.v1',JSON.stringify(d))})()")
            command('reload')
            turn='[data-turn-id='+json.dumps(task)+']';progress=turn+' [data-testid=progress-toggle]'
            wait('!!document.querySelector('+json.dumps(turn)+')')
            if evaluate('!!document.querySelector('+json.dumps(progress)+') && document.querySelector('+json.dumps(progress)+').getAttribute("aria-expanded")!=="true"'):
                command('scrollintoview',progress);command('click',progress)
            summary=turn+' [data-step-item-id='+json.dumps(task+':1:travel-1')+']';toggle=summary+' [data-testid=recorded-summary-toggle]'
            wait('!!document.querySelector('+json.dumps(toggle)+')')
            if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")!=="true"'):
                command('scrollintoview',toggle);command('click',toggle)
            actions=summary+' [data-testid=recorded-action]:is(button,[role=button])'
            wait('document.querySelectorAll('+json.dumps(actions)+').length===2')
            first=summary+' button[data-testid=recorded-action]:nth-of-type(2)';second=summary+' button[data-testid=recorded-action]:nth-of-type(3)'
            command('scrollintoview',first);command('click',first)
            wait("!!document.querySelector('[data-testid=project-code-file][data-code-file-id=plan]')")
            wait("!!document.querySelector('[data-testid=tool-output] .shiki')")
            evaluate("""(()=>{const target=document.querySelector('[data-code-file-id=same-text]');window.__highlightSwitchObserver=new MutationObserver(()=>{if(target.getAttribute('aria-current')==='page'){window.__highlightSwitchClean=!document.querySelector('[data-testid=tool-output] .shiki');window.__highlightSwitchObserver.disconnect()}});window.__highlightSwitchObserver.observe(document.querySelector('[data-testid=tool-detail]'),{attributes:true,childList:true,subtree:true})})()""")
            command('scrollintoview','[data-code-file-id=same-text]');command('click','[data-code-file-id=same-text]')
            wait("typeof window.__highlightSwitchClean==='boolean'")
            assert evaluate("window.__highlightSwitchClean"), 'same-content files with different languages must not retain the previous syntax highlighting'
            evaluate("delete window.__highlightSwitchObserver;delete window.__highlightSwitchClean")
            wait("document.querySelector('[data-code-file-id=same-text]')?.getAttribute('aria-current')==='page' && !document.querySelector('[data-testid=tool-output] .shiki')")
            command('scrollintoview','[data-code-file-id=plan]');command('click','[data-code-file-id=plan]')
            command('click','[data-testid=project-code-preview-toggle]')
            wait("document.querySelector('[data-testid=tool-output]')?.dataset.format==='markdown'")
            evaluate("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>new Promise(resolve=>window.__resolveOldToolCopy=resolve)}});true")
            command('click','[data-testid=project-code-copy]');wait("typeof window.__resolveOldToolCopy==='function'")
            command('scrollintoview',second);command('click',second)
            wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('MONTHLY_BUDGET_CENTS')")
            assert evaluate("document.querySelector('[data-code-file-id=plan]')?.getAttribute('aria-current')!=='page'")
            evaluate("window.__resolveOldToolCopy();delete window.__resolveOldToolCopy;delete navigator.clipboard;true")
            evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
            assert evaluate("document.querySelector('[data-testid=project-code-copy]')?.getAttribute('aria-label')==='复制文件内容'"), 'a previous tool event cannot update the current copy status'
            check('desktop project file highlighting uses the selected language; distinct tool events do not inherit file selection, source mode or delayed copy feedback')
            wait("JSON.parse(sessionStorage.getItem('team-harness.project-scroll.desktop.v1')||'[]').length>0")
            wait("JSON.parse(sessionStorage.getItem('team-harness.chat-reading.desktop.v1')||'[]').length>0")
            command('click','button[aria-label=设置]')
            wait("!!document.querySelector('[data-settings-dialog]')")
            command('find','role','button','click','--name','演示数据','--exact')
            command('click','[data-setting-target=reset] button')
            wait("document.querySelectorAll('[role=dialog]').length>=2")
            command('find','role','button','click','--name','确认','--exact')
            wait("location.hash==='#/overview' && !document.querySelector('[role=dialog]')")
            evaluate("new Promise(resolve=>setTimeout(resolve,250))")
            assert evaluate("JSON.parse(sessionStorage.getItem('team-harness.project-scroll.desktop.v1')||'[]').length===0"), 'reset must discard saved positions along with the demo data'
            assert evaluate("JSON.parse(sessionStorage.getItem('team-harness.chat-reading.desktop.v1')||'[]').length===0"), 'reset must discard saved conversation anchors along with the demo data'
            check('desktop demo reset clears saved project and conversation reading positions')
        requests=command('network','requests').get('requests',[])
        unexpected=[{'url':item['url'].split('?',1)[0].split('#',1)[0],'status':item.get('status',0)} for item in requests if not is_local_resource(item['url'],base) or item.get('status',0)>=400]
        assert not unexpected, 'the isolated workbench must not make external or failing requests: '+repr(unexpected)
        assert not command('errors').get('errors') and not [item for item in command('console').get('messages',[]) if item.get('type')=='error']
        check('workbench completed without external or failed requests')
    finally:
        server.shutdown()
        server.server_close()
