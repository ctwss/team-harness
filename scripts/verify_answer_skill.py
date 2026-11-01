"""Skill reply cards use recorded files and simulated versioned target states."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker,open_composer_context


def verify_answer_skill(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,740)]:
        command('set','viewport',str(width),str(height))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','技能成果组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task=evaluate(f'{STORE}.tasks[0].id')
        def record(name,file,targets):
            content='# '+name+'\n\n这是本地重建的技能示例。'
            return {'name':name,'version':'2','file':{'id':file,'name':file+'.md','type':'text/markdown','size':len(content.encode()),'excerpt':content,'reconstructedText':True},'targets':targets,'defaultScope':'personal','simulated':True}
        skills=[record('示例技能','skill-alpha',[{'scope':'personal','installedVersion':'1'},{'scope':'project'},{'scope':'team'}]),record('项目技能','skill-beta',[{'scope':'personal'},{'scope':'project'},{'scope':'team'}]),record('待选技能','skill-gamma',[{'scope':'personal'}])]
        blocks=[{'id':'skill-'+str(index),'type':'skill','skill':skill} for index,skill in enumerate(skills)]
        evaluate("(()=>{const data="+STORE+",task=data.tasks[0];task.contentStream={schema:1,items:[{id:'skill-answer',type:'answer'}]};task.answer.contents={schema:1,blocks:"+json.dumps(blocks,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id='+json.dumps(task)+']';cards=turn+' [data-answer-skill]';alpha=turn+' [data-answer-skill="示例技能"]';beta=turn+' [data-answer-skill="项目技能"]';gamma=turn+' [data-answer-skill="待选技能"]'
        wait('document.querySelectorAll('+json.dumps(cards)+').length===3')
        assert evaluate('[...document.querySelectorAll('+json.dumps(cards)+')].every(node=>node.textContent.includes("不会安装或更新真实技能"))'),'the mock does not imply a real skill installation'
        command('scrollintoview',alpha+' .th-answer-skill-open');command('click',alpha+' .th-answer-skill-open')
        reader='[data-testid=workspace-attachment]';wait('document.querySelector('+json.dumps(reader)+')?.textContent.includes("本地重建的技能示例")')
        actions='[data-testid=file-skill-actions]';wait('document.querySelector('+json.dumps(actions)+')?.textContent.includes("不会安装或更新真实技能")')
        command('click',actions+' .th-answer-skill-actions>button');wait("!!document.querySelector('[data-answer-skill-confirm]')");command('press','Escape');wait("!document.querySelector('[data-answer-skill-confirm]')")
        assert evaluate('document.querySelector('+json.dumps(actions)+').textContent.includes("模拟更新我的技能")'),'cancelling in the reader retains the prior version'
        command('click',actions+' .th-answer-skill-actions>button');wait("!!document.querySelector('[data-answer-skill-confirm]')");command('click','[data-answer-skill-confirm]')
        wait('document.querySelector('+json.dumps(actions)+').textContent.includes("已模拟添加到我的技能")')
        toggle=actions+' [data-answer-skill-enabled]';wait('document.querySelector('+json.dumps(toggle)+')?.checked')
        command('click',toggle);wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task)}).answer.contents.blocks[0].skill.targets[0].enabled===false")
        command('click',toggle);wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task)}).answer.contents.blocks[0].skill.targets[0].enabled===true")
        command('press','Escape');wait('!document.querySelector('+json.dumps(reader)+')')
        wait('document.activeElement===document.querySelector('+json.dumps(alpha+' .th-answer-skill-open')+')')
        wait('document.querySelector('+json.dumps(alpha)+').textContent.includes("已模拟添加到我的技能")')
        command('scrollintoview',beta+' summary');command('click',beta+' summary');command('click',beta+' details button:nth-child(2)')
        wait('document.querySelector('+json.dumps(beta)+').textContent.includes("已模拟添加到项目")')
        all_files=turn+' [data-testid=answer-all-files]';command('scrollintoview',all_files);command('click',all_files)
        wait("document.querySelector('[data-testid=task-files-dialog]')?.textContent.includes('skill-alpha.md') && document.querySelector('[data-testid=task-files-dialog]')?.textContent.includes('skill-beta.md')")
        command('press','Escape');wait("!document.querySelector('[data-testid=task-files-dialog]')");no_overflow()
        command('reload');wait('document.querySelector('+json.dumps(alpha)+')?.textContent.includes("已模拟添加到我的技能")')
        assert evaluate('document.querySelector('+json.dumps(beta)+').textContent.includes("已模拟添加到项目")'),'simulated target state persists locally'
        if client=='desktop':desktop()
        else:mobile()
        command('fill','[data-primary-editor=true]','保留的新任务草稿')
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        wait('!!document.querySelector('+json.dumps(alpha+' [data-answer-skill-try]')+')')
        before=evaluate(STORE+'.tasks.length');command('scrollintoview',alpha+' .th-answer-skill-open');command('click',alpha+' .th-answer-skill-open')
        wait('!!document.querySelector('+json.dumps(actions+' [data-answer-skill-try]')+')');command('click',actions+' [data-answer-skill-try]')
        wait("document.querySelector('[data-primary-editor=true]')?.dataset.editorSource==='保留的新任务草稿'")
        open_composer_context(command,evaluate)
        wait("document.querySelector('[data-chat-attachments]')?.textContent.includes('skill-alpha.md')")
        assert evaluate(STORE+'.tasks.length')==before,'trying a simulated skill does not submit a new task'
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        evaluate("""(()=>{const data=STORE;data.tasks[0].contentStream.items[0].readOnly=true;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE))
        command('reload');wait('!!document.querySelector('+json.dumps(gamma)+')')
        assert evaluate('!document.querySelector('+json.dumps(gamma+' .th-answer-skill-actions')+')'),'read-only replies cannot simulate a new installation'
        assert evaluate('!!document.querySelector('+json.dumps(alpha+' [data-answer-skill-try]')+')'),'a recorded installed skill can be carried into a new draft without modifying the read-only reply'
        command('scrollintoview',gamma+' .th-answer-skill-open');command('click',gamma+' .th-answer-skill-open')
        wait('!!document.querySelector('+json.dumps(actions)+')')
        assert evaluate('!document.querySelector('+json.dumps(actions+' .th-answer-skill-actions')+')'),'a read-only skill reader cannot add or update a skill'
        command('press','Escape');wait('!document.querySelector('+json.dumps(reader)+')');command('scrollintoview',alpha+' .th-answer-skill-open');command('click',alpha+' .th-answer-skill-open')
        wait('!!document.querySelector('+json.dumps(toggle)+')');assert evaluate('document.querySelector('+json.dumps(toggle)+').disabled'),'a read-only skill reader cannot toggle the simulated state'
        command('press','Escape');wait('!document.querySelector('+json.dumps(reader)+')')
        evaluate("""(()=>{const data=STORE;data.tasks[0].contentStream.items[0].readOnly=false;data.tasks[0].answer.contents.blocks[0].skill.targets[0].required=true;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE))
        command('reload');wait('!!document.querySelector('+json.dumps(alpha)+' )');command('scrollintoview',alpha+' .th-answer-skill-open');command('click',alpha+' .th-answer-skill-open')
        wait('!!document.querySelector('+json.dumps(toggle)+')');assert evaluate('document.querySelector('+json.dumps(toggle)+').disabled && document.querySelector('+json.dumps(toggle)+').checked'),'a recorded required skill stays enabled'
        no_overflow();command('press','Escape');check(client+' '+str(width)+' skill file preview, shared reader actions, enable state, update confirmation, draft reuse, read-only and required state')
