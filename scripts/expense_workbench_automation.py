"""Reach recorded workbench states through the compiled UI in an owned browser."""
import json
import subprocess

def parse_file_scroll(value):
    if value in ('top','bottom'):return value
    if isinstance(value,str) and value.isascii() and value.isdecimal() and len(value)<=7 and int(value)<=1000000:return int(value)
    raise ValueError('File scroll must be top, bottom or an integer from 0 to 1000000')


def visible_expression(selector):
    """Check viewport intersection and clipping by hidden or zero-size ancestors."""
    return """(()=>{const n=document.querySelector(SELECTOR);if(!n||n.closest('[hidden],[inert],[aria-hidden="true"]'))return false;
      const r=n.getBoundingClientRect();let left=Math.max(0,r.left),right=Math.min(innerWidth,r.right),top=Math.max(0,r.top),bottom=Math.min(innerHeight,r.bottom);
      for(let p=n;p;p=p.parentElement){const s=getComputedStyle(p);if(s.display==='none'||s.visibility==='hidden'||Number(s.opacity)===0)return false;
        const box=p.getBoundingClientRect();if(/^(hidden|clip|auto|scroll)$/.test(s.overflowX)){left=Math.max(left,box.left);right=Math.min(right,box.right)}
        if(/^(hidden|clip|auto|scroll)$/.test(s.overflowY)){top=Math.max(top,box.top);bottom=Math.min(bottom,box.bottom)}}
      if(right-left<=1||bottom-top<=1)return false;
      return [0.2,0.5,0.8].some(x=>[0.2,0.5,0.8].some(y=>{const hit=document.elementFromPoint(left+(right-left)*x,top+(bottom-top)*y);return !!hit&&n.contains(hit)}))})()""".replace('SELECTOR',json.dumps(selector))


def browser_command(session, *args):
    result=subprocess.run(['agent-browser','--session',session,*args,'--json'],capture_output=True,text=True,timeout=45)
    try:
        value=json.loads(result.stdout)
    except ValueError as error:
        raise RuntimeError('Browser returned invalid JSON for '+args[0]) from error
    if result.returncode or not value.get('success'):
        raise RuntimeError('Browser action failed: '+str(value.get('error',args[0])))
    return value.get('data',{})


def select_project_file(command,evaluate,wait,file,scope,view,scroll):
    """Restore a recorded project file using its own resource identity."""
    parts=file['path'].split('/')
    if len(parts)>1:
        folder='[data-testid=project-code-folder][data-folder-name='+json.dumps(parts[0])+']'
        if not evaluate('!!document.querySelector('+json.dumps(folder)+')'):raise ValueError('File parent folder is not reachable in the recorded project tree')
        if evaluate('document.querySelector('+json.dumps(folder)+').getAttribute("aria-expanded")')!='true':command('click',folder)
    target='[data-testid=project-code-file][data-code-file-id='+json.dumps(file['id'])+']'
    if not evaluate('!!document.querySelector('+json.dumps(target)+')'):raise ValueError('File is not reachable in the recorded project tree')
    command('scrollintoview',target);command('click',target)
    wait('document.querySelector('+json.dumps(target)+')?.getAttribute("aria-current")==="page"')
    if view=='source' and file['language']=='markdown':command('click','[data-testid=project-code-preview-toggle]')
    elif view=='preview' and file['language']!='markdown':raise ValueError('Preview is unavailable for this file; select source')
    identity=json.dumps(['project-code',scope,file['workspace'],file['version'],file['id'],'source' if file['language']=='markdown' and view=='source' else 'preview'],separators=(',',':'),ensure_ascii=False)
    reader='[data-resource-scroll='+json.dumps(identity)+']'
    wait('!!document.querySelector('+json.dumps(reader)+')')
    command('focus',reader)
    if not evaluate('document.activeElement===document.querySelector('+json.dumps(reader)+')'):raise ValueError('File reader did not receive focus')
    command('scroll','up','1000000','--selector',reader)
    if scroll=='bottom':
        command('scroll','down','1000000','--selector',reader)
        if not evaluate('(()=>{const n=document.querySelector('+json.dumps(reader)+');return n.scrollHeight>n.clientHeight && Math.abs(n.scrollHeight-n.clientHeight-n.scrollTop)<2})()'):
            raise ValueError('File has no reachable bottom scroll position')
    else:
        offset=0 if scroll=='top' else scroll
        if offset:command('scroll','down',str(offset),'--selector',reader)
        if not evaluate('Math.abs(document.querySelector('+json.dumps(reader)+').scrollTop-'+str(offset)+')<2'):raise ValueError('Requested file scroll position is unreachable')
    return reader


def reach_preset(command,evaluate,wait,base,client,preset,catalog,file_id=None,file_view='preview',file_scroll='top',child_expand=None,child_focus=None,project_panel=None,history_version=None):
    """Use browser actions, then verify the selected task and visible resource."""
    if client not in ('desktop','mobile'):
        raise ValueError('Unknown client')
    if file_id is not None and (client!='desktop' or preset.get('id') not in ('plan-preview','recovery-preview','recovery-version2') or not isinstance(file_id,str) or not file_id.strip()):
        raise ValueError('File selection requires a desktop plan or recovery preview preset and a nonempty file ID')
    file_scroll=parse_file_scroll(file_scroll)
    if file_view not in ('preview','source') or file_id is None and (file_view!='preview' or file_scroll!='top'):
        raise ValueError('Invalid file view or reading position')
    if child_expand not in (None,'none','assignment','activity','both') or child_focus not in (None,'assignment','activity'):
        raise ValueError('Invalid child expansion or focus')
    if (child_expand is not None or child_focus is not None) and (client!='desktop' or preset.get('id') not in ('child-running','child-succeeded')):
        raise ValueError('Child options require a desktop child preset')
    if project_panel not in (None,'settings','database','history') or project_panel is not None and (client!='desktop' or preset.get('id') not in ('recovery-preview','recovery-version2') or file_id is not None):
        raise ValueError('Project panel requires a desktop recovery preview without file options')
    if history_version is not None and (project_panel!='history' or type(history_version) is not int or history_version not in (1,2,3)):
        raise ValueError('History version requires the history panel and a recorded version number')
    if preset.get('id') not in ('question','plan-preview','plan-source','child-running','child-succeeded','travel-failed','travel-retry','travel-tool-summary','travel-tool-detail','recovery-running-check','recovery-complete','recovery-preview','recovery-version2','recovery-todo','recovery-todo-reading'):
        raise ValueError('Preset has no browser action sequence')
    turn_index=next((index for index,item in enumerate(catalog) if item['turn']==preset['turn']),None)
    if turn_index is None:
        raise ValueError('Preset turn is missing')
    event=next((item for item in catalog[turn_index]['events'] if item['event']==preset.get('event')),None)
    if preset.get('phase')=='done':
        if preset.get('event') is not None or not catalog[turn_index]['terminal']:
            raise ValueError('Preset terminal state is not available')
    elif not event or preset.get('phase') not in event['phases']:
        raise ValueError('Preset event or phase is not available')
    if preset['id'] in ('question','plan-preview','plan-source') and (event is None or event['type']!='question' or preset['phase']!='present'):
        raise ValueError('Question preset requires an unanswered question event')
    if preset['id'] in ('child-running','child-succeeded') and (event is None or event['type']!='job' or preset['phase']!=preset['id'].removeprefix('child-')):
        raise ValueError('Child preset requires a matching job phase')
    if preset['id'] in ('travel-failed','travel-retry') and (preset['turn']!='travel' or preset['phase']!='done'):
        raise ValueError('Failure preset requires the completed travel turn')
    if preset['id'] in ('travel-tool-summary','travel-tool-detail') and (preset['turn']!='travel' or event is None or event['type']!='tool' or preset['phase']!='present'):
        raise ValueError('Tool preset requires the recorded travel tool event')
    if preset['id']=='recovery-running-check' and (preset['turn']!='recovery' or event is None or event['event']!='recovery-1' or event['type']!='tool' or preset['phase']!='present'):
        raise ValueError('Recovery running check requires its recorded tool event')
    if preset['id'].startswith('recovery-') and preset['id']!='recovery-running-check' and (preset['turn']!='recovery' or preset['phase']!='done'):
        raise ValueError('Recovery preset requires the completed recovery turn')
    command('set','viewport','1416' if client=='desktop' else '390','827' if client=='desktop' else '844')
    command('open',base+'/_checkpoint/')
    wait("!!document.querySelector('#preset') && !document.querySelector('[data-client=desktop]').disabled")
    command('select','#preset',preset['id'])
    expected=json.dumps([preset['turn'],preset['event'] or '',preset['phase']])
    if not evaluate("JSON.stringify([document.querySelector('#turn').value,document.querySelector('#event').value,document.querySelector('#phase').value])===JSON.stringify("+expected+")"):
        raise ValueError('Preset selection does not match its checkpoint')
    command('click','[data-client='+client+']')
    wait("location.hash.includes('id=') && !!JSON.parse(localStorage.getItem('team-harness.demo.v1')||'{}').tasks?.length")
    task=evaluate("new URLSearchParams(location.hash.split('?')[1]).get('id')")
    task_json=json.dumps(task)
    if not task or not evaluate("(()=>{const t=JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.find(x=>x.id==="+task_json+");return !!t && t.attempt===1 && t.replay?.turn==="+str(turn_index)+"})()"):
        raise ValueError('Preset task, turn or attempt does not match')
    if preset['id'] in ('question','plan-preview','plan-source'):
        wait("!!document.querySelector('[data-testid=question-card] [data-testid=question-preview]')")
        if not evaluate("(()=>{const t=JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.find(x=>x.id==="+task_json+");const q=t.contentStream.items.find(x=>x.id==="+json.dumps(task+':1:'+preset['event'])+");return q?.type==='question'&&!q.question.response})()"):
            raise ValueError('The expected unanswered question is not present')
        if preset['id']!='question':
            command('scrollintoview','[data-testid=question-preview]')
            command('click','[data-testid=question-preview]')
            wait("!!document.querySelector('[data-testid=question-document] [data-code-file-id=plan][aria-current=page]') && !!document.querySelector('[data-testid=question-document] [data-testid=project-code-markdown-preview]')")
            if preset['id']=='plan-source':
                command('click','[data-testid=question-document] [data-testid=project-code-preview-toggle]')
                wait("document.querySelector('[data-testid=question-document] [data-testid=tool-output]')?.textContent.includes('## 视觉探索')")
            if file_id is not None:
                file=evaluate("(()=>{const t=JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.find(x=>x.id==="+task_json+"),e=t?.contentStream.items.find(x=>x.id==="+json.dumps(task+':1:'+preset['event'])+"),q=e?.question,p=q?.preview?.project,f=p?.file;return t?.attempt===1&&e?.type==='question'&&!q.response&&f?.id==="+json.dumps(file_id)+"?{id:f.id,path:f.path,language:'markdown',workspace:p.id,version:null,question:q.id}:null})()")
                if not file:raise ValueError('File is absent from the selected question and attempt')
                scope=json.dumps(['question',task,1,file['question']],separators=(',',':'),ensure_ascii=False)
                reader=select_project_file(command,evaluate,wait,file,scope,file_view,file_scroll)
    elif preset['id'] in ('child-running','child-succeeded'):
        card='[data-step-item-id='+json.dumps(task+':1:'+preset['event'])+']'
        job_id=task+':1:job:'+preset['event']
        wait('document.querySelector('+json.dumps(card)+')?.dataset.jobStatus==='+json.dumps(preset['phase']))
        if not evaluate('document.querySelector('+json.dumps(card)+')?.dataset.jobId==='+json.dumps(job_id)):
            raise ValueError('Child card does not match the selected attempt')
        command('scrollintoview',card+' :is(button,uni-button)')
        command('click',card+' :is(button,uni-button)')
        wait("document.querySelector('[data-testid=child-detail]')?.dataset.childId==="+json.dumps(job_id)+" && document.querySelector('[data-testid=child-detail]')?.dataset.childStatus==="+json.dumps(preset['phase']))
        if evaluate("!!document.querySelector('[data-testid=child-detail] .th-child-result')") != (preset['phase']=='succeeded'):
            raise ValueError('Child result visibility does not match its phase')
        if child_expand is not None or child_focus is not None:
            detail='[data-testid=child-detail]'
            assignment=detail+' [data-child-assignment-toggle]'
            activity=detail+' .th-child-steps > summary'
            if child_expand is not None:
                for selector,desired,attribute in ((assignment,child_expand in ('assignment','both'),'aria-expanded'),(activity,child_expand in ('activity','both'),'open')):
                    present=evaluate('!!document.querySelector('+json.dumps(selector)+')')
                    if not present:
                        if desired:raise ValueError('Requested child expansion is unavailable')
                        continue
                    if selector==assignment and desired and not evaluate('document.querySelector('+json.dumps(detail)+').hasAttribute("data-child-overflow")'):
                        raise ValueError('Child assignment cannot be expanded')
                    current=evaluate('document.querySelector('+json.dumps(selector)+')'+('.getAttribute("aria-expanded")==="true"' if attribute=='aria-expanded' else '.parentElement.open'))
                    if current!=desired:
                        command('scrollintoview',selector);command('click',selector)
                    wait('document.querySelector('+json.dumps(selector)+')'+('.getAttribute("aria-expanded")==='+json.dumps(str(desired).lower()) if attribute=='aria-expanded' else '.parentElement.open==='+str(desired).lower()))
            if child_focus is not None:
                target=assignment if child_focus=='assignment' else activity
                if not evaluate('!!document.querySelector('+json.dumps(target)+')'):raise ValueError('Requested child focus is unavailable')
                command('scrollintoview',target);command('focus',target)
                if not evaluate('document.activeElement===document.querySelector('+json.dumps(target)+')'):raise ValueError('Child control did not receive focus')
                wait(visible_expression(target))
            if not evaluate("(()=>{const t=JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.find(x=>x.id==="+task_json+"),e=t?.contentStream.items.find(x=>x.id==="+json.dumps(task+':1:'+preset['event'])+");return t?.attempt===1&&e?.type==='job'&&e.jobId==="+json.dumps(job_id)+"&&e.status==="+json.dumps(preset['phase'])+"})()"):
                raise ValueError('Child identity changed during panel actions')
    elif preset['id'] in ('travel-tool-summary','travel-tool-detail'):
        turn='[data-turn-id='+task_json+']'
        wait('!!document.querySelector('+json.dumps(turn)+')')
        toggle=turn+' [data-testid=progress-toggle]'
        if evaluate('!!document.querySelector('+json.dumps(toggle)+') && document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")!=="true"'):
            command('scrollintoview',toggle)
            command('click',toggle)
        summary=turn+' [data-step-item-id='+json.dumps(task+':1:'+preset['event'])+']'
        toggle=summary+' [data-testid=recorded-summary-toggle]'
        wait('!!document.querySelector('+json.dumps(toggle)+')')
        command('scrollintoview',toggle)
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")')!='true':command('click',toggle)
        action=summary+' [data-testid=recorded-action]:is(button,[role=button])'
        wait('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="true" && !!document.querySelector('+json.dumps(action)+')')
        if preset['id']=='travel-tool-detail':
            command('scrollintoview',action)
            command('click',action)
            wait("document.querySelector('[data-testid=tool-output]')?.textContent.includes('MONTHLY_BUDGET_CENTS')")
            if not evaluate("(()=>{const t=document.querySelector('[data-testid=project-code-provenance]')?.getAttribute('title')||'';return t.includes('片段')&&t.includes('完整文件')})()"):
                raise ValueError('Recorded tool file provenance is missing')
    elif preset['id']=='recovery-running-check':
        if not evaluate("(()=>{const d=JSON.parse(localStorage.getItem('team-harness.demo.v1')),t=d.tasks.find(x=>x.id==="+task_json+"),e=t?.contentStream?.items.find(x=>x.id==="+json.dumps(task+':1:recovery-1')+");return t?.status==='running'&&d.tasks.some(x=>x.id===t.parentTaskId&&x.status==='failed')&&!d.artifacts.some(a=>a.taskId===t.id)&&e?.observedActions?.some(a=>a.icon==='terminal'&&a.title.includes('命令片段')&&!a.detail)})()"):
            raise ValueError('Running recovery, failed parent or recorded command fragment does not match')
        turn='[data-turn-id='+task_json+']';summary=turn+' [data-step-item-id='+json.dumps(task+':1:recovery-1')+']';toggle=summary+' [data-testid=recorded-summary-toggle]'
        wait('!!document.querySelector('+json.dumps(toggle)+')')
        command('scrollintoview',toggle)
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")!=="true"'):command('click',toggle)
        if not evaluate('(()=>{const n=[...document.querySelectorAll('+json.dumps(summary+' [data-testid=recorded-action]')+')].find(x=>x.textContent.includes("命令片段"));return n?.tagName==="DIV"&&!n.hasAttribute("tabindex")})()'):
            raise ValueError('Recorded command fragment must remain noninteractive')
    elif preset['id'] in ('travel-failed','travel-retry'):
        if not evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.find(x=>x.id==="+task_json+")?.status==='failed'"):
            raise ValueError('Recorded travel failure is not present')
        turn='[data-turn-id='+task_json+']'
        wait("document.querySelector("+json.dumps(turn)+")?.textContent.includes('凭据不可用') && !!document.querySelector("+json.dumps(turn+' [data-testid=turn-retry]')+")")
        if preset['id']=='travel-retry':
            retry=turn+' [data-testid=turn-retry]'
            command('scrollintoview',retry)
            command('click',retry)
            wait("(()=>{const t=JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.find(x=>x.id==="+task_json+");return t?.attempt===2&&t.attemptHistory?.length===1})()")
            # Advance only the workbench's injected clock; application state is
            # still advanced by the real model's normal timer and retry action.
            command('eval',"sessionStorage.setItem('team-harness.checkpoint.clock',String(Number(sessionStorage.getItem('team-harness.checkpoint.clock'))+60000))")
            wait("(()=>{const t=JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.find(x=>x.id==="+task_json+");return t?.attempt===2&&t.status==='failed'&&t.attemptHistory?.length===1})()")
            if not evaluate("(()=>{const t=JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.find(x=>x.id==="+task_json+"),old=t?.attemptHistory?.[0];return old?.attempt===1&&old.status==='failed'&&old.answer?.text?.includes('凭据不可用')&&old.contentStream?.items.some(x=>x.id==="+json.dumps(task+':1:travel-1')+")})()"):
                raise ValueError('The original failed attempt or its recorded event was not preserved')
    else:
        artifact=evaluate("(()=>{const d=JSON.parse(localStorage.getItem('team-harness.demo.v1')),t=d.tasks.find(x=>x.id==="+task_json+");return t?.status==='succeeded' && d.tasks.some(x=>x.id===t.recoveryOf&&x.status==='failed') && d.artifacts.find(a=>a.id===t.artifactId&&a.taskId===t.id&&a.version===3)?.id || null})()")
        if not artifact:
            raise ValueError('Recovery task, failed parent or version 3 artifact does not match')
        turn='[data-turn-id='+task_json+']'
        trigger=turn+' [data-preview-open='+json.dumps(artifact)+']'
        wait('!!document.querySelector('+json.dumps(trigger)+')')
        if preset['id']!='recovery-complete':
            command('scrollintoview',trigger)
            command('click',trigger)
            wait("document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='3'")
            if not evaluate("document.querySelector('[data-testid=expense-preview] .th-expense-status')?.textContent.includes('9:41')"):
                raise ValueError('The recorded phone status bar is missing')
            if preset['id']=='recovery-version2':
                version2=evaluate("(()=>{const d=JSON.parse(localStorage.getItem('team-harness.demo.v1')),current=d.artifacts.find(a=>a.id==="+json.dumps(artifact)+"),previous=d.artifacts.find(a=>a.id===current?.previousArtifactId);return previous?.version===2&&previous.development?.expenseRelease===2&&d.tasks.some(t=>t.id===previous.taskId&&t.artifactId===previous.id)?previous.id:null})()")
                if not version2:raise ValueError('Recorded version 2 artifact is missing')
                history='[data-testid=development-toolbar] [aria-label=版本历史]'
                command('focus',history)
                command('press','Enter')
                dialog='[role=dialog][aria-label=版本历史]'
                target=dialog+' [data-version-id='+json.dumps(version2)+']'
                wait('!!document.querySelector('+json.dumps(target)+')')
                command('focus',target)
                command('press','Enter')
                wait('document.querySelector('+json.dumps(target)+').getAttribute("aria-pressed")==="true"')
                command('click',dialog+' [aria-label=所选版本详情] > button')
                wait("!document.querySelector('[role=dialog][aria-label=版本历史]') && document.querySelector('[data-testid=expense-preview]')?.dataset.expenseRelease==='2'")
                if not evaluate("Array.from(document.querySelectorAll('[data-resource-scroll]')).some(n=>n.getAttribute('data-resource-scroll')?.startsWith("+json.dumps(version2+':')+"))"):
                    raise ValueError('Version 2 workspace identity does not match')
                artifact=version2
            if project_panel=='history':
                selected_version=history_version or (2 if preset['id']=='recovery-version2' else 3)
                selected=evaluate("(()=>{const d=JSON.parse(localStorage.getItem('team-harness.demo.v1')),t=d.tasks.find(x=>x.id==="+task_json+"),seen=new Set();let a=d.artifacts.find(x=>x.id===t?.artifactId);while(a&&a.version>"+str(selected_version)+"&&!seen.has(a.id)){seen.add(a.id);a=d.artifacts.find(x=>x.id===a.previousArtifactId)}return a?.version==="+str(selected_version)+"&&a.development?.expenseRelease===a.version?a.id:null})()")
                if not selected:raise ValueError('Requested history version is not reachable from the selected artifact')
                control='[data-testid=development-toolbar] [aria-label=版本历史]'
                command('focus',control);command('press','Enter')
                dialog='[role=dialog][aria-label=版本历史]'
                target=dialog+' [aria-pressed][data-version-id='+json.dumps(selected)+']'
                wait('!!document.querySelector('+json.dumps(target)+')')
                command('focus',target);command('press','Enter')
                wait('document.querySelector('+json.dumps(target)+')?.getAttribute("aria-pressed")==="true"')
                if not evaluate("(()=>{const d=JSON.parse(localStorage.getItem('team-harness.demo.v1')),a=d.artifacts.find(x=>x.id==="+json.dumps(artifact)+"),tab=document.querySelector('[data-resource-tab][aria-selected=true]'),scroll=document.querySelector('[data-testid=development-scroll]'),thumb=document.querySelector('[data-testid=version-expense-thumbnail]');return !!a&&scroll?.getAttribute('data-resource-scroll')?.startsWith(a.id+':')&&tab?.querySelector('small')?.textContent==='v'+a.version&&thumb?.dataset.artifactId==="+json.dumps(selected)+"&&thumb.querySelector('[data-expense-release]')?.dataset.expenseRelease==="+json.dumps(str(selected_version))+"})()"):
                    raise ValueError('History selection, current artifact or thumbnail identity does not match')
            elif project_panel is not None:
                label='设置' if project_panel=='settings' else '数据库'
                control='[data-testid=development-toolbar] [aria-label='+label+']'
                command('focus',control);command('press','Enter')
                wait("document.querySelector('[data-testid=project-admin]')?.dataset.pane==="+json.dumps(project_panel))
                if not evaluate("(()=>{const d=JSON.parse(localStorage.getItem('team-harness.demo.v1')),a=d.artifacts.find(x=>x.id==="+json.dumps(artifact)+"),tab=document.querySelector('[data-resource-tab][aria-selected=true]'),scroll=document.querySelector('[data-testid=development-scroll]'),panel=document.querySelector('[data-testid=project-admin]');return !!a && scroll?.getAttribute('data-resource-scroll')?.startsWith(a.id+':') && tab?.querySelector('small')?.textContent==='v'+a.version && panel?.textContent.includes("+json.dumps('本地模拟' if project_panel=='settings' else '未连接数据库')+")})()"):
                    raise ValueError('Project panel artifact identity or local simulation disclosure does not match')
            if file_id is not None:
                file=evaluate("(()=>{const d=JSON.parse(localStorage.getItem('team-harness.demo.v1')),a=d.artifacts.find(x=>x.id==="+json.dumps(artifact)+"),f=a?.projectCode?.files.find(x=>x.id==="+json.dumps(file_id)+");return f&&(!f.minVersion||f.minVersion<=a.version)?{id:f.id,path:f.path,language:f.language,workspace:a.projectCode.id,version:a.version}:null})()")
                if not file:raise ValueError('File is absent or unavailable in the selected artifact version')
                code='[data-testid=development-toolbar] [aria-label=代码]'
                command('focus',code);command('press','Enter')
                wait("!!document.querySelector('[data-testid=project-code-file]')")
                scope=json.dumps(['artifact',artifact],separators=(',',':'),ensure_ascii=False)
                reader=select_project_file(command,evaluate,wait,file,scope,file_view,file_scroll)
            if preset['id'] in ('recovery-todo','recovery-todo-reading'):
                code='[data-testid=development-toolbar] [aria-label=代码]'
                command('focus',code)
                if not evaluate('document.activeElement===document.querySelector('+json.dumps(code)+')'):
                    raise ValueError('Code control did not receive focus')
                command('press','Enter')
                wait("!!document.querySelector('[data-testid=project-code-folder][data-folder-name=lib]')")
                folder='[data-testid=project-code-folder][data-folder-name=lib]'
                command('scrollintoview',folder)
                if evaluate('document.querySelector('+json.dumps(folder)+').getAttribute("aria-expanded")')!='true':command('click',folder)
                wait('document.querySelector('+json.dumps(folder)+').getAttribute("aria-expanded")==="true" && !!document.querySelector("[data-code-file-id=policy]")')
                todo='[data-code-file-id=todo]'
                command('scrollintoview',todo)
                command('click',todo)
                wait("document.querySelector('[data-code-file-id=todo]')?.getAttribute('aria-current')==='page' && document.querySelector('[data-testid=project-code-markdown-preview]')?.textContent.includes('交付范围与当前状态')")
                command('focus',todo)
                if preset['id']=='recovery-todo-reading':
                    anchor='[data-testid=project-code-markdown-preview] li:last-child'
                    command('scrollintoview',anchor)
                    wait("(()=>{const n=document.querySelector("+json.dumps(anchor)+"),r=n?.getBoundingClientRect();return !!r && r.bottom>0 && r.top<innerHeight})()")
                if not evaluate("document.activeElement?.getAttribute('data-code-file-id')==='todo' && document.querySelector('[data-testid=project-code-folder][data-folder-name=lib]')?.getAttribute('aria-expanded')==='true'"):
                    raise ValueError('File selection, folder expansion or focus was lost')
    if project_panel=='history':visible='[role=dialog][aria-label=版本历史]'
    elif project_panel is not None:visible='[data-testid=project-admin]'
    elif file_id is not None:visible=reader
    elif preset['id']=='question':visible='[data-testid=question-card]'
    elif preset['id'] in ('plan-preview','plan-source'):visible='[data-testid=question-document]'
    elif preset['id'] in ('child-running','child-succeeded'):visible='[data-testid=child-detail]'
    elif preset['id'] in ('travel-tool-summary','recovery-running-check'):visible=summary
    elif preset['id']=='travel-tool-detail':visible='[data-testid=tool-output]'
    elif preset['id'] in ('travel-failed','travel-retry','recovery-complete'):visible=turn
    elif preset['id'] in ('recovery-todo','recovery-todo-reading'):visible='[data-testid=project-code-markdown-preview]'
    else:visible='[data-testid=expense-preview]'
    wait(visible_expression(visible))
    return {'preset':preset['id'],'client':client,'taskId':task,'attempt':2 if preset['id']=='travel-retry' else 1,'event':preset['event'],'phase':preset['phase'],**({'artifactId':artifact} if project_panel is not None or file_id is not None and preset['id']!='plan-preview' else {}),**({'projectPanel':project_panel} if project_panel is not None else {}),**({'historyVersion':selected_version,'historyArtifactId':selected} if project_panel=='history' else {}),**({'fileId':file_id,'fileView':file_view,'fileScroll':file_scroll} if file_id is not None else {}),**({'childExpand':child_expand,'childFocus':child_focus} if child_expand is not None or child_focus is not None else {})}
