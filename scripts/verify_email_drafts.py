"""Multiple local email drafts have independent editable fields and simulated decisions."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker, open_execution_details


def verify_email_drafts(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地邮件草稿组件测试')
        command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        task_id=evaluate(f'{STORE}.tasks[0].id')
        def draft(ident,subject):return {'id':ident,'status':'editing','to':ident+'@example.invalid','cc':'','bcc':'','subject':subject,'body':'本地示例正文','attachments':[]}
        event={'id':'email-drafts-event','type':'email-drafts','provider':'gmail','drafts':[draft('draft-a','第一封'),draft('draft-b','第二封'),draft('draft-c','第三封')]}
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer.text='本地示例完成。';task.answer.deliveryKind='result';delete task.answer.contents;task.contentStream={schema:1,items:[{id:'email-intro',type:'chat',text:'准备本地邮件。'},"+json.dumps(event,ensure_ascii=False)+",{id:'email-answer',type:'answer'}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]'
        wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        cards=turn+' [data-testid=email-draft]';wait('document.querySelectorAll('+json.dumps(cards)+').length===3')
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(cards)+')).every(node=>node.textContent.includes("不会连接邮箱"))')
        a=cards+'[data-draft-id=draft-a]';b=cards+'[data-draft-id=draft-b]';c=cards+'[data-draft-id=draft-c]'
        command('scrollintoview',a+' [data-email-field=subject]');command('fill',a+' [data-email-field=subject]','编辑后的第一封')
        command('fill',a+' [data-email-field=body]','这是本地修改的正文。')
        command('click',a+' .th-email-cc');command('fill',a+' [data-email-field=cc]','copy@example.invalid')
        wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].drafts[0].subject==='编辑后的第一封'")
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].drafts[1].subject==='第二封'"),'another draft is not overwritten'
        open_execution_details(command,wait,turn+' [data-testid=turn-activity]')
        in_panel='[data-detail-task="'+task_id+'"] [data-testid=email-draft][data-draft-id=draft-a]'
        wait('!!document.querySelector('+json.dumps(in_panel+' [data-email-field=body]')+')')
        command('fill',in_panel+' [data-email-field=body]','从工作区编辑同一封草稿。')
        wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].drafts[0].body==='从工作区编辑同一封草稿。'")
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait('!document.querySelector("[data-detail-task]")')
        wait('document.querySelector('+json.dumps(a+' [data-email-field=body]')+')?.value==="从工作区编辑同一封草稿。"')
        evaluate("(()=>{const input=document.querySelector("+json.dumps(a+' input[type=file]')+"),files=new DataTransfer();files.items.add(new File(['本地附件'],'demo.txt',{type:'text/plain'}));input.files=files.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true})()")
        wait('document.querySelector('+json.dumps(a)+')?.textContent.includes("demo.txt")')
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].drafts[0].attachments[0].name==='demo.txt'")
        command('scrollintoview',a+' [data-email-choice=draft]');command('click',a+' [data-email-choice=draft]')
        wait('document.querySelector('+json.dumps(a)+')?.dataset.draftStatus==="saved"')
        wait('document.activeElement===document.querySelector('+json.dumps(a)+')')
        command('scrollintoview',b+' [data-email-choice=cancel]');command('click',b+' [data-email-choice=cancel]')
        wait('document.querySelector('+json.dumps(b)+')?.dataset.draftStatus==="cancelled"')
        command('scrollintoview',c+' [data-email-choice=send]');command('click',c+' [data-email-choice=send]')
        wait('document.querySelector('+json.dumps(c)+')?.dataset.draftStatus==="sent"')
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(a+' [data-email-field]')+')).every(field=>field.disabled)'),'decided drafts are read-only'
        command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        wait('document.querySelector('+json.dumps(a)+')?.dataset.draftStatus==="saved"')
        assert evaluate('document.querySelector('+json.dumps(a)+').textContent.includes("demo.txt") && document.querySelector('+json.dumps(b)+').dataset.draftStatus==="cancelled" && document.querySelector('+json.dumps(c)+').dataset.draftStatus==="sent"'),'each simulated decision and local attachment metadata survives refresh'
        # Recipient chips: invalid, domain suggestion, duplicate and removal; then attachment upload states.
        event2={'id':'email-recipient-event','type':'email-drafts','provider':'gmail','drafts':[{'id':'draft-r','status':'editing','to':'first@example.com','cc':'','bcc':'','subject':'收件人与附件','body':'本地示例正文','attachments':[{'id':'up-a','name':'进度附件.pdf','size':1024,'type':'application/pdf','upload':{'status':'uploading','progress':50}},{'id':'up-b','name':'失败附件.txt','size':2048,'type':'text/plain','upload':{'status':'error','error':'本地模拟上传失败'}}]}]}
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.contentStream={schema:1,items:[{id:'email2-intro',type:'chat',text:'收件人与附件状态。'},"+json.dumps(event2,ensure_ascii=False)+",{id:'email2-answer',type:'answer'}]};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        wait('document.querySelectorAll('+json.dumps(cards)+').length===1')
        r=cards+'[data-draft-id=draft-r]';wait('!!document.querySelector('+json.dumps(r+' [data-email-chip="first@example.com"]')+')')
        to_input=r+' [data-email-field=to]';store_to=lambda: evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].drafts[0].to")
        command('scrollintoview',to_input);command('fill',to_input,'not-an-email');command('focus',to_input);command('press','Enter')
        wait('document.querySelector('+json.dumps(r+' .th-email-hint')+')?.textContent.includes("有效的邮箱")')
        assert store_to()=='first@example.com','invalid recipient must not be added'
        command('fill',to_input,'second@gm');wait('!!document.querySelector('+json.dumps(r+' .th-email-suggestion')+')')
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(r+' .th-email-suggestion')+')).some(node=>node.textContent==="second@gmail.com")'),'common-domain suggestion is offered'
        command('focus',to_input);command('press','ArrowDown');command('press','Enter')
        wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].drafts[0].to.includes('second@gmail.com')")
        command('fill',to_input,'second@gmail.com');command('focus',to_input);command('press','Enter')
        wait('document.querySelector('+json.dumps(r+' .th-email-hint')+')?.textContent.includes("已经在列表")')
        command('click',r+' [data-email-remove="second@gmail.com"]')
        wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].drafts[0].to==='first@example.com'")
        up_a=r+' [data-email-attachment="进度附件.pdf"]';up_b=r+' [data-email-attachment="失败附件.txt"]'
        wait('document.querySelector('+json.dumps(up_a)+')?.dataset.uploadStatus==="uploading"')
        assert evaluate('document.querySelector('+json.dumps(r+' [data-email-choice=send]')+').disabled===true'),'send is blocked while an upload is in progress'
        wait('document.querySelector('+json.dumps(up_a)+')?.dataset.uploadStatus==="ready"')
        assert evaluate('document.querySelector('+json.dumps(r+' [data-email-choice=send]')+').disabled===true'),'send stays blocked while another attachment has failed'
        command('scrollintoview',r+' [data-email-retry="失败附件.txt"]');command('click',r+' [data-email-retry="失败附件.txt"]')
        wait('document.querySelector('+json.dumps(up_b)+')?.dataset.uploadStatus==="uploading"')
        wait('document.querySelector('+json.dumps(up_b)+')?.dataset.uploadStatus==="ready"')
        wait('document.querySelector('+json.dumps(r+' [data-email-choice=send]')+')?.disabled===false')
        command('scrollintoview',r+' [data-email-choice=send]');command('click',r+' [data-email-choice=send]')
        wait('document.querySelector('+json.dumps(r)+')?.dataset.draftStatus==="sent"')
        no_overflow()
        check(client+' multi-email draft editing, local attachment, independent simulated decisions and refresh')
