"""A recorded thought keeps its identity, disclosure state and explicit lifecycle."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_thought(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,740)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地思考过程测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        events=[{'id':'thought-1','type':'thought','text':'**检查资料**\n\n读取已记录的内容。\n\n**整理结果**\n\n准备回答。','streaming':True},{'id':'note','type':'chat','text':'继续执行。'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='running';task.started=Date.now();task.executionStartedAt=task.started;task.pausedAt=task.started;task.step=1;delete task.answer;delete task.answerContents;delete task.workTrace;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
        command('reload');thought='[data-turn-id="'+task_id+'"] [data-testid=thought-process]';summary=thought+' > summary'
        wait('!!document.querySelector('+json.dumps(thought+'[data-thought-active=true]')+')')
        assert evaluate('!document.querySelector('+json.dumps(thought)+').open'),'the thought starts collapsed'
        command('scrollintoview',summary);command('focus',summary);command('press','Enter')
        wait('document.querySelector('+json.dumps(thought)+')?.open && document.querySelector('+json.dumps(thought+' .th-thought-body')+')?.textContent.includes("准备回答") && document.querySelectorAll('+json.dumps(thought+' .th-thought-body strong')+').length===2')
        assert evaluate('document.querySelectorAll('+json.dumps(thought+' .th-thought-body strong')+').length===2 && !!document.querySelector('+json.dumps(thought+' .th-thought-body p')+')'),'recorded sections and their text are visible when expanded'
        dot_colors='(()=>{const root=document.querySelector('+json.dumps(thought)+'),headings=[...root.querySelectorAll(".th-thought-body p:has(>strong:first-child)")],sample=document.createElement("span");sample.style.color="var(--disabled)";root.append(sample);const disabled=getComputedStyle(sample).color;sample.remove();return {dots:headings.map(item=>getComputedStyle(item,"::before").backgroundColor),disabled}})()'
        active_dots=evaluate(dot_colors)
        assert len(active_dots['dots'])==2 and active_dots['dots'][0]==active_dots['disabled'] and active_dots['dots'][1]!=active_dots['disabled'],'only the latest thought heading is active while streaming'
        assert evaluate('(()=>{const p=[...document.querySelectorAll('+json.dumps(thought+' .th-thought-body p')+')].find(item=>item.textContent.includes("读取已记录"));return !!p&&getComputedStyle(p).fontSize==="13px"&&getComputedStyle(p).lineHeight==="18px"})()'),'thought descriptions use the dedicated reading style'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+"),event=task.contentStream.items.find(item=>item.id==='thought-1');event.text+='\\n\\n完成整理。';event.streaming=false;const value=JSON.stringify(data);localStorage.setItem('team-harness.demo.v1',value);window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',newValue:value}));return true})()")
        wait('!document.querySelector('+json.dumps(thought)+')?.hasAttribute("data-thought-active") && document.querySelector('+json.dumps(thought)+')?.textContent.includes("完成整理")')
        settled_dots=evaluate(dot_colors)
        assert len(settled_dots['dots'])==2 and all(color==settled_dots['disabled'] for color in settled_dots['dots']),'all thought headings settle after streaming ends'
        assert evaluate('document.querySelector('+json.dumps(thought)+').open'),'updating a thought preserves its own disclosure state'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+"),event=task.contentStream.items.find(item=>item.id==='thought-1');task.attempt+=1;event.text='**第二次尝试**\\n\\n重新检查。';event.streaming=true;const value=JSON.stringify(data);localStorage.setItem('team-harness.demo.v1',value);window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',newValue:value}));return true})()")
        wait('!!document.querySelector('+json.dumps(thought+'[data-thought-active=true]')+') && !document.querySelector('+json.dumps(thought)+').open')
        command('focus',summary);command('press','Enter');wait('document.querySelector('+json.dumps(thought)+')?.textContent.includes("第二次尝试")')
        assert evaluate('!document.querySelector('+json.dumps(thought)+').textContent.includes("整理结果")'),'a retry cannot inherit the previous attempt text or disclosure'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.contentStream.items.find(item=>item.id==='thought-1').streaming=false;const value=JSON.stringify(data);localStorage.setItem('team-harness.demo.v1',value);window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',newValue:value}));return true})()")
        wait('!document.querySelector('+json.dumps(thought)+')?.hasAttribute("data-thought-active")')
        command('focus',summary);command('press','Enter');wait('!document.querySelector('+json.dumps(thought)+')?.open')
        command('reload');wait('!!document.querySelector('+json.dumps(thought)+')')
        assert evaluate('!document.querySelector('+json.dumps(thought)+').hasAttribute("data-thought-active") && !document.querySelector('+json.dumps(thought)+').open'),'the completed state survives refresh while the disclosure starts closed'
        no_overflow();check(client+' '+str(width)+' thought sections, explicit streaming state, keyboard disclosure and refresh')
