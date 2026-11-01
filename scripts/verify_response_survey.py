"""Explicit five-star survey stays local and is tied to one finished attempt."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_response_survey(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','解释一个简单概念');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        task=f"{STORE}.tasks.find(task=>task.id==={json.dumps(task_id)})"
        turn='[data-turn-id="'+task_id+'"]';panel=turn+' [data-testid=response-survey]'
        def inject(survey):
            evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.responseSurvey="+json.dumps(survey)+";delete task.reaction;delete task.responseFeedback;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
            command('reload');wait('!!document.querySelector('+json.dumps(turn+' [data-testid=ai-answer]')+')')
        inject({'attempt':1,'status':'offered','allowCollectInfo':True,'readOnly':True})
        assert evaluate('!document.querySelector('+json.dumps(panel)+')'),'read-only surveys are not interactive'
        inject({'attempt':1,'status':'offered','allowCollectInfo':True})
        wait('!!document.querySelector('+json.dumps(panel+' [data-survey-score="2"]')+')')
        command('fill','[data-primary-editor=true]','保留问卷草稿')
        star=panel+' [data-survey-score="2"]';command('scrollintoview',star);command('focus',star);command('press','Enter')
        wait(task+".responseSurvey?.status==='rated' && "+task+".responseSurvey?.score===2")
        assert evaluate('!document.querySelector('+json.dumps(turn+' [aria-label="有帮助"]')+')'),'a survey score replaces duplicate reaction actions'
        command('click',panel+' [data-survey-score="5"]');wait(task+'.responseSurvey?.score===5')
        assert evaluate('!document.querySelector('+json.dumps(panel+' select')+')'),'the issue selector belongs to low scores'
        command('click',panel+' [data-survey-score="2"]');wait(task+'.responseSurvey?.score===2')
        command('select',panel+' select','bug');command('fill',panel+' textarea','希望改善执行过程')
        command('uncheck',panel+' input[type=checkbox]');command('click',panel+' .th-survey-submit')
        wait('!document.querySelector('+json.dumps(panel)+')')
        assert evaluate(task+".responseSurvey?.status==='submitted' && "+task+".responseSurvey?.score===2 && "+task+".responseSurvey?.issue==='bug' && "+task+".responseSurvey?.comment==='希望改善执行过程' && "+task+".responseSurvey?.allowCollectInfo===false")
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留问卷草稿'")
        command('reload');wait('!!document.querySelector('+json.dumps(turn+' [data-testid=ai-answer]')+')')
        assert evaluate('!document.querySelector('+json.dumps(panel)+') && '+task+".responseSurvey?.status==='submitted'"),'submitted local survey remains completed after reload'
        inject({'attempt':1,'status':'offered','allowCollectInfo':True})
        star=panel+' [data-survey-score="4"]';wait('!!document.querySelector('+json.dumps(star)+')');command('scrollintoview',star);command('click',star)
        wait(task+".responseSurvey?.status==='rated'");click('跳过说明');wait(task+".responseSurvey?.status==='skipped'")
        assert evaluate('!document.querySelector('+json.dumps(panel)+')')
        no_overflow();check(client+' survey rating, issue, local submit, skip, read-only and draft preservation')
