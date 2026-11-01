"""Session event cards use local snapshots without connector or scheduler calls."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_session_events(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地会话组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        events=[{'id':'invite','type':'collaboration-invite','inviter':'本地成员','invitee':'示例助手','inviterIsSelf':True,'inviteeKind':'agent'},
                {'id':'addon','type':'addon-notice','addonId':'demo-addon','addonName':'示例插件','message':'已记录本地通知'},
                {'id':'mcp','type':'mcp-authorization','connectorId':'demo-mcp','connectorName':'示例连接器','status':'required','owner':True},
                {'id':'mcp-other','type':'mcp-authorization','connectorId':'other-mcp','connectorName':'其他连接器','status':'required','owner':False},
                {'id':'mcp-complete','type':'mcp-authorization','connectorId':'complete-mcp','connectorName':'已连接记录','status':'completed','owner':True},
                {'id':'mode','type':'schedule-mode-notice','scheduleId':'schedule','status':'pending','mode':'auto','owner':True},
                {'id':'mode-canceled','type':'schedule-mode-notice','scheduleId':'old','status':'canceled','mode':'confirm','owner':True},{'id':'answer','type':'answer'},
                {'id':'before-status','type':'collaboration-invite','inviter':'本地成员','invitee':'成员丙','inviterIsSelf':True,'inviteeKind':'user'},
                {'id':'visible-status','type':'status-update','severity':'info','description':'本地状态变化'},
                {'id':'tail-a','type':'collaboration-invite','inviter':'本地成员','invitee':'成员甲','inviterIsSelf':True,'inviteeKind':'user'},
                {'id':'tail-b','type':'collaboration-invite','inviter':'本地成员','invitee':'成员乙','inviterIsSelf':True,'inviteeKind':'user'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';mcp=turn+' [data-session-id=mcp]';mode=turn+' [data-session-id=mode]';wait('!!document.querySelector('+json.dumps(mcp)+') && !!document.querySelector('+json.dumps(mode)+')')
        assert evaluate('document.querySelector("[data-session-id=invite]").textContent.includes("你邀请示例助手加入群聊") && document.querySelector("[data-session-id=addon]").textContent.includes("示例插件")')
        tail=turn+' [data-testid=session-event-group]';wait('document.querySelectorAll('+json.dumps(tail+' [data-session-id]')+').length===2')
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(tail+' [data-session-id]')+')).map(node=>node.dataset.sessionId).join(",")==="tail-a,tail-b" && document.querySelectorAll("[data-session-id=tail-a]").length===1'),'trailing invitations appear once and keep their recorded order'
        assert evaluate('!!document.querySelector("[data-session-id=before-status]") && !document.querySelector('+json.dumps(tail+' [data-session-id=before-status]')+')'),'a visible status keeps earlier invitations outside the trailing group'
        assert evaluate('!document.querySelector("[data-session-id=mode-canceled]") && !document.querySelector("[data-session-id=mcp-other] [data-session-login]")')
        command('scrollintoview',mcp+' [data-session-login]');command('click',mcp+' [data-session-login]');wait('document.querySelector('+json.dumps(mcp)+').textContent.includes("未连接") && !document.querySelector('+json.dumps(mcp+' [data-session-login]')+')')
        command('scrollintoview',mode+' [data-session-more]');command('click',mode+' [data-session-more]');command('click',mode+' [data-session-confirm]');wait('document.querySelector('+json.dumps(mode)+').textContent.includes("需要确认") && !document.querySelector('+json.dumps(mode+' [data-session-more]')+')')
        command('reload');wait('document.querySelector('+json.dumps(mcp)+')?.textContent.includes("未连接") && document.querySelector('+json.dumps(mode)+')?.textContent.includes("需要确认") && document.querySelectorAll('+json.dumps(tail+' [data-session-id]')+').length===2')
        saved=evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items")
        result=next(item for item in saved if item['id']=='mcp');assert result['status']=='required' and result['simulated'] is True
        result=next(item for item in saved if item['id']=='mode');assert result['status']=='selected' and result['mode']=='confirm'
        no_overflow();check(client+' recorded collaboration, addon notice, mock MCP and scheduled mode')
