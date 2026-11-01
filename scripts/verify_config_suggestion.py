"""Configuration proposal choices and instruction diffs are local mock state."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_config_suggestion(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client,width,height in (('desktop','1440','900'),('mobile-wide','390','844'),('mobile','320','740')):
        command('set','viewport',width,height)
        reset_desktop(desktop,click,wait)
        if client!='desktop':mobile()
        command('fill','[data-primary-editor=true]','本地配置建议测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        def config(ident,owner=True):
            return {'id':ident,'type':'config-suggestion','proposalId':'proposal-'+ident,'sessionType':'project','owner':owner,'status':'pending','scope':'task','connectors':[{'uid':'connected','name':'模拟文档连接器','suggestion':'enable','installed':True,'canToggle':True,'selected':True,'accounts':[{'id':'a','name':'账号 A','selected':True},{'id':'b','name':'账号 B','selected':False}]},{'uid':'missing','name':'未连接的服务','suggestion':'disable','installed':False,'canToggle':True,'selected':False,'accounts':[]}],'changes':[{'id':'create','kind':'create','name':'本地配置','selected':True},{'id':'delete','kind':'delete','name':'旧配置','selected':False}],'instruction':{'summary':'查看项目指令变化','before':'旧指令','after':'新指令'}}
        retry=config('retry');retry['error']='本地模拟提交失败'
        failed=config('failed');failed.update(status='skipped',error='本地模拟操作失败')
        recorded_file={'id':'config-project-file','name':'项目材料.md','type':'text/markdown','size':24,'excerpt':'配置建议中的本地材料'}
        project_files=[{'id':'available','name':'项目材料.md','action':'create','fileId':recorded_file['id']},{'id':'missing','name':'未保留的文件.md','action':'remove','fileId':'missing-file'},{'id':'wrong-name','name':'名称不符.md','action':'update','fileId':recorded_file['id']}]
        project_links=[{'id':'unavailable-link','title':'未记录链接','action':'remove'},{'id':'available-link','title':'参考链接','action':'create','url':'https://example.test/reference'}]
        live=config('live');live['projectFiles']=project_files;live['projectLinks']=project_links
        single=config('single');single['changes']=[];del single['instruction']
        project_only=config('project-only');project_only['connectors']=[];project_only['changes']=[]
        changes_only=config('changes-only');changes_only['connectors']=[];del changes_only['instruction']
        single_change=config('single-change');single_change['connectors']=[];single_change['changes']=[{'id':'only','kind':'create','name':'唯一变更','selected':False}];del single_change['instruction']
        reference=config('reference');source=config('source-config');source['proposalId']=reference['proposalId'];source['connectors'][0]['name']='来源新修订';source['projectFiles']=project_files;source['projectLinks']=project_links
        reference['reference']={'sourceTaskId':'simulated-source','sourceAttempt':1,'sourceEventId':'source-config','sourceRevision':2,'update':{'sourceEventId':'source-config','revision':3,'event':source},'receipt':{'submissionId':'rejected-1','sourceTaskId':'simulated-source','sourceAttempt':1,'sourceEventId':'source-config','revision':2,'status':'rejected','command':{'kind':'skip'},'error':'模拟来源拒绝'}}
        shift=config('scope-shift');shift_source=config('shift-source');shift_source['proposalId']=shift['proposalId']
        shift['reference']={'sourceTaskId':'simulated-source','sourceAttempt':1,'sourceEventId':'shift-source','sourceRevision':2,'update':{'sourceEventId':'shift-source','revision':3,'event':shift_source}}
        events=[{'id':'config-project-resource','type':'resource','file':recorded_file},live,single,project_only,changes_only,single_change,config('readonly',False),config('skip'),retry,failed,reference,shift,{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';card=turn+' [data-config-id=live]';readonly=turn+' [data-config-id=readonly]';skip=turn+' [data-config-id=skip]';wait('!!document.querySelector('+json.dumps(card)+')')
        disabled=evaluate('(()=>{const node=document.querySelector('+json.dumps(card+' [data-config-connector=missing]')+');return {tag:node.tagName,disabled:node.disabled,outer:node.outerHTML}})()')
        assert disabled.get('disabled') is True,'unavailable connector must be disabled: '+str(disabled)
        assert evaluate('!document.querySelector('+json.dumps(readonly+' [data-config-apply]')+')'),'non-owner must not be able to apply a proposal'
        single_card=turn+' [data-config-id=single]';project_card=turn+' [data-config-id=project-only]';changes_card=turn+' [data-config-id=changes-only]'
        assert evaluate('document.querySelector('+json.dumps(card)+').dataset.configMixed==="true" && Array.from(document.querySelectorAll('+json.dumps(card+' [data-config-group]')+')).map(node=>node.dataset.configGroup).join(",")==="connectors,changes,project" && !!document.querySelector('+json.dumps(card+' [data-config-group=connectors] .th-config-group-heading [data-config-scope]')+')'),'mixed suggestions group their categories and scope together'
        assert evaluate('document.querySelector('+json.dumps(single_card)+').dataset.configMixed==="false" && !!document.querySelector('+json.dumps(single_card+' header [data-config-scope]')+') && !document.querySelector('+json.dumps(single_card+' .th-config-group-heading')+')'),'single-connector scope belongs in the card header'
        assert evaluate('document.querySelector('+json.dumps(project_card+' header strong')+').textContent==="为此项目推荐" && document.querySelector('+json.dumps(changes_card+' header strong')+').textContent==="连接器" && Array.from(document.querySelectorAll('+json.dumps(changes_card+' [data-config-change-tag]')+')).map(node=>node.dataset.configChangeTag).join(",")==="create,delete"'),'single categories use their own heading and change tags'
        single_change_card=turn+' [data-config-id=single-change]'
        assert evaluate('!document.querySelector('+json.dumps(single_change_card+' [data-config-change]')+') && !document.querySelector('+json.dumps(readonly+' [data-config-change]')+')'),'a lone change and a read-only card do not show selection controls'
        command('scrollintoview',single_change_card+' [data-config-apply]');command('click',single_change_card+' [data-config-apply]');wait('document.querySelector('+json.dumps(single_change_card)+').dataset.configStatus==="applied"')
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='single-change').changes[0].selected"),'the lone implicit change is included when applied'
        retry_card=turn+' [data-config-id=retry]';failed_card=turn+' [data-config-id=failed]'
        assert evaluate('document.querySelector('+json.dumps(retry_card+' [role=alert]')+').textContent==="本地模拟提交失败" && !!document.querySelector('+json.dumps(retry_card+' [data-config-apply]')+')'),'a recorded pending error remains retryable'
        assert evaluate('document.querySelector('+json.dumps(failed_card)+').textContent.includes("失败（模拟）") && document.querySelector('+json.dumps(failed_card+' [role=alert]')+').textContent==="本地模拟操作失败" && !document.querySelector('+json.dumps(failed_card+' [data-config-apply]')+')'),'a terminal failed record is not shown as an ordinary skip'
        assert evaluate('document.querySelector('+json.dumps(card+' [data-config-project-file=missing]')+').disabled && document.querySelector('+json.dumps(card+' [data-config-project-file=wrong-name]')+').disabled'),'missing or mismatched files cannot open a preview'
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(card+' [data-config-project-link]')+')).map(node=>node.dataset.configProjectLink).join(",")==="unavailable-link,available-link"'),'project links keep the recorded order'
        assert evaluate('(()=>{const a=document.querySelector('+json.dumps(card+' [data-config-project-link=available-link]')+');return a.href==="https://example.test/reference"&&a.target==="_blank"&&a.rel.includes("noopener")&&a.rel.includes("noreferrer")})()'),'only recorded, safe URLs are actionable'
        file_button=card+' [data-config-project-file=available]';command('scrollintoview',file_button);command('focus',file_button);command('press','Enter')
        wait("document.querySelector('[data-testid=attachment-reader-body]')?.textContent.includes('配置建议中的本地材料')")
        command('click','[data-testid=resource-tabs] [data-active] .th-resource-tab-close');wait("!document.querySelector('[data-testid=attachment-reader-body]')")
        command('scrollintoview',retry_card+' [data-config-apply]');command('click',retry_card+' [data-config-apply]');wait('document.querySelector('+json.dumps(retry_card)+').dataset.configStatus==="applied" && !document.querySelector('+json.dumps(retry_card+' [role=alert]')+')')
        diff=card+' [data-config-diff]';modal='.th-config-dialog[role=dialog]';command('scrollintoview',diff);command('click',diff);wait('!!document.querySelector('+json.dumps(modal)+')')
        assert evaluate('document.querySelector('+json.dumps(modal)+').textContent.includes("- 旧指令") && document.querySelector('+json.dumps(modal)+').textContent.includes("+ 新指令")')
        command('click',modal+' [data-config-mode=before]');assert evaluate('document.querySelector('+json.dumps(modal+' pre')+').textContent==="旧指令"')
        command('click',modal+' [data-config-mode=after]');assert evaluate('document.querySelector('+json.dumps(modal+' pre')+').textContent==="新指令"')
        command('press','Escape');wait('!document.querySelector('+json.dumps(modal)+')');wait('document.activeElement===document.querySelector('+json.dumps(diff)+')')
        for selector in (card+' [data-config-account=b]',card+' [data-config-change=delete]'):
            command('scrollintoview',selector);command('click',selector)
        command('scrollintoview',card+' [data-config-scope]');command('select',card+' [data-config-scope]','project')
        evaluate("(()=>{const original=Storage.prototype.setItem;let fail=true;window.__restoreConfigStorage=()=>{Storage.prototype.setItem=original};Storage.prototype.setItem=function(key,value){if(fail&&key==='team-harness.demo.v1'){fail=false;throw new Error('模拟本地保存失败')}return original.call(this,key,value)};return true})()")
        command('scrollintoview',card+' [data-config-apply]');command('click',card+' [data-config-apply]')
        wait('document.querySelector('+json.dumps(card+' [role=alert]')+')?.textContent.includes("模拟选择未保存")')
        assert evaluate('document.querySelector('+json.dumps(card)+').dataset.configStatus==="pending" && document.querySelector('+json.dumps(card+' [data-config-account=b]')+').checked && document.querySelector('+json.dumps(card+' [data-config-change=delete]')+').checked && document.querySelector('+json.dumps(card+' [data-config-scope]')+').value==="project"'),'a failed local save preserves the pending proposal and its draft choices'
        evaluate('window.__restoreConfigStorage();true')
        command('scrollintoview',card+' [data-config-apply]');command('click',card+' [data-config-apply]');wait('document.querySelector('+json.dumps(card)+').dataset.configStatus==="applied"')
        command('scrollintoview',skip+' [data-config-skip]');command('click',skip+' [data-config-skip]');wait('document.querySelector('+json.dumps(skip)+').dataset.configStatus==="skipped"')
        referenced=turn+' [data-config-id=reference]'
        assert evaluate('document.querySelector('+json.dumps(referenced)+').textContent.includes("来源新修订") && document.querySelector('+json.dumps(referenced+' [role=alert]')+').textContent==="模拟来源拒绝"'),'the newest source revision and rejected receipt must appear together'
        command('scrollintoview',referenced+' [data-config-account=b]');command('click',referenced+' [data-config-account=b]')
        command('scrollintoview',referenced+' [data-config-apply]');command('click',referenced+' [data-config-apply]')
        wait('document.querySelector('+json.dumps(referenced)+').textContent.includes("已记录模拟提交") && !document.querySelector('+json.dumps(referenced+' [data-config-apply]')+')')
        assert evaluate('!document.querySelector('+json.dumps(referenced+' [data-config-scope]')+')'),'a submitted reference no longer shows its scope selector'
        saved_reference=evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='reference')")
        assert saved_reference['status']=='pending' and saved_reference['reference']['receipt']['status']=='submitted' and saved_reference['reference']['receipt']['revision']==3 and 'b' in saved_reference['reference']['receipt']['command']['connectors'][0]['accountIds'],'the local receipt must record the visible revision and choices without claiming application'
        shift_card=turn+' [data-config-id=scope-shift]';command('scrollintoview',shift_card+' [data-config-scope]');command('select',shift_card+' [data-config-scope]','project')
        evaluate("(()=>{const data="+STORE+",ref=data.tasks.find(item=>item.id==="+json.dumps(task_id)+").contentStream.items.find(item=>item.id==='scope-shift').reference;ref.update.revision=4;ref.update.event.connectors=[];ref.update.event.scope='task';const value=JSON.stringify(data);localStorage.setItem('team-harness.demo.v1',value);window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',newValue:value}));return true})()")
        wait('!document.querySelector('+json.dumps(shift_card+' [data-config-scope]')+')')
        command('scrollintoview',shift_card+' [data-config-apply]');command('click',shift_card+' [data-config-apply]')
        wait('document.querySelector('+json.dumps(shift_card)+').textContent.includes("已记录模拟提交")')
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='scope-shift').reference.receipt.command.scope==='task'"),'a removed connector cannot leave an unchangeable stale project scope in the submission'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+"),ref=task.contentStream.items.find(item=>item.id==='reference').reference;ref.update.revision=4;ref.update.event.status='applied';ref.update.event.connectors[0].accounts[1].selected=false;const value=JSON.stringify(data);localStorage.setItem('team-harness.demo.v1',value);window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',newValue:value}));return true})()")
        wait('document.querySelector('+json.dumps(referenced)+')?.dataset.configStatus==="applied"')
        assert evaluate('!document.querySelector('+json.dumps(referenced+' [data-config-account=b]')+').checked'),'a terminal source revision must replace the earlier draft with its recorded choices'
        command('reload');wait('document.querySelector('+json.dumps(card)+')?.dataset.configStatus==="applied" && document.querySelector('+json.dumps(skip)+')?.dataset.configStatus==="skipped"')
        assert evaluate('document.querySelector('+json.dumps(referenced)+').dataset.configStatus==="applied" && !document.querySelector('+json.dumps(referenced+' [data-config-account=b]')+').checked'),'the resolved source revision must survive reload'
        saved=evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='live')")
        assert saved['scope']=='project' and saved['connectors'][0]['accounts'][1]['selected'] and saved['changes'][1]['selected']
        assert evaluate(f"!('error' in {STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='retry'))"),'a successful local retry clears the stale recorded error'
        no_overflow();check(client+' local connector proposal, source revisions, simulated receipt, retry and refresh')
