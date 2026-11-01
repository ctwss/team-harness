"""Only simulated payment cards are rendered; no provider is contacted."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_payment_request(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地付款组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        def payment(ident,status='pending',details=True,readonly=False):
            event={'id':ident,'type':'payment-request','requestId':'order-'+ident,'status':status,'merchant':'示例商家','readOnly':readonly}
            if details:event['details']={'currency':'USD','amountMinor':1234,'items':[{'name':'本地示例商品','quantity':2},{'name':'另一本地商品','quantity':1}],'paymentMethod':'本地模拟卡'}
            return event
        events=[{'id':'intro','type':'chat','text':'以下均为本地模拟'},payment('old-pending'),{'id':'later','type':'chat','text':'已有后续内容'},payment('approved','approved'),payment('expired','expired'),payment('cancelled','cancelled'),payment('current')]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';current=turn+' [data-payment-id=current]'
        wait('!!document.querySelector('+json.dumps(current)+')')
        assert evaluate('!document.querySelector("[data-payment-id=old-pending]")'),'a superseded pending request must not be shown as active'
        assert evaluate('document.querySelector("[data-payment-id=approved]").textContent.includes("已允许（模拟）") && document.querySelector("[data-payment-id=expired]").textContent.includes("已过期") && document.querySelector("[data-payment-id=cancelled]").textContent.includes("已取消")')
        assert evaluate('document.querySelector('+json.dumps(current)+').textContent.includes("12.34") && document.querySelector('+json.dumps(current)+').textContent.includes("2 × 本地示例商品")')
        deny=current+' [data-payment-decision=deny]';command('scrollintoview',deny);command('click',deny)
        wait('document.querySelector('+json.dumps(current)+').dataset.paymentStatus==="denied"');wait('document.activeElement===document.querySelector('+json.dumps(current)+')')
        assert evaluate('!document.querySelector('+json.dumps(current+' [data-payment-decision]')+')')
        compact=payment('compact',details=False)
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.contentStream.items.push("+json.dumps(compact,ensure_ascii=False)+");localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');compact_selector=turn+' [data-payment-id=compact]';wait('!!document.querySelector('+json.dumps(compact_selector)+')')
        approve=compact_selector+' [data-payment-decision=approve]';command('scrollintoview',approve);command('click',approve)
        wait('document.querySelector('+json.dumps(compact_selector)+').dataset.paymentStatus==="approved"')
        readonly=payment('readonly',readonly=True)
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.contentStream.items.push("+json.dumps(readonly,ensure_ascii=False)+");localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');readonly_selector=turn+' [data-payment-id=readonly]';wait('!!document.querySelector('+json.dumps(readonly_selector)+')')
        assert evaluate('!document.querySelector('+json.dumps(readonly_selector+' [data-payment-decision]')+')'),'read-only requests do not expose a decision'
        assert evaluate('document.querySelector('+json.dumps(current)+').dataset.paymentStatus==="denied" && document.querySelector('+json.dumps(compact_selector)+').dataset.paymentStatus==="approved"')
        no_overflow();check(client+' simulated payment detail, compact request, expiry, outdated and read-only states')
