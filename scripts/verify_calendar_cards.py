"""Local calendar cards preserve event identity, repeat rules and independent decisions."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker, open_execution_details


def verify_calendar_cards(command,evaluate,wait,desktop,mobile,no_overflow,check,clients=('desktop','mobile')):
    click=role_clicker(command)
    for client in clients:
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地日历组件测试')
        command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'")
        task_id=evaluate(f'{STORE}.tasks[0].id')
        def fields(title):return {'title':title,'startDate':'2026-10-30','startTime':'09:00','endDate':'2026-10-30','endTime':'10:00','timeZone':'Asia/Shanghai','allDay':False,'attendees':'模拟成员','location':'模拟会议室','description':'本地日程说明'}
        def event(ident,provider,operation,cards):return {'id':ident,'type':'calendar-cards','provider':provider,'operation':operation,'cards':cards}
        events=[event('calendar-create','google-calendar','create',[{'id':'create-a','status':'editing','fields':fields('新建例会')},{'id':'create-b','status':'editing','fields':fields('另一条新建')}]),event('calendar-update','outlook-calendar','update',[{'id':'update-a','status':'editing','fields':fields('修改后标题'),'original':fields('原标题')}]),event('calendar-delete','google-calendar','delete',[{'id':'delete-a','status':'editing','fields':fields('待删除日程')}]),event('calendar-error','outlook-calendar','create',[{'id':'error-a','status':'failed','fields':fields('失败示例'),'error':'本地模拟准备失败'}])]
        def search(ident,provider,state,items,error=None,query=None):
            value={'id':ident,'type':'calendar-search','provider':provider,'state':state,'items':items}
            if error:value['error']=error
            if query:value['query']=query
            return value
        searches=[search('calendar-search-reading','google-calendar','reading',[],query='团队例会'),search('calendar-search-searching','outlook-calendar','searching',[],query='评审'),search('calendar-search-done','google-calendar','done',[{'id':'result-a','title':'周会','start':'2026-10-30 09:00','end':'10:00','location':'会议室 A','calendar':'工作'},{'id':'result-b','title':'评审'}],query='例会'),search('calendar-search-empty','outlook-calendar','done',[],query='不存在'),search('calendar-search-failed','google-calendar','failed',[],error='本地模拟检索失败')]
        stream=[{'id':'calendar-intro','type':'chat','text':'准备本地日程。'},*events,*searches,{'id':'calendar-answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer.text='本地示例完成。';task.answer.deliveryKind='result';delete task.answer.contents;task.contentStream={schema:1,items:"+json.dumps(stream,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]'
        wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        cards=turn+' [data-testid=calendar-card]';wait('document.querySelectorAll('+json.dumps(cards)+').length===5')
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(cards)+')).every(node=>node.textContent.includes("不连接或修改外部日历"))')
        if client=='desktop':
            searches_nodes=turn+' [data-testid=calendar-search]'
            wait('document.querySelectorAll('+json.dumps(searches_nodes)+').length===5')
            assert evaluate('document.querySelector('+json.dumps(searches_nodes+'[data-search-state=reading]')+').textContent.includes("正在读取日历")')
            assert evaluate('document.querySelector('+json.dumps(searches_nodes+'[data-search-state=searching]')+').textContent.includes("正在搜索日历")')
            assert evaluate('document.querySelector('+json.dumps(searches_nodes+'[data-search-state=done][data-search-count="2"]')+').textContent.includes("2 个结果")')
            assert evaluate('document.querySelector('+json.dumps(searches_nodes+' [data-search-item=result-a]')+').textContent.includes("会议室 A")')
            assert evaluate('document.querySelector('+json.dumps(searches_nodes+'[data-search-state=done][data-search-count="0"]')+').textContent.includes("没有找到日程")')
            assert evaluate('document.querySelector('+json.dumps(searches_nodes+'[data-search-state=failed]')+').textContent.includes("本地模拟检索失败")')
            assert evaluate('document.querySelector('+json.dumps(searches_nodes+' [data-search-item=result-b]')+').textContent.includes("未指定时间")')
        a=cards+'[data-card-id=create-a]';b=cards+'[data-card-id=create-b]';u=cards+'[data-card-id=update-a]';d=cards+'[data-card-id=delete-a]';err=cards+'[data-card-id=error-a]'
        assert evaluate('document.querySelector('+json.dumps(err)+').textContent.includes("本地模拟准备失败")')
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(d+' [data-calendar-field]')+')).every(node=>node.disabled)'),'delete confirmation cannot edit the original event'
        assert evaluate('document.querySelector('+json.dumps(u)+').textContent.includes("原标题")'),'updates retain the recorded original value'
        command('scrollintoview',a+' [data-calendar-field=title]');command('fill',a+' [data-calendar-field=title]','本地编辑后的例会')
        command('click',a+' [data-calendar-advanced]');command('scrollintoview',a+' [data-calendar-repeat]');command('click',a+' [data-calendar-repeat]')
        modal='[role=dialog]:has([data-repeat-save])';wait('!!document.querySelector('+json.dumps(modal)+')')
        assert evaluate('(()=>{const node=document.querySelector('+json.dumps(modal)+');return node.scrollWidth<=node.clientWidth+1})()'),'repeat dialog does not overflow horizontally'
        command('fill',modal+' [data-repeat-interval]','2');command('select',modal+' [data-repeat-frequency]','daily');command('click',modal+' [data-repeat-end=after]');command('fill',modal+' [data-repeat-count]','3');command('click',modal+' [data-repeat-save]')
        wait('!document.querySelector('+json.dumps(modal)+')')
        wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].cards[0].fields.repeat?.endCount===3")
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].cards[0].fields.repeat.interval===2")
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].cards[0].fields.repeat.weekdays.length===0"),'nonweekly rules clear weekday selections'
        command('scrollintoview',a+' [data-calendar-repeat]');command('click',a+' [data-calendar-repeat]');wait('!!document.querySelector('+json.dumps(modal)+')')
        command('select',modal+' [data-repeat-frequency]','weekly')
        wait('document.querySelector('+json.dumps(modal+' [data-repeat-day="5"]')+')?.getAttribute("aria-pressed")==="true"')
        command('click',modal+' [data-repeat-day="1"]');command('click',modal+' [data-repeat-save]');wait('!document.querySelector('+json.dumps(modal)+')')
        wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].cards[0].fields.repeat.weekdays.join(',')==='1,5'")
        command('scrollintoview',a+' [data-calendar-repeat]');command('click',a+' [data-calendar-repeat]');wait('!!document.querySelector('+json.dumps(modal)+')')
        command('fill',modal+' [data-repeat-interval]','5');command('press','Escape');wait('!document.querySelector('+json.dumps(modal)+')')
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].cards[0].fields.repeat.interval===2"),'closing the dialog discards unsaved edits'
        state=f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].cards[0].fields"
        # Local pickers: slot list scrolls to the recorded value, zones filter, places suggest.
        slot_button=a+' [data-calendar-picker=startTime]';slot_list=a+' [data-picker-list=startTime]'
        command('scrollintoview',slot_button);command('click',slot_button);wait('!!document.querySelector('+json.dumps(slot_list)+')')
        assert evaluate('(()=>{const list=document.querySelector('+json.dumps(slot_list)+'),node=list.querySelector("[data-active=true]");if(!node)return false;const box=node.getBoundingClientRect(),frame=list.getBoundingClientRect();return node.dataset.pickerValue==="09:00"&&list.scrollTop>0&&box.top>=frame.top-1&&box.bottom<=frame.bottom+1})()'),'the slot list opens on the recorded time and scrolls it into view'
        command('press','ArrowDown');command('press','Enter');wait('!document.querySelector('+json.dumps(slot_list)+')')
        wait(state+".startTime==='09:30'")
        zone_button=a+' [data-calendar-picker=timeZone]';zone_list=a+' [data-picker-list=timeZone]'
        command('scrollintoview',zone_button);command('click',zone_button);wait('!!document.querySelector('+json.dumps(zone_list)+')')
        command('fill',a+' [data-picker-filter=timeZone]','europe')
        wait('document.querySelectorAll('+json.dumps(zone_list+' [data-picker-value]')+').length===3')
        command('click',zone_list+' [data-picker-value="Europe/Berlin"]');wait('!document.querySelector('+json.dumps(zone_list)+')')
        wait(state+".timeZone==='Europe/Berlin'")
        if client=='desktop':
            command('scrollintoview',a+' [data-calendar-field=location]');command('focus',a+' [data-calendar-field=location]')
        else:
            command('scrollintoview',a+' [data-calendar-picker=location]');command('click',a+' [data-calendar-picker=location]')
        place_list=a+' [data-picker-list=location]';wait('!!document.querySelector('+json.dumps(place_list)+')')
        assert evaluate('document.querySelectorAll('+json.dumps(place_list+' [data-picker-value]')+').length>=3'),'the place field offers local suggestions'
        command('click',place_list+' [data-picker-value="A 座 3 层 · 开放讨论区"]');wait('!document.querySelector('+json.dumps(place_list)+')')
        wait(state+".location==='A 座 3 层 · 开放讨论区'")
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(u+' [data-changed-field]')+')).map(node=>node.dataset.changedField).join(",")==="title"'),'an update card labels the field it changes'
        # Simulated meeting link: creating state, placeholder link, copy and persistence.
        meet_create=a+' [data-calendar-meeting-create]'
        command('scrollintoview',meet_create);wait('!!document.querySelector('+json.dumps(meet_create)+')')
        command('click',meet_create);wait('!!document.querySelector('+json.dumps(a+' [data-calendar-meeting-creating]')+')')
        wait('!!document.querySelector('+json.dumps(a+' [data-calendar-meeting-link]')+')')
        assert evaluate('document.querySelector('+json.dumps(a+' [data-calendar-meeting-link]')+').getAttribute("href")==="https://meet.example.invalid/create-a"'),'the local placeholder link is derived from the card id'
        command('click',a+' [data-calendar-meeting-copy]')
        wait('document.querySelector('+json.dumps(a+' [data-calendar-meeting-copy]')+')?.getAttribute("data-meeting-copied")==="true"')
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].cards[0].fields.meetingLink==='https://meet.example.invalid/create-a'"),'the simulated meeting link is stored on the card'
        command('scrollintoview',a+' [data-calendar-repeat]');command('click',a+' [data-calendar-repeat]');wait('!!document.querySelector('+json.dumps(modal)+')')
        command('select',modal+' [data-repeat-frequency]','monthly')
        wait('!!document.querySelector('+json.dumps(modal+' [data-repeat-monthday]')+')')
        command('fill',modal+' [data-repeat-monthday]','15')
        wait('document.querySelector('+json.dumps(modal+' [data-repeat-rrule]')+')?.textContent.includes("BYMONTHDAY=15")')
        assert evaluate('document.querySelector('+json.dumps(modal+' [data-repeat-rrule]')+').textContent==="FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=15;COUNT=3"'),'the dialog previews the full local repeat rule'
        command('click',modal+' [data-repeat-save]');wait('!document.querySelector('+json.dumps(modal)+')')
        wait('document.querySelector('+json.dumps(a+' [data-calendar-rrule]')+')?.textContent==="FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=15;COUNT=3"')
        open_execution_details(command,wait,turn+' [data-testid=turn-activity]')
        pane='[data-detail-task="'+task_id+'"] [data-testid=calendar-card][data-card-id=create-a]'
        wait('!!document.querySelector('+json.dumps(pane+' [data-calendar-field=location]')+')')
        command('fill',pane+' [data-calendar-field=location]','从工作区修改地点')
        wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].cards[0].fields.location==='从工作区修改地点'")
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait('!document.querySelector("[data-detail-task]")')
        wait('document.querySelector('+json.dumps(a+' [data-calendar-field=location]')+')?.value==="从工作区修改地点"')
        for card,choice,state in [(a,'confirm','confirmed'),(b,'cancel','cancelled'),(u,'confirm','confirmed'),(d,'confirm','confirmed')]:
            button=card+' [data-calendar-choice='+choice+']';command('scrollintoview',button);command('click',button)
            wait('document.querySelector('+json.dumps(card)+')?.dataset.cardStatus==='+json.dumps(state))
            wait('document.activeElement===document.querySelector('+json.dumps(card)+')')
        command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        wait('document.querySelector('+json.dumps(a)+')?.dataset.cardStatus==="confirmed"')
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items[1].cards[0].fields.repeat.endCount===3"),'repeat rules survive refresh'
        assert evaluate('document.querySelector('+json.dumps(a+' [data-calendar-meeting-link]')+')?.getAttribute("href")==="https://meet.example.invalid/create-a"'),'the simulated meeting link survives refresh'
        assert evaluate('document.querySelector('+json.dumps(d)+').dataset.cardStatus==="confirmed" && document.querySelector('+json.dumps(b)+').dataset.cardStatus==="cancelled"')
        no_overflow()
        check(client+' simulated calendar create/update/delete, repeat dialog, shared workspace, focus and refresh')
