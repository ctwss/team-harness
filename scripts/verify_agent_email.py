"""Read explicit local mail records without contacting a mailbox or executing HTML."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_agent_email(command,evaluate,wait,desktop,mobile,no_overflow,check,client):
    click=role_clicker(command)
    command('set','viewport',*(['1440','900'] if client=='desktop' else ['390','844']))
    reset_desktop(desktop,click,wait)
    if client=='mobile':mobile()
    command('fill','[data-primary-editor=true]','查看本地邮件记录');command('click','[data-testid=composer-send]')
    wait(f"{STORE}.tasks[0].status==='succeeded'")
    task_id=evaluate(f'{STORE}.tasks[0].id')
    files=[{'id':'email-text','name':'团队来信.email','size':120,'type':'application/vnd.team-harness.agent-email+json','agentEmail':{'subject':'项目同步','from':'发件人 <from@example.invalid>','to':['收件人 <to@example.invalid>'],'cc':['抄送人'],'sentAt':1700000000,'bodyText':'这是已记录的正文。','files':[{'id':'mail-attachment','name':'记录.txt','size':12}]}},{'id':'email-html','name':'网页邮件.email','size':100,'type':'application/vnd.team-harness.agent-email+json','agentEmail':{'to':[],'bodyHtml':'<img src="https://example.invalid/tracker"><script>window.__mailExecuted=true</script>'}}]
    events=[{'id':'mail-one','type':'resource','file':files[0]},{'id':'mail-two','type':'resource','file':files[1]},{'id':'answer','type':'answer'}]
    evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};delete task.workTrace;task.answer='本地邮件记录已准备。';task.answerDeliveryKind='result';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
    command('reload');wait("!!document.querySelector('[data-testid=content-resource]')")
    click('团队来信.email');wait("!!document.querySelector('[data-testid=agent-email-preview]')")
    assert evaluate("document.querySelector('[data-testid=attachment-title]')?.textContent.trim()==='项目同步'"),'the reader title uses the recorded email subject'
    assert evaluate("(()=>{const el=document.querySelector('[data-testid=agent-email-preview]');return ['项目同步','发件人','收件人','抄送人','已记录的正文','记录.txt','原文件不可用'].every(text=>el.textContent.includes(text)) && !el.querySelector('a,[download]')})()"),'mail fields and unavailable attachment metadata stay distinct from downloadable files'
    command('click','[data-testid=resource-tabs] .th-resource-tab-close');wait("!document.querySelector('[data-testid=agent-email-preview]')")
    click('网页邮件.email');wait("document.querySelector('[data-testid=agent-email-preview]')?.textContent.includes('仅记录了 HTML')")
    assert evaluate("document.querySelector('[data-testid=attachment-title]')?.textContent.trim()==='（无主题）'"),'mail without a subject uses the recorded empty-title fallback'
    assert evaluate("(()=>{const el=document.querySelector('[data-testid=agent-email-preview]');return el.textContent.includes('<script>')&&!el.querySelector('script,img')&&window.__mailExecuted===undefined})()"),'HTML-only mail remains visible as inert source'
    no_overflow();command('click','[data-testid=resource-tabs] .th-resource-tab-close');command('reload')
    wait("!!document.querySelector('[data-testid=content-resource]')");click('团队来信.email');wait("document.querySelector('[data-testid=agent-email-preview]')?.textContent.includes('项目同步')")
    check(client+' recorded mail metadata, text, inert HTML, unavailable attachments and refresh')
