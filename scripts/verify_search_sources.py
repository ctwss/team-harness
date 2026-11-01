"""Saved search metadata opens its own attempt-scoped reader on both clients."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_search_sources(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1416','827'] if client=='desktop' else ['390','844']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        example='[data-testid=assistant-example-demo-research]'
        if client=='desktop':command('click','details:has('+example+') > summary')
        else:command('click','.mobile-examples-toggle')
        command('scrollintoview',example);command('click',example)
        wait("!!document.querySelector('[data-primary-editor=true]')?.dataset.editorSource")
        command('focus','[data-primary-editor=true]');command('press','Enter')
        wait(f"{STORE}.tasks[0].manusScenario==='research' && {STORE}.tasks[0].status==='succeeded'")
        task=evaluate(f'{STORE}.tasks[0].id')
        trigger='[data-turn-id='+json.dumps(task)+'] [data-testid=search-sources-trigger]'
        wait('!!document.querySelector('+json.dumps(trigger)+')')
        command('scrollintoview',trigger)
        assert evaluate('document.querySelectorAll('+json.dumps(trigger+' .th-search-source-icon')+').length===3'),'only the three explicit mock citation domains appear'
        assert evaluate('!document.querySelector('+json.dumps(trigger+' img')+')'),'opening a conversation does not fetch a remote favicon'
        command('focus',trigger);command('press','Enter')
        panel='[data-testid=search-sources-panel]'
        wait('!!document.querySelector('+json.dumps(panel)+')')
        assert evaluate('document.querySelector('+json.dumps(panel)+').textContent.includes("本地模拟")'),'the example cannot be mistaken for a live search'
        assert evaluate('document.querySelectorAll('+json.dumps(panel+' [data-search-result]')+').length===15'),'the source workspace displays the saved result list'
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(panel+' [data-search-result]')+')).every(a=>a.target==="_blank" && a.rel.includes("noopener") && a.rel.includes("noreferrer"))'),'recorded links open safely only when selected'
        assert evaluate('!!document.querySelector("[data-resource-tab^=sources][aria-selected=true]")'),'source reader has its own resource identity'
        no_overflow();command('press','Escape');wait('!document.querySelector('+json.dumps(panel)+')')
        if client=='mobile':wait('document.activeElement===document.querySelector('+json.dumps(trigger)+')')
        command('reload');wait('!!document.querySelector('+json.dumps(trigger)+')')
        command('scrollintoview',trigger);command('click',trigger);wait('!!document.querySelector('+json.dumps(panel)+')')
        assert evaluate('document.querySelectorAll('+json.dumps(panel+' [data-search-result]')+').length===15'),'saved sources survive refresh'
        command('press','Escape');wait('!document.querySelector('+json.dumps(panel)+')')
        for state,text in [('loading','正在读取来源'),('error','来源结果不可用')]:
            evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+"),answer=task.contentStream.items.find(item=>item.type==='answer');answer.searchSources.state="+json.dumps(state)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
            command('reload');wait('!!document.querySelector('+json.dumps(trigger)+')')
            command('scrollintoview',trigger);command('click',trigger);wait('!!document.querySelector('+json.dumps(panel)+')')
            if state=='loading':assert evaluate('document.querySelector('+json.dumps(panel+' [role=status]')+').getAttribute("aria-label").includes('+json.dumps(text,ensure_ascii=False)+')')
            else:assert evaluate('document.querySelector('+json.dumps(panel)+').textContent.includes('+json.dumps(text,ensure_ascii=False)+')')
            command('press','Escape');wait('!document.querySelector('+json.dumps(panel)+')')
        # A later attempt must not make the old reply open the new result list.
        evaluate("""(()=>{const data=STORE,task=data.tasks.find(item=>item.id===TASK),answer=task.contentStream.items.find(item=>item.type==='answer');answer.searchSources.state='ready';task.attemptHistory=[structuredClone(Object.fromEntries(['attempt','status','started','step','answer','answerDeliveryKind','answerContents','contentStream','events'].filter(key=>task[key]!==undefined).map(key=>[key,task[key]])))];task.attempt=2;answer.id+='-retry';answer.searchSources.results[0].title='第二次尝试的来源';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()""".replace('STORE',STORE).replace('TASK',json.dumps(task)))
        command('reload');wait("!!document.querySelector('[data-testid=attempt-history]')")
        command('click','[data-testid=attempt-history]>summary');command('click','[data-attempt-history="1"]>summary')
        old='[data-attempt-history="1"] [data-testid=search-sources-trigger]'
        command('scrollintoview',old);command('focus',old);command('press','Enter');wait('!!document.querySelector('+json.dumps(panel)+')')
        assert evaluate('document.querySelector('+json.dumps(panel+' [data-search-result]')+').textContent.includes("Client-side storage")'),'historical reply reads its original attempt'
        old_tab=evaluate('document.querySelector("[data-resource-tab^=sources][aria-selected=true]").dataset.resourceTab')
        command('press','Escape');wait('!document.querySelector('+json.dumps(panel)+')')
        latest=trigger+':not([data-attempt-history] *)';command('scrollintoview',latest);command('click',latest);wait('!!document.querySelector('+json.dumps(panel)+')')
        assert evaluate('document.querySelector('+json.dumps(panel+' [data-search-result]')+').textContent.includes("第二次尝试")'),'current reply reads its own source results'
        assert evaluate('document.querySelector("[data-resource-tab^=sources][aria-selected=true]").dataset.resourceTab')!=old_tab,'both attempts use distinct reader identities'
        command('press','Escape');wait('!document.querySelector('+json.dumps(panel)+')')
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.contentStream.items.find(item=>item.type==='answer').readOnly=true;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
        command('reload');wait("!!document.querySelector('[data-testid=conversation-page]')")
        assert evaluate('!document.querySelector('+json.dumps(latest)+')'),'read-only answers hide the citation control'
        no_overflow();check(client+' source trigger, scoped reader, saved results, refresh and loading/error/read-only states')
