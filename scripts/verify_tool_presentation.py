"""Exercise source-specific tool actions, availability and approval states."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_tool_presentation(command,evaluate,wait,desktop,mobile,no_overflow,check,client):
    click=role_clicker(command)
    command('set','viewport',*(['1440','900'] if client=='desktop' else ['390','844']))
    reset_desktop(desktop,click,wait)
    if client=='mobile':mobile()
    command('fill','[data-primary-editor=true]','工具动作组件测试');command('click','[data-testid=composer-send]')
    wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
    evaluate("""(()=>{const data=STORE,task=data.tasks[0];task.contentStream={schema:1,items:[{id:'intro',type:'chat',text:'开始工具过程。'},{id:'scholar',type:'tool',tool:'browser',title:'检索论文',status:'running',presentation:{source:'search_scholar',detailAvailable:false,approval:{state:'denied',reason:'本地模拟拒绝'}}},{id:'image-search',type:'tool',tool:'browser',title:'搜索图片',status:'succeeded',output:{kind:'browser',title:'图片搜索',summary:'本地搜索结果',query:'示例图片'},presentation:{source:'search_image',detailAvailable:true}},{id:'browser-console',type:'tool',tool:'browser',title:'运行浏览器命令',status:'succeeded',output:{kind:'browser',title:'浏览器',summary:'本地运行'},presentation:{source:'browser',operation:'browser_console_exec',detailAvailable:true}},{id:'readonly-agent',type:'tool',tool:'team',title:'查看子代理',status:'succeeded',output:{kind:'team',summary:'本地记录'},presentation:{source:'agent',readOnly:true,detailAvailable:true}},{id:'mcp-error',type:'tool',tool:'team',title:'调用 MCP',status:'failed',presentation:{source:'mcp',detailAvailable:false}},{id:'answer',type:'answer'}]};delete task.workTrace;task.answer='本地工具过程完成。';task.answerDeliveryKind='result';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE))
    command('reload');turn='[data-turn-id='+json.dumps(task_id)+']';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
    if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('click',toggle)
    batch=turn+' [data-testid=step-group-toggle]';wait('!!document.querySelector('+json.dumps(batch)+')')
    if evaluate('document.querySelector('+json.dumps(batch)+').getAttribute("aria-expanded")==="false"'):command('click',batch)
    scholar=turn+' [data-step-item-id=scholar]';image=turn+' [data-step-item-id=image-search]';readonly=turn+' [data-step-item-id=readonly-agent]';error=turn+' [data-step-item-id=mcp-error]'
    wait('!!document.querySelector('+json.dumps(scholar)+')')
    assert evaluate('(()=>{const el=document.querySelector('+json.dumps(scholar)+');return el.tagName.toLowerCase()==="div" && el.dataset.toolStatus==="denied" && el.getAttribute("aria-busy")==="false" && !!el.querySelector("[data-icon=bookOpen]") && el.parentElement.textContent.includes("未执行 · 已拒绝") && el.parentElement.textContent.includes("本地模拟拒绝")})()'),'denied scholar action is static, identified and not shown as running'
    assert evaluate('document.querySelector('+json.dumps(readonly)+').tagName.toLowerCase()==="div"'),'read-only agent events cannot open another task'
    assert evaluate('!!document.querySelector('+json.dumps(image+' [data-icon=image]')+')'),'image search uses its recorded tool icon'
    evaluate('document.querySelector('+json.dumps(image)+').scrollIntoView({block:"center"})');command('focus',image);command('press','Enter')
    wait("document.querySelector('[data-testid=tool-detail]')?.dataset.toolId==='image-search'")
    assert evaluate("document.querySelector('[data-testid=tool-detail]').textContent.includes('本地搜索结果')"),'available detail resolves the selected event'
    command('click','[data-testid=resource-tabs] .th-resource-tab-close');wait("!document.querySelector('[data-testid=tool-detail]')")
    evaluate('document.querySelector('+json.dumps(error)+').scrollIntoView({block:"center"})');command('click',error)
    wait("document.querySelector('[data-testid=tool-detail]')?.dataset.toolId==='mcp-error'")
    no_overflow();command('click','[data-testid=resource-tabs] .th-resource-tab-close');command('reload')
    wait('!!document.querySelector('+json.dumps(toggle)+')')
    if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):command('click',toggle)
    wait('!!document.querySelector('+json.dumps(batch)+')')
    if evaluate('document.querySelector('+json.dumps(batch)+').getAttribute("aria-expanded")==="false"'):command('click',batch)
    wait('document.querySelector('+json.dumps(scholar)+')?.dataset.toolStatus==="denied"')
    check(client+' source tool icons, unavailable details, approval states, keyboard navigation and refresh')
