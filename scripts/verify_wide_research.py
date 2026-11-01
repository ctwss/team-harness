"""Exercise recorded wide-research cards and workspace without an Agent backend."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_wide_research(command,evaluate,wait,desktop,mobile,no_overflow,check,client,width,height):
    click=role_clicker(command)
    command('set','viewport',str(width),str(height))
    reset_desktop(desktop,click,wait)
    if client=='mobile':mobile()
    command('fill','[data-primary-editor=true]','广度研究组件验证')
    command('click','[data-testid=composer-send]');wait(f"{STORE}.tasks[0].status==='succeeded'")
    task_id=evaluate(f'{STORE}.tasks[0].id')
    evaluate("""(()=>{const data=STORE,task=data.tasks[0];const pending={id:'confirm-research',type:'wide-research',actionId:'action-confirm',title:'整理资料',status:'need_accept',estimatedCost:{min:12,max:20},tasks:[{id:'pending',index:0,title:'待处理',status:'pending'}]};const skip={...pending,id:'skip-research',actionId:'action-skip'};const automatic={...pending,id:'auto-research',actionId:'action-auto'};const running={id:'live-research',type:'wide-research',actionId:'action-live',title:'比较方案',status:'running',tasks:[{id:'one',index:0,title:'研究第一项',status:'running',sessionId:'local-one',input:'调研记录',progress:'正在整理',steps:['读取资料','汇总信息']},{id:'two',index:1,title:'研究第二项',status:'error',sessionId:'local-two',error:'模拟失败',steps:['查找资料']},{id:'three',index:2,title:'研究第三项',status:'success',sessionId:'local-three',detailState:'loading'},...Array.from({length:12},(_,index)=>({id:'extra-'+index,index:index+3,title:'研究补充 '+index,status:'success',sessionId:'local-extra-'+index,steps:index===11?Array.from({length:30},(_,step)=>'已记录步骤 '+step):['已记录的步骤']}))]};const readonly={id:'readonly-research',type:'wide-research',actionId:'action-readonly',title:'只读研究',status:'need_accept',readOnly:true,tasks:[]};task.contentStream={schema:1,items:[pending,skip,automatic,running,readonly,{id:'answer',type:'answer'}]};delete task.workTrace;task.answer='本地研究组件演示。';task.answerDeliveryKind='result';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE))
    command('reload');turn='[data-turn-id='+json.dumps(task_id)+']';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
    if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('click',toggle)
    confirm=turn+' [data-step-item-id=confirm-research]';card=turn+' [data-step-item-id=live-research]';readonly=turn+' [data-step-item-id=readonly-research]'
    wait('!!document.querySelector('+json.dumps(confirm)+')')
    assert evaluate('document.querySelector('+json.dumps(confirm)+').textContent.includes("12–20") && !document.querySelector('+json.dumps(readonly)+'+" footer")'),'only an authorized recorded estimate shows the local confirmation'
    start=confirm+' [data-wide-start]';evaluate('document.querySelector('+json.dumps(start)+').scrollIntoView({block:"center"})');command('click',start)
    wait('document.querySelector('+json.dumps(confirm)+').dataset.wideStatus==="running"')
    assert evaluate(f"{STORE}.tasks[0].contentStream.items.find(item=>item.id==='confirm-research').tasks[0].status==='pending'"),'starting the simulation does not invent subtask execution'
    auto=turn+' [data-step-item-id=auto-research]';more=auto+' [data-wide-more]';auto_choice=auto+' [data-wide-auto]'
    command('scrollintoview',more);command('focus',more);command('press','Enter');wait('document.querySelector('+json.dumps(auto+' details')+')?.open')
    wait('(()=>{const e=document.querySelector('+json.dumps(auto_choice)+'),r=e.getBoundingClientRect(),hit=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&e.contains(hit)})()')
    command('press','Escape');wait('!document.querySelector('+json.dumps(auto+' details')+')?.open')
    assert evaluate('document.activeElement===document.querySelector('+json.dumps(more)+')'),'Escape restores focus to the start menu'
    command('click',more);command('click',auto_choice);wait('document.querySelector('+json.dumps(auto)+')?.dataset.wideStatus==="running"')
    assert evaluate(f"{STORE}.tasks[0].contentStream.items.find(item=>item.id==='auto-research').autoStart===true"),'the option is recorded only on its own local event'
    assert evaluate(f"{STORE}.tasks[0].contentStream.items.find(item=>item.id==='auto-research').tasks[0].status==='pending'"),'the choice does not invent subtask execution'
    skipped=turn+' [data-step-item-id=skip-research]';skip=skipped+' .th-wide-skip';command('scrollintoview',skip);command('click',skip)
    wait('document.querySelector('+json.dumps(skipped)+')?.dataset.wideStatus==="interrupted"')
    assert evaluate('document.querySelector('+json.dumps(skipped)+').textContent.includes("已跳过广度研究")')
    assert evaluate(f"{STORE}.tasks[0].contentStream.items.find(item=>item.id==='skip-research').tasks[0].status==='pending'"), 'skipping retains the recorded tasks without inventing results'
    grid=card+' .th-wide-grid';assert evaluate('(()=>{const el=document.querySelector('+json.dumps(grid)+');return el.clientHeight<=176&&el.scrollHeight>el.clientHeight})()'),'a long list scrolls within the bounded research card'
    evaluate('document.querySelector('+json.dumps(grid)+').scrollTop=10000')
    last=card+' [data-wide-task=extra-11] .th-wide-task-trigger';command('focus',last);command('press','Enter')
    floating='[data-wide-popup-event="live-research"]';last_detail=floating+' [data-wide-task-detail=extra-11]';wait('!!document.querySelector('+json.dumps(last_detail)+')')
    try:
        wait('(()=>{const el=document.querySelector('+json.dumps(last_detail+' ol')+');return !!el&&el.scrollHeight>el.clientHeight&&el.scrollTop+el.clientHeight>=el.scrollHeight-2})()')
    except AssertionError as error:
        sizes=evaluate('(()=>{const el=document.querySelector('+json.dumps(last_detail+' ol')+');return el?{top:el.scrollTop,height:el.clientHeight,content:el.scrollHeight,popup:el.parentElement?.clientHeight}:null})()')
        raise AssertionError('recorded steps do not open at the latest item: '+str(sizes)) from error
    wait('(()=>{const el=document.querySelector('+json.dumps(last_detail)+'),r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&!!hit&&el.contains(hit)})()')
    evaluate('document.querySelector('+json.dumps(grid)+').scrollTop=0');wait('!document.querySelector('+json.dumps(last_detail)+')')
    trigger=card+' [data-wide-task=one] .th-wide-task-trigger';evaluate('document.querySelector('+json.dumps(trigger)+').scrollIntoView({block:"center"})');command('focus',trigger);command('press','Enter')
    detail=floating+' [data-wide-task-detail=one]';wait('!!document.querySelector('+json.dumps(detail)+')')
    wait('document.activeElement===document.querySelector('+json.dumps(detail)+')')
    assert evaluate('document.querySelector('+json.dumps(detail)+').textContent.includes("读取资料") && document.querySelector('+json.dumps(detail)+').textContent.includes("汇总信息")'),'the popover uses recorded subtask steps'
    assert evaluate('(()=>{const el=document.querySelector('+json.dumps(detail)+'),r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.width>0&&r.right<=innerWidth&&r.left>=0&&r.top>=0&&r.bottom<=innerHeight&&!!hit&&el.contains(hit)})()'),'the popover is visible and reachable inside the viewport'
    command('press','Escape');wait('!document.querySelector('+json.dumps(detail)+')');assert evaluate('document.activeElement===document.querySelector('+json.dumps(trigger)+')'),'Escape restores focus to the subtask'
    loading_trigger=card+' [data-wide-task=three] .th-wide-task-trigger';evaluate('document.querySelector('+json.dumps(loading_trigger)+').scrollIntoView({block:"center"})');command('focus',loading_trigger);command('press','Enter')
    loading=floating+' [data-wide-task-detail=three]';wait('document.querySelector('+json.dumps(loading)+')?.textContent.includes("正在加载子任务详情")')
    command('press','Escape');wait('!document.querySelector('+json.dumps(loading)+')')
    pause=card+' header .th-wide-action';command('click',pause);wait('document.querySelector('+json.dumps(card)+').dataset.wideStatus==="paused"')
    failed_trigger=card+' [data-wide-task=two] .th-wide-task-trigger';command('focus',failed_trigger);command('press','Enter')
    failed_detail=floating+' [data-wide-task-detail=two]';wait('document.querySelector('+json.dumps(failed_detail)+')?.textContent.includes("模拟失败")')
    command('click',failed_detail+' .th-wide-retry')
    wait(f"{STORE}.tasks[0].contentStream.items.find(item=>item.id==='live-research').tasks[1].status==='running'")
    command('click',pause);wait('document.querySelector('+json.dumps(card)+').dataset.wideStatus==="running"')
    preview=card+' [aria-label="查看研究过程"]';command('click',preview)
    panel=('aside[data-open=true] ' if client=='desktop' else '.mobile-preview ')+'[data-step-item-id=live-research]'
    wait('!!document.querySelector('+json.dumps(panel)+')')
    assert evaluate('document.querySelector('+json.dumps(panel)+').textContent.includes("本地模拟")'),'the workspace reads the same explicitly simulated event'
    command('click',panel+' header .th-wide-action');wait('document.querySelector('+json.dumps(panel)+').dataset.wideStatus==="paused"')
    no_overflow();command('click','[data-testid=resource-tabs] .th-resource-tab-close');wait('!document.querySelector('+json.dumps(panel)+')')
    command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
    if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('click',toggle)
    wait('document.querySelector('+json.dumps(card)+')?.dataset.wideStatus==="paused"')
    assert evaluate(f"{STORE}.tasks[0].contentStream.items.find(item=>item.id==='live-research').tasks[1].status==='running'"),'local actions retain the same event and child identity after refresh'
    assert evaluate(f"{STORE}.tasks[0].contentStream.items.find(item=>item.id==='auto-research').autoStart===true"),'the simulated choice remains on the same event after refresh'
    check(client+' '+str(width)+' wide research confirmation, subtask popover, pause, retry, workspace and refresh')
