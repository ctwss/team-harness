"""Project initialization states gate the exact local workspace target."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_project_card(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','制作一个简单的网站，显示任务清单');command('press','Enter')
        wait(f"{STORE}.tasks[0].status==='succeeded' && !!{STORE}.tasks[0].artifactId");task_id=evaluate(f'{STORE}.tasks[0].id');artifact_id=evaluate(f'{STORE}.tasks[0].artifactId')
        turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';card=turn+' [data-trace-card=project]'
        def set_project(status,**extra):
            meta={'id':'local-project','status':status,'platform':'mobile',**extra}
            evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+"),items=task.contentStream?.items??task.workTrace.groups.flatMap(group=>group.items),card=items.find(item=>item.type==='card'&&item.kind==='project');card.project="+json.dumps(meta,ensure_ascii=False)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
            command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
            if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
                command('scrollintoview',toggle);command('click',toggle)
            wait('document.querySelector('+json.dumps(card)+')?.dataset.projectStatus==='+json.dumps(status))
        set_project('running');assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("正在初始化") && !document.querySelector('+json.dumps(card+' [data-testid=trace-project-open]')+')')
        set_project('failed');assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("项目初始化失败") && !document.querySelector('+json.dumps(card+' [data-testid=trace-project-open]')+')')
        set_project('succeeded',targetArtifactId='missing-project');assert evaluate('!document.querySelector('+json.dumps(card+' [data-testid=trace-project-open]')+')')
        set_project('succeeded',targetArtifactId=artifact_id,readOnly=True);assert evaluate('!document.querySelector('+json.dumps(card+' [data-testid=trace-project-open]')+')')
        set_project('succeeded',targetArtifactId=artifact_id);button=card+' [data-testid=trace-project-open]';wait('!!document.querySelector('+json.dumps(button)+')')
        command('scrollintoview',button);command('click',button);wait('!!document.querySelector("[data-testid=development-workspace]")')
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait('!document.querySelector("aside[data-open=true],.mobile-preview")');no_overflow();check(client+' project initialization, unavailable targets, read-only and exact workspace')
