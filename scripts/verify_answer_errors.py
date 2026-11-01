"""Recorded assistant errors keep raw data while the two clients share display rules."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_answer_errors(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地错误状态示例');command('press','Enter')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task=evaluate(f'{STORE}.tasks[0].id')
        answer='[data-turn-id='+json.dumps(task)+'] [data-testid=ai-answer]'
        scenarios=[
            ('common_error',' [internal] Internal server error. ',None,'请稍后重试。'),
            ('common_error','internal server error: upstream unavailable',None,'internal server error: upstream unavailable'),
            ('common_error','internal server error','已记录的结构化答复','已记录的结构化答复'),
            ('quota_limit','原始错误内容','不应显示的旧正文','积分已用完，请获取更多积分后继续使用。'),
            ('other_provider_error','internal server error',None,'internal server error'),
        ]
        for kind,raw,block,expected in scenarios:
            evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.answer.text="+json.dumps(raw,ensure_ascii=False)+";task.answer.deliveryKind='result';task.contentStream={schema:1,items:[{id:'recorded-answer',type:'answer',errorType:"+json.dumps(kind)+"}]};"+("delete task.answer.contents;" if block is None else "task.answer.contents={schema:1,blocks:[{id:'recorded-text',type:'text',value:"+json.dumps(block,ensure_ascii=False)+"}]};")+"localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
            command('reload');wait('document.querySelector('+json.dumps(answer)+')?.textContent.includes('+json.dumps(expected,ensure_ascii=False)+')')
            if kind=='quota_limit':
                assert evaluate('!document.querySelector('+json.dumps(answer)+').textContent.includes("不应显示的旧正文")'),'quota display hides stale structured content'
                assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task)}).answer.contents.blocks[0].value==='不应显示的旧正文'"),'display does not rewrite the original record'
        no_overflow();check(client+' recorded internal and quota errors, exact matching and raw-data preservation')
