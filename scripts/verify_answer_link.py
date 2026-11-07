"""Reply link cards preserve their recorded type and only mutate mock states."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_answer_link(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','链接卡组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task=evaluate(f'{STORE}.tasks[0].id')
        evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.contentStream={schema:1,items:[{id:'answer-links',type:'answer'}]};task.answer.contents={schema:1,blocks:[{id:'before',type:'text',value:'开始'},...[
         {kind:'web',title:'普通链接',url:'https://example.com/web',simulated:true},
         {kind:'sandbox',title:'临时网站',url:'https://example.com/temp',status:'sleep',simulated:true},
         {kind:'space',title:'空间网站',url:'https://example.com/space',status:'visible',simulated:true},
         {kind:'deploy',title:'部署网站',url:'https://example.com/deploy',status:'unpublished',visibility:'invisible',editable:true,simulated:true},
         {kind:'space',title:'审核中网站',url:'https://example.com/pending',status:'visible',published:true,auditStatus:'pending',simulated:true}
        ].map((link,index)=>({id:'link-'+index,type:'link',link})),{id:'after',type:'text',value:'结束'}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE))
        command('reload');turn='[data-turn-id='+json.dumps(task)+']';cards=turn+' [data-answer-link]'
        wait('document.querySelectorAll('+json.dumps(cards)+').length===5')
        assert evaluate('[...document.querySelectorAll('+json.dumps(cards)+')].map(node=>node.dataset.answerLink).join(",")==="web,sandbox,space,deploy,space"'),'link types retain their recorded order'
        assert evaluate('document.querySelector('+json.dumps(turn+' [data-answer-link=web] a')+').href==="https://example.com/web"'),'the ordinary link uses its explicit address'
        assert evaluate('[...document.querySelectorAll('+json.dumps(cards)+')].every(node=>node.textContent.includes("本地模拟"))'),'simulated link states are labelled'
        sandbox=turn+' [data-answer-link=sandbox]';space=turn+' [data-answer-block-id="link-2"] [data-answer-link=space]';deploy=turn+' [data-answer-link=deploy]'
        all_files=turn+' [data-testid=answer-all-files]';command('scrollintoview',all_files);command('click',all_files)
        library='[data-testid=task-files-dialog] [data-testid=conversation-file-library]';wait('document.querySelectorAll('+json.dumps(library+' [data-reply-link]')+').length===5')
        command('click',library+' [data-file-kind=link]')
        assert evaluate('document.querySelectorAll('+json.dumps(library+' [data-file-group="unknown"] [data-reply-link]')+').length===5'),'recorded links appear in the link category without invented dates'
        assert evaluate('document.querySelector('+json.dumps(library+' [data-reply-link="link-1"] [data-link-badge="answerLinkBadgeSleeping"]')+')?.textContent.includes("休眠中") && document.querySelector('+json.dumps(library+' [data-reply-link="link-4"] [data-link-badge="answerLinkBadgePending"]')+')?.textContent.includes("审核中 · 本地模拟")'),'the file list displays recorded link states and marks the simulation'
        assert evaluate('!document.querySelector('+json.dumps(library+' [data-reply-link="link-0"] [data-link-badge]')+') && !document.querySelector('+json.dumps(library+' [data-reply-link="link-3"] [data-link-badge]')+')'),'ordinary and unpublished links do not acquire invented status badges'
        pending=library+' [data-file-link-row="link-4"]';command('scrollintoview',pending+' summary');command('click',pending+' summary')
        wait('document.querySelector('+json.dumps(pending+' details')+')?.open')
        assert evaluate('!document.querySelector('+json.dumps(pending+' [data-link-private]')+')'),'pending review cannot be made private'
        command('press','Escape');wait('!document.querySelector('+json.dumps(pending+' details')+').open && document.activeElement===document.querySelector('+json.dumps(pending+' summary')+')')
        temporary=library+' [data-file-link-row="link-1"]';command('scrollintoview',temporary+' summary');command('click',temporary+' summary')
        wait('document.querySelector('+json.dumps(temporary+' [data-link-primary]')+')?.getBoundingClientRect().width>0')
        command('click',temporary+' [data-link-primary]');wait('!!document.querySelector('+json.dumps(temporary+' [data-link-badge="answerLinkBadgeTemporary"]')+')')
        space_row=library+' [data-file-link-row="link-2"]';command('scrollintoview',space_row+' summary');command('click',space_row+' summary');command('click',space_row+' [data-link-private]')
        wait("!!document.querySelector('[role=dialog] [data-file-link-confirm]')");command('press','Escape');wait("!document.querySelector('[role=dialog] [data-file-link-confirm]')")
        assert evaluate('!!document.querySelector('+json.dumps(space_row+' [data-link-badge="answerLinkBadgePublic"]')+')'),'cancelling the nested confirmation preserves the recorded state'
        command('click',space_row+' summary');command('click',space_row+' [data-link-private]');wait("!!document.querySelector('[data-file-link-confirm]')");command('click','[data-file-link-confirm]')
        wait('!!document.querySelector('+json.dumps(space_row+' [data-link-badge="answerLinkBadgeUnavailable"]')+')')
        command('click',space_row+' summary');command('click',space_row+' [data-link-primary]');wait('!!document.querySelector('+json.dumps(space_row+' [data-link-badge="answerLinkBadgePublic"]')+')')
        recorded_link=library+' [data-reply-link="link-3"]';command('scrollintoview',recorded_link);command('click',recorded_link)
        workspace='[data-testid=workspace-answer-link]';wait('!document.querySelector('+json.dumps(library)+') && document.querySelector('+json.dumps(workspace)+')?.textContent.includes("部署网站")')
        assert evaluate('document.querySelector('+json.dumps(workspace)+').textContent.includes("https://example.com/deploy")'),'the file row opens the exact reply block'
        command('press','Escape');wait('!document.querySelector('+json.dumps(workspace)+')')
        wait('document.activeElement===document.querySelector('+json.dumps(all_files)+')')
        trigger=deploy+' [data-answer-link-open]';command('scrollintoview',trigger);command('focus',trigger);command('press','Enter')
        workspace='[data-testid=workspace-answer-link]';wait('document.querySelector('+json.dumps(workspace)+')?.textContent.includes("部署网站")')
        assert evaluate('document.querySelector('+json.dumps(workspace)+').textContent.includes("未记录网页内容") && !document.querySelector('+json.dumps(workspace+' iframe')+')'),'missing page content is not presented as a live preview'
        assert evaluate('!!document.querySelector("[data-testid=resource-tabs] [role=tab][aria-selected=true]")'),'the link has its own workspace tab'
        command('press','Escape');wait('!document.querySelector('+json.dumps(workspace)+')')
        wait('document.activeElement===document.querySelector('+json.dumps(trigger)+')')
        wait('document.querySelector('+json.dumps(sandbox)+').dataset.linkStatus==="active"')
        command('fill','[data-primary-editor=true]','原有草稿');command('scrollintoview',sandbox+' button');command('click',sandbox+' button')
        wait("document.querySelector('[data-primary-editor=true]').dataset.editorSource.includes('原有草稿') && document.querySelector('[data-primary-editor=true]').dataset.editorSource.includes('转为永久网站')")
        command('scrollintoview',space+' summary');command('focus',space+' summary');command('press','Enter');wait('document.querySelector('+json.dumps(space+' details')+').open')
        command('press','Escape');wait('!document.querySelector('+json.dumps(space+' details')+').open && document.activeElement===document.querySelector('+json.dumps(space+' summary')+')')
        command('click',space+' summary');command('click',space+' details button')
        wait("!!document.querySelector('[role=dialog] [data-answer-link-confirm]')");command('press','Escape');wait("!document.querySelector('[role=dialog] [data-answer-link-confirm]')")
        assert evaluate('document.querySelector('+json.dumps(space)+').dataset.linkStatus==="visible"'),'cancelling does not change the recorded state'
        command('click',space+' summary');command('click',space+' details button');wait("!!document.querySelector('[data-answer-link-confirm]')");command('click','[data-answer-link-confirm]')
        wait('document.querySelector('+json.dumps(space)+').dataset.linkStatus==="invisible"')
        command('scrollintoview',deploy+' .th-answer-link-footer button');command('click',deploy+' .th-answer-link-footer button')
        wait('document.querySelector('+json.dumps(deploy)+').dataset.linkStatus==="published"')
        command('click',deploy+' .th-answer-link-footer button');wait('document.querySelector('+json.dumps(deploy+' a')+')?.href==="https://example.com/deploy"')
        edit=deploy+' [data-answer-link-edit]';wait('!!document.querySelector('+json.dumps(edit)+')')
        assert evaluate('document.querySelector('+json.dumps(edit)+').textContent.includes("编辑") && document.querySelector('+json.dumps(deploy)+').dataset.linkEditing==="false"'),'a published slides deployment offers local edit mode'
        command('click',edit);wait('document.querySelector('+json.dumps(deploy)+').dataset.linkEditing==="true" && document.querySelector('+json.dumps(edit)+').textContent.includes("退出编辑")')
        assert evaluate('document.querySelector('+json.dumps(deploy+' [data-answer-link-editing]')+')?.textContent.includes("正在编辑")'),'edit mode is explicit and local'
        command('click',edit);wait('document.querySelector('+json.dumps(deploy)+').dataset.linkEditing==="false" && document.querySelector('+json.dumps(edit)+').textContent.includes("编辑")')
        assert evaluate('document.querySelector('+json.dumps(deploy)+').textContent.includes("未记录预览图")'),'an unrecorded preview is not invented'
        no_overflow();command('reload');wait('document.querySelector('+json.dumps(space)+')?.dataset.linkStatus==="invisible"')
        assert evaluate('document.querySelector('+json.dumps(deploy)+').dataset.linkStatus==="published"'),'mock state persists on refresh'
        evaluate("""(()=>{const data=STORE;data.tasks[0].contentStream.items[0].readOnly=true;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE))
        command('reload');wait('document.querySelectorAll('+json.dumps(cards)+').length===5')
        assert evaluate('!document.querySelector('+json.dumps(space+' .th-answer-link-footer button')+') && !document.querySelector('+json.dumps(deploy+' .th-answer-link-footer button')+') && !document.querySelector('+json.dumps(space+' .th-answer-link-menu')+') && !document.querySelector('+json.dumps(deploy+' .th-answer-link-menu')+')'),'read-only answers do not expose mock mutations'
        assert evaluate('!!document.querySelector('+json.dumps(deploy+' [data-answer-link-open]')+')'),'read-only answers still permit inspecting the recorded link'
        command('scrollintoview',all_files);command('click',all_files);wait('!!document.querySelector('+json.dumps(library+' [data-file-link-row="link-2"]')+')')
        readonly_row=library+' [data-file-link-row="link-2"]';command('scrollintoview',readonly_row+' summary');command('click',readonly_row+' summary')
        assert evaluate('!document.querySelector('+json.dumps(readonly_row+' [data-link-primary]')+') && !document.querySelector('+json.dumps(readonly_row+' [data-link-private]')+')'),'read-only answer has no file-menu mutation action'
        command('click',readonly_row+' [data-link-locate]');wait('!document.querySelector('+json.dumps(library)+') && !!document.querySelector('+json.dumps(turn)+')')
        no_overflow();check(client+' answer links, file menu, mock state transitions, nested confirmation, location, draft, reload and read-only')
