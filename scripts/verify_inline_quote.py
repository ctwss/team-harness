"""Inline quotes use their fixed stored source and do not duplicate trailing references."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker, install_long_fixture


def verify_inline_quote(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    command('set','viewport','1440','900');reset_desktop(desktop,click,wait);install_long_fixture(command,evaluate,wait)
    task='example-project-32'
    evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+"),source=task.references[0];if(!source)throw Error('missing reference');const parts=[{kind:'text',text:'依据 '},{kind:'quote',referenceId:source.id,label:'当前摘录',quote:source.summary,source:{prefix:'前'.repeat(30),suffix:'后'.repeat(30)}},{kind:'text',text:' 和 '},{kind:'quote',referenceId:'missing',label:'失效摘录',quote:'没有来源'},{kind:'text',text:'。'}];task.prompt='依据 当前摘录 和 失效摘录。';task.inlineContents={schema:1,parts};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
    command('reload');wait('window.__TEAM_APP__?.ready === true')
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,700)]:
        command('set','viewport',str(width),str(height))
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        root='[data-turn-id="'+task+'"]';quote=root+' [data-inline-kind=quote]';good=quote+':first-of-type button';missing=quote+':last-of-type'
        wait('document.querySelectorAll('+json.dumps(quote)+').length===2')
        assert evaluate('!document.querySelector('+json.dumps(missing)+').querySelector("button")'),'missing source has no fake open action'
        assert evaluate('(()=>{const task='+STORE+'.tasks.find(item=>item.id==='+json.dumps(task)+'),id=task.references[0].id;return !Array.from(document.querySelectorAll('+json.dumps(root+' [data-presentation=message] [data-reference-id]')+')).some(e=>e.dataset.referenceId===id)})()'),'the same source is not repeated as a trailing reference'
        command('scrollintoview',good)
        command('hover',good);wait("!!document.querySelector('[data-testid=reference-hover] [data-reference-hover-open]')")
        assert evaluate("(()=>{const p=document.querySelector('[data-testid=reference-hover] p'),q=p?.querySelector('[data-reference-quote]');return !!q&&p.textContent==='…'+'前'.repeat(24)+q.textContent+'后'.repeat(24)+'…'&&!p.querySelector('img')})()"),'only explicitly recorded context surrounds the highlighted quote, with bounded text'
        command('focus',good);command('press','Enter')
        preview='aside[data-open=true]' if client=='desktop' else '.mobile-preview'
        wait('!!document.querySelector('+json.dumps(preview)+')')
        assert evaluate('document.querySelector('+json.dumps(preview)+').textContent.includes("v2")'),'quote opens the fixed source version'
        close=preview+(' header button[aria-label=关闭]' if client=='desktop' else ' .preview-head [role=button][aria-label=关闭]')
        command('click',close);wait('!document.querySelector('+json.dumps(preview)+')')
        wait('document.activeElement===document.querySelector('+json.dumps(good)+')')
        command('reload');wait('!!document.querySelector('+json.dumps(good)+')')
        no_overflow();check(client+' '+str(width)+': inline quote identity, fixed source, missing source, focus and reload')
