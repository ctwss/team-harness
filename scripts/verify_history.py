"""Exercise bounded rendering through both compiled clients with 160 actual turns."""


def history_fixture():
    return """(()=>{const data=JSON.parse(localStorage.getItem('team-harness.demo.v1')),base=data.tasks[0],now=Date.now()-2000000;
    const tasks=Array.from({length:160},(_,i)=>{const id='history-'+(i+1),started=now+i*10000;return {id,title:'历史轮次 '+(i+1),prompt:'历史轮次 '+(i+1),botId:base.botId,machineId:base.machineId,runtimeId:base.runtimeId,status:'succeeded',started,step:4,attempt:1,failFirst:false,chatOnly:false,answer:{text:'第 '+(i+1)+' 轮的最终回复。\\n\\n阅读内容与过程在窗口切换后保持稳定。',deliveryKind:'result'},events:[{status:'running',at:started},{status:'succeeded',at:started+8000}],...(i?{parentTaskId:'history-'+i}:{}),...(i%20===0?{milestone:{title:'历史章节 '+(i/20+1),summary:'验证完整目录跨窗口定位'}}:{}),contentStream:{schema:1,items:[{id:id+':read',type:'tool',tool:'file',title:'读取资料',status:'succeeded'},{id:id+':answer',type:'answer'}]}}});
    const first={...data.artifacts[0],id:'history-source',taskId:'history-1',title:'第一轮固定成果',content:'# 第一轮固定成果',version:1,kind:'document',development:undefined,presentation:undefined,previousArtifactId:undefined,approved:false,reviewRequired:false,references:[]};
    const reference={schema:1,id:'history-source:document',conversationId:'history-1',taskId:'history-1',contentId:'history-1:artifact:history-source',artifactId:'history-source',version:1,title:first.title,summary:first.content};
    const last={...first,id:'history-last',taskId:'history-160',title:'最新成果',references:[reference]};tasks[0].artifactId=first.id;tasks[0].contentStream.items.push({id:'history-1:artifact',type:'artifact',artifactId:first.id});tasks[159].artifactId=last.id;tasks[159].contentStream.items.push({id:'history-160:artifact',type:'artifact',artifactId:last.id});
    data.tasks.push(...tasks);data.artifacts.push(first,last);localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()"""


def verify_history(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    from verify_helpers import reset_both,reset_desktop,role_clicker
    fixture=history_fixture()
    for client in clients:
        phone=client=='mobile'
        if clients==('desktop',):reset_desktop(desktop,role_clicker(command),wait)
        else:reset_both(desktop,mobile,role_clicker(command),wait)
        command('set','viewport',*(['834','1194'] if phone else ['1440','900']))
        desktop()
        evaluate(fixture)
        command('reload');wait('window.__TEAM_APP__?.ready === true')
        def visit():
            mobile('task','?id=history-160') if phone else desktop('task/history-160')
            wait("document.querySelectorAll('[data-turn-id]').length===60")
        visit()
        assert evaluate("!!document.querySelector('[data-turn-id=history-160]')&&!document.querySelector('[data-turn-id=history-1]')")
        no_overflow();screenshot('manus-architecture-20261024/'+client+'-history-tail.png')
        # Fixed artifact source opens a target evicted from the initial window.
        command('click','[data-testid=turn-sources]>summary')
        wait("document.querySelector('[data-testid=turn-sources]').open")
        command('click','[data-testid=turn-sources] :is(button,[role=button])')
        wait("!!document.querySelector('[data-testid=document-preview]')")
        wait("document.getAnimations().every(a=>a.effect?.getTiming().iterations===Infinity||a.playState==='finished')")
        command('click','[data-testid=artifact-provenance] :is(button,[role=button]):first-child')
        wait("!!document.querySelector('[data-turn-id=history-1]')")
        if not phone:
            command('click','aside[data-open=true] header [aria-label=关闭]')
            wait("!document.querySelector('aside[data-open=true]')")
        wait("(()=>{const n=document.querySelector('[data-turn-id=history-1]');return n.getBoundingClientRect().top>=0&&n.getBoundingClientRect().top<250})()")
        assert evaluate("document.querySelectorAll('[data-turn-id]').length===60")
        # Persist explicit process and group choices across eviction.
        command('click','[data-turn-id=history-1] [data-testid=progress-toggle]')
        wait("document.getAnimations().every(a=>a.effect?.getTiming().iterations===Infinity||a.playState==='finished')")
        command('scrollintoview','[data-turn-id=history-1] [data-testid=step-group-toggle]')
        wait("(()=>{const b=document.querySelector('[data-turn-id=history-1] [data-testid=step-group-toggle]'),r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()")
        command('click','[data-turn-id=history-1] [data-testid=step-group-toggle]')
        wait("!!document.querySelector('[data-turn-id=history-1] [data-step-item-id]')")
        command('click','[data-testid=chat-latest]')
        wait("!!document.querySelector('[data-turn-id=history-160]')&&!document.querySelector('[data-turn-id=history-1]')")
        command('click','[data-testid=project-outline]>summary')
        command('click','[data-testid=project-outline] nav section:first-child>:is(button,[role=button]):first-child')
        wait("document.querySelector('[data-turn-id=history-1] [data-testid=progress-toggle]')?.getAttribute('aria-expanded')==='true'")
        assert evaluate("document.querySelector('[data-turn-id=history-1] [data-testid=step-group-toggle]').getAttribute('aria-expanded')==='true'")
        # Competing source jumps use the last request after the framework commit.
        evaluate("(()=>{const root=document.querySelector('[data-testid=chat-transcript]');for(const id of ['history-90','history-141'])root.dispatchEvent(new CustomEvent('team-chat-reveal',{detail:{id,handled:false}}));return true})()")
        wait("(()=>{const n=document.querySelector('[data-turn-id=history-141]');return n&&n.getBoundingClientRect().top>=0&&n.getBoundingClientRect().top<250})()")
        command('click','[data-testid=project-outline]>summary')
        command('click','[data-testid=project-outline] nav section:first-child>:is(button,[role=button]):first-child')
        wait("!!document.querySelector('[data-turn-id=history-1]')&&!document.querySelector('[data-turn-id=history-141]')")
        # Move one page forward; the visible last part of the old window stays anchored.
        command('focus','[data-history-load=later]')
        anchor="document.querySelector('[data-turn-id=history-60]')"
        before=evaluate(anchor+'.getBoundingClientRect().top')
        command('press','Enter')
        wait("!!document.querySelector('[data-turn-id=history-80]')&&!document.querySelector('[data-turn-id=history-1]')")
        wait("Math.abs("+anchor+".getBoundingClientRect().top-"+str(before)+")<=4")
        after=evaluate(anchor+'.getBoundingClientRect().top')
        assert abs(before-after)<=4,('forward history anchor drift',before,after)
        # Load earlier at the head and retain the first mounted message's viewport offset.
        command('focus','[data-history-load=earlier]')
        anchor="document.querySelector('[data-turn-id=history-21]')"
        before=evaluate(anchor+'.getBoundingClientRect().top')
        command('press','Enter')
        wait("!!document.querySelector('[data-turn-id=history-1]')&&!document.querySelector('[data-turn-id=history-80]')")
        wait("Math.abs("+anchor+".getBoundingClientRect().top-"+str(before)+")<=4")
        after=evaluate(anchor+'.getBoundingClientRect().top')
        assert abs(before-after)<=4,('backward history anchor drift',before,after)
        assert evaluate("document.activeElement!==document.body"),'evicted page controls return keyboard focus to an anchor'
        assert evaluate("document.querySelectorAll('[data-turn-id]').length===60")
        # Navigate to a middle chapter, leave and return without reloading the runtime.
        command('click','[data-testid=project-outline]>summary')
        command('click','[data-testid=project-outline] nav section:nth-child(4)>:is(button,[role=button]):first-child')
        wait("(()=>{const n=document.querySelector('[data-turn-id=history-61]');return n&&n.getBoundingClientRect().top>=0&&n.getBoundingClientRect().top<250})()")
        if not phone:evaluate("(async()=>{const s=document.querySelector('[data-chat-scroll]');let last=-1,stable=0;for(let i=0;i<180;i++){await new Promise(requestAnimationFrame);const current=s.scrollTop;stable=Math.abs(current-last)<.1?stable+1:0;if(stable>=5)return;last=current}throw Error('history scroll did not settle')})()")
        before=evaluate("document.querySelector('[data-turn-id=history-61]').getBoundingClientRect().top")
        if not phone:
            command('reload')
            wait("!!document.querySelector('[data-turn-id=history-61]') && !document.querySelector('[data-turn-id=history-160]')")
            wait("Math.abs(document.querySelector('[data-turn-id=history-61]').getBoundingClientRect().top-("+str(before)+"))<=4")
            assert evaluate("document.querySelectorAll('[data-turn-id]').length===60"), 'reload keeps the historical render window bounded'
            check('desktop 160-turn history restores the evicted middle window and anchor after reload')
        if phone:
            evaluate("location.hash='#/pages/index/index'")
            wait("!document.querySelector('[data-testid=chat-transcript]')")
            evaluate("location.hash='#/pages/task/index?id=history-160'")
        else:
            desktop('overview');desktop('task/history-160')
        wait("!!document.querySelector('[data-turn-id=history-61]')")
        wait("Math.abs(document.querySelector('[data-turn-id=history-61]').getBoundingClientRect().top-"+str(before)+")<=4")
        assert evaluate("!document.querySelector('[data-turn-id=history-160]')")
        command('fill','[data-primary-editor=true]','在阅读历史时继续追问')
        count=evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.length")
        command('press','Enter')
        wait("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.length>"+str(count))
        wait("location.hash.includes('task') && !!document.querySelector('[data-testid=chat-latest]')")
        if phone:
            assert evaluate("(()=>{const b=document.querySelector('[data-testid=chat-latest]'),h=b.closest('.topbar'),t=document.querySelector('[data-testid=chat-transcript]');return !!h&&!t.contains(b)&&b.getBoundingClientRect().height>=44})()"),'mobile latest control remains in the toolbar and does not cover transcript content'
            command('set','viewport','390','844')
            wait("(()=>{const b=document.querySelector('[data-testid=chat-latest]');if(!b)return false;const r=b.getBoundingClientRect();return r.width>=44&&r.left>=0&&r.right<=innerWidth})()")
            no_overflow()
            command('set','viewport','834','1194')
        else:
            assert evaluate("(()=>{const b=document.querySelector('[data-testid=chat-latest]'),r=b.getBoundingClientRect(),t=document.querySelector('[data-testid=chat-transcript]').getBoundingClientRect();return b.getAttribute('aria-label')==='回到最新消息'&&Math.abs(r.right-t.right)<=24&&r.width<=44})()"),'desktop latest control stays at the transcript edge with an accessible name'
        assert evaluate("!!document.querySelector('[data-turn-id=history-61]')"),'new turn must preserve the current historical window'
        wait("Math.abs(document.querySelector('[data-turn-id=history-61]').getBoundingClientRect().top-"+str(before)+")<=4")
        command('click','[data-testid=chat-latest]')
        wait("!document.querySelector('[data-turn-id=history-61]')&&!!document.querySelector('[data-turn-id=history-160]')")
        wait("document.querySelectorAll('[data-turn-id]').length<=60")
        no_overflow();screenshot('manus-architecture-20261024/'+client+'-history-loaded.png')
        if phone:evaluate("location.hash='#/pages/task/index?id=history-20'")
        else:desktop('task/history-20')
        wait("document.querySelectorAll('[data-turn-id]').length===20&&!!document.querySelector('[data-turn-id=history-20]')")
        assert evaluate("!document.querySelector('[data-turn-id=history-160]')"),'older branch never renders newer history'
        check(client+' 160-turn bounded history, fixed source and chapter jumps, bidirectional anchors, disclosures, reading restoration and live tail')
