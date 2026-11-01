"""Addon cards open only their recorded local resource in the task workspace."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_addon_card(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地插件资源测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        def addon(ident,status='succeeded',placement='step',owner='addon-demo',read_only=False,hidden=False):
            output={'kind':'addon','addonId':'addon-demo','title':'模拟插件 '+ident,'placement':placement,'widget':{'id':'widget-'+ident,'addonId':'addon-demo','resourceId':'resource-'+ident},'resource':{'id':'resource-'+ident,'addonId':owner,'content':'本地资源内容 '+ident},'readOnly':read_only,'hidden':hidden}
            if status=='failed':output['error']='模拟插件加载失败'
            return {'id':ident,'type':'tool','tool':'addon','title':'插件步骤 '+ident,'status':status,'output':output}
        badlink=addon('badlink');badlink['output']['widget']['resourceId']='unrelated-resource'
        events=[{'id':'intro','type':'chat','text':'加载插件'},addon('loading','running'),addon('failed','failed'),addon('available'),addon('foreign',owner='different-addon'),badlink,addon('readonly',read_only=True),addon('hidden',hidden=True),addon('reply',placement='reply'),{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        step=turn+' [data-addon-id=available]';reply=turn+' [data-addon-id=reply]';wait('!!document.querySelector('+json.dumps(step)+') && !!document.querySelector('+json.dumps(reply)+')')
        assert evaluate('!document.querySelector('+json.dumps(turn+' [data-addon-id=hidden]')+') && !document.querySelector('+json.dumps(turn+' [data-addon-id=foreign] [data-addon-open]')+') && !document.querySelector('+json.dumps(turn+' [data-addon-id=badlink] [data-addon-open]')+') && !document.querySelector('+json.dumps(turn+' [data-addon-id=readonly] [data-addon-open]')+')')
        assert evaluate('document.querySelector('+json.dumps(turn+' [data-addon-id=loading]')+').dataset.addonState==="stopped" && document.querySelector('+json.dumps(turn+' [data-addon-id=failed]')+').textContent.includes("模拟插件加载失败")'),'an unfinished plugin does not keep spinning after the task has ended'
        for card,ident in ((step,'available'),(reply,'reply')):
            button=card+' [data-addon-open]';command('scrollintoview',button);command('click',button)
            wait('document.querySelector("[data-testid=tool-detail]")?.dataset.toolId==='+json.dumps(ident))
            assert evaluate('document.querySelector("[data-kind=addon]").textContent.includes('+json.dumps('本地资源内容 '+ident,ensure_ascii=False)+')')
            command('click','[data-testid=resource-tabs] .th-resource-tab-close');wait('!document.querySelector("[data-kind=addon]")')
            wait('document.activeElement===document.querySelector('+json.dumps(button)+')')
        command('reload');wait('!!document.querySelector('+json.dumps(reply)+')')
        no_overflow();check(client+' addon loading, error, scoped local resource and workspace focus')
