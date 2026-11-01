"""History navigation and reader ownership, using only the verifier's isolated browser."""
from verify_helpers import conversation_tool, reset_desktop, role_clicker
import json

def verify_navigation(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check):
    first_prompt_visible="""(()=>{const transcript=document.querySelector('[data-testid=chat-transcript]'),prompt=document.querySelector('[data-turn-id=nav-0] [data-user-message]');if(!transcript||!prompt)return false;let port=transcript.parentElement;while(port&&!['auto','scroll'].includes(getComputedStyle(port).overflowY))port=port.parentElement;if(!port)return false;const viewport=port.getBoundingClientRect(),target=prompt.getBoundingClientRect();return target.top>=viewport.top-1&&target.bottom<=viewport.bottom})()"""
    def manual_reading():
        for control in ['keyboard','touch']:
            # Deliver input before the next streaming layout; synthetic events avoid browser scroll timing.
            before=evaluate("""(()=>{const root=document.querySelector('[data-testid=chat-transcript]');let port=root.parentElement;while(port&&!['auto','scroll'].includes(getComputedStyle(port).overflowY))port=port.parentElement;port.scrollTop-=60;
                if("""+json.dumps(control)+"""==='keyboard')port.dispatchEvent(new KeyboardEvent('keydown',{key:'PageDown',bubbles:true}));
                else for(const [type,y] of [['touchstart',200],['touchmove',60]]){const event=new Event(type);Object.defineProperty(event,'touches',{value:[{clientY:y}]});port.dispatchEvent(event)}
                return port.scrollTop})()""")
            wait("!!document.querySelector('[data-testid=chat-latest][aria-label=回到最新消息]')")
            evaluate("document.querySelector('[data-turn-id=nav-49] [data-testid=ai-answer]').append(document.createTextNode('追加流式内容。'.repeat(1000)))")
            # Wait for ResizeObserver and its animation frame without a fixed delay.
            after=evaluate("""new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const root=document.querySelector('[data-testid=chat-transcript]');let port=root.parentElement;while(port&&!['auto','scroll'].includes(getComputedStyle(port).overflowY))port=port.parentElement;resolve(port.scrollTop)})))""")
            assert abs(after-before)<=2, control+' input lost reading position on streaming growth'
            command('find','role','button','click','--name','回到最新消息','--exact')
            wait("!document.querySelector('[data-testid=chat-latest][aria-label=回到最新消息]')")
    def fixture(count):
        evaluate("""(()=>{const s=JSON.parse(localStorage.getItem('team-harness.demo.v1'));s.tasks=Array.from({length:"""+str(count)+"""},(_,i)=>({id:'nav-'+i,title:'历史定位 '+(i+1),prompt:'第 '+(i+1)+' 轮：检查界面布局',answer:{text:('定位阅读内容 '+(i+1)+'。\\n\\n').repeat(20)},contentStream:{schema:1,items:[{id:'nav-answer-'+i,type:'answer'}]},botId:'developer',machineId:'workstation',runtimeId:'runtime-workstation-codex',status:'succeeded',started:0,step:4,attempt:1,failFirst:false,chatOnly:true,parentTaskId:i?'nav-'+(i-1):undefined}));s.artifacts=[];s.messages=[];s.conversations=[];s.conversationWork=[];s.revision++;localStorage.setItem('team-harness.demo.v1',JSON.stringify(s));return true})()""")
    click = role_clicker(command)
    command('set','viewport','1440','900');reset_desktop(desktop, click, wait)
    fixture(1000);desktop('task/nav-999');command('reload')
    wait("!!document.querySelector('nav[aria-label=轮次] [aria-current=true]')")
    assert evaluate("document.querySelectorAll('nav[aria-label=轮次] button').length<60")
    last=command('eval',"document.querySelector('nav[aria-label=轮次] [aria-current=true]').getAttribute('aria-label')")
    assert '1000' in str(last)
    evaluate("document.querySelector('nav[aria-label=轮次] > div').scrollTop=0")
    wait("!!document.querySelector('nav[aria-label=轮次] button[tabindex=\"0\"]')")
    command('focus','nav[aria-label=轮次] [aria-current=true]');command('press','Home');command('press','Enter')
    wait(first_prompt_visible)
    wait("document.querySelector('nav[aria-label=轮次] [aria-current=true]')?.getAttribute('aria-label').includes(' 1 ')")
    # Focus opens the list; close it before separately exercising pointer hover.
    command('press','Escape')
    wait("!document.querySelector('[data-testid=turn-rail-list]')")
    command('hover','nav[aria-label=轮次] button:first-of-type')
    wait("!!document.querySelector('[data-testid=turn-rail-list] [data-turn-rail-id=nav-0]')")
    assert evaluate("document.querySelector('[data-testid=turn-rail-list]').textContent.includes('第 1 轮：检查界面布局')")
    assert evaluate("document.querySelectorAll('[data-testid=turn-rail-list] button').length<20"), 'the hover list stays windowed for a thousand turns'
    command('click','[data-turn-rail-id=nav-1]')
    wait("document.querySelector('nav[aria-label=轮次] [aria-current=true]')?.getAttribute('aria-label').includes(' 2 ')")
    assert evaluate("!document.querySelector('[data-testid=turn-rail-list]') && document.activeElement?.matches('nav[aria-label=轮次]')"), 'selection closes the flyout without losing keyboard focus'
    command('focus','nav[aria-label=轮次] [aria-current=true]')
    wait("!!document.querySelector('[data-testid=turn-rail-list]')")
    command('click','[data-turn-rail-id=nav-0]')
    wait(first_prompt_visible)
    command('focus','nav[aria-label=轮次] [aria-current=true]')
    wait("!!document.querySelector('[data-testid=turn-rail-list]')")
    command('focus','[data-turn-rail-id=nav-0]');command('press','Escape')
    assert evaluate("!document.querySelector('[data-testid=turn-rail-list]') && document.activeElement?.getAttribute('aria-label').includes(' 1 ')") , 'Escape closes the history list and restores focus to its active marker'
    # The transcript is windowed: resize the rendered tail below the reader,
    # rather than a distant turn that is intentionally absent from the DOM.
    before=evaluate("document.querySelector('[data-chat-scroll]').scrollTop")
    assert evaluate("document.querySelectorAll('[data-turn-id]').length<=60 && !document.querySelector('[data-turn-id=nav-999]')")
    evaluate("(()=>{const turns=[...document.querySelectorAll('[data-turn-id]')],last=turns.at(-1);last.querySelector('[data-testid=ai-answer]').append(document.createTextNode('追加输出'.repeat(100)));return true})()")
    evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))")
    assert abs(evaluate("document.querySelector('[data-chat-scroll]').scrollTop")-before)<=2
    command('find','role','button','click','--name','全部任务','--exact')
    wait("location.hash==='#/tasks' && document.querySelectorAll('[data-conversation-id]').length===1")
    command('click','[data-conversation-id=nav-0]')
    wait(first_prompt_visible)
    wait("document.querySelector('nav[aria-label=轮次] [aria-current=true]')?.getAttribute('aria-label').includes(' 1 ')")
    command('find','role','button','click','--name','回到最新消息','--exact')
    wait("document.querySelector('nav[aria-label=轮次] [aria-current=true]')?.getAttribute('aria-label').includes('1000')")
    command('set','media','light','reduced-motion')
    command('focus','nav[aria-label=轮次] [aria-current=true]');command('press','Home');command('press','Enter')
    wait(first_prompt_visible)
    command('set','media','light')
    fixture(50);desktop('task/nav-49');command('reload');wait("!!document.querySelector('nav[aria-label=轮次]')")
    no_overflow();screenshot('conversation/desktop-navigation.png')
    manual_reading()
    command('set','viewport','600','900')
    wait("!!document.querySelector('main [aria-label=轮次]')&&!document.querySelector('nav[aria-label=轮次]')")
    command('click','main [aria-label=轮次]')
    wait("!!document.querySelector('[data-turn-list] [aria-current=true]')")
    command('press','Escape')
    command('set','viewport','390','844');mobile('task','?id=nav-49')
    command('fill','[data-primary-editor=true]','导航保留草稿')
    wait("document.querySelector('[data-turn-id=nav-49]').getBoundingClientRect().bottom<=document.querySelector('.input-dock').getBoundingClientRect().top+1")
    conversation_tool(command,evaluate,wait,'轮次')
    wait("!!document.querySelector('.turn-sheet [aria-current=true]')")
    wait("(()=>{const current=document.querySelector('.turn-sheet [aria-current=true]'),list=document.querySelector('.turn-list');return current.textContent.includes('第 50 轮')&&current.getBoundingClientRect().top>=list.getBoundingClientRect().top&&current.getBoundingClientRect().bottom<=list.getBoundingClientRect().bottom})()")
    assert evaluate("document.querySelector('.turn-sheet').getBoundingClientRect().height<=innerHeight*.7+1")
    screenshot('conversation/mobile-navigation.png')
    command('press','Escape')
    manual_reading()
    conversation_tool(command,evaluate,wait,'轮次')
    command('click','.turn-list [role=button]:first-child')
    wait("!document.querySelector('.turn-sheet')")
    wait(first_prompt_visible)
    assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='导航保留草稿'")
    command('find','role','button','click','--name','主导航','--exact')
    wait("!!document.querySelector('.mask.is-open .drawer') && document.querySelector('.drawer').getAnimations({subtree:true}).every(a=>a.playState==='finished')")
    command('find','role','button','click','--name','全部任务','--exact')
    wait("document.querySelectorAll('[data-conversation-id]').length===1")
    command('click','[data-conversation-id=nav-0]')
    wait(first_prompt_visible)
    assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='导航保留草稿'")
    conversation_tool(command,evaluate,wait,'轮次');command('press','Escape')
    wait("!document.querySelector('.turn-sheet')")
    assert evaluate("document.activeElement.getAttribute('aria-label')==='任务操作'")
    # Tablet toolbar owns the entry; its target must stay usable beside other controls.
    command('set','viewport','834','1112')
    wait("!!document.querySelector('.topbar [aria-label=轮次]')")
    assert evaluate("(()=>{const button=document.querySelector('.topbar [aria-label=轮次]'),r=button.getBoundingClientRect(),bar=document.querySelector('.topbar').getBoundingClientRect();return r.width>=44&&r.height>=44&&r.left>=bar.left&&r.right<=bar.right&&r.top>=bar.top&&r.bottom<=bar.bottom&&button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()"), 'tablet turn entry must be visible and unobstructed'
    conversation_tool(command,evaluate,wait,'轮次')
    wait("!!document.querySelector('.turn-sheet [aria-current=true]')")
    wait("!document.querySelector('.turn-mask.ms-popover-enter-active') && document.querySelector('.turn-sheet').getAnimations().every(a=>a.playState==='finished')")
    assert evaluate("(()=>{const r=document.querySelector('.turn-sheet').getBoundingClientRect();return r.width<=480&&r.left>=16&&r.right<=innerWidth-16&&r.top>=16&&r.bottom<=innerHeight-16})()"), 'tablet list must be bounded inside the viewport'
    # Rotation can remove the original trigger while its dialog is still open.
    command('set','viewport','390','844')
    wait("!document.querySelector('.topbar [aria-label=轮次]')")
    command('press','Escape')
    wait("!document.querySelector('.turn-sheet')")
    assert evaluate("document.activeElement.getAttribute('aria-label')==='任务操作'"), 'rotation must restore focus to the compact entry'
    command('set','viewport','390','568');no_overflow()
    conversation_tool(command,evaluate,wait,'轮次')
    wait("!document.querySelector('.turn-mask.ms-popover-enter-active') && document.querySelector('.turn-sheet').getAnimations().every(a=>a.playState==='finished')")
    assert evaluate("document.querySelector('.turn-sheet').getBoundingClientRect().bottom<=innerHeight+1")
    command('click','.turn-sheet .turn-latest')
    check('DSH rail: 1000 turns with <60 marks, keyboard/hover, reduced motion and retained reading; mobile 50-turn sheet, jump, draft, focus and short viewport')
