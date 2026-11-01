"""Recorded message times show their full value on hover, focus and touch."""
import json
from verify_helpers import reset_desktop,role_clicker, install_long_fixture


def verify_time_tooltip(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command);command('set','viewport','1440','900');reset_desktop(desktop,click,wait);install_long_fixture(command,evaluate,wait)
    task='example-project-32';times='[data-turn-id="'+task+'"] time[data-timeline-tooltip]';tooltip='[data-testid=timeline-time-tooltip]'
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,700)]:
        command('set','viewport',str(width),str(height))
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        wait('document.querySelectorAll('+json.dumps(times)+').length>=2')
        source='[data-turn-id="'+task+'"] [data-user-message] time[data-timeline-tooltip]'
        command('scrollintoview',source);command('focus',source)
        wait('!!document.querySelector('+json.dumps(tooltip)+')')
        assert evaluate('(()=>{const t=document.querySelector('+json.dumps(source)+'),tip=document.querySelector('+json.dumps(tooltip)+');return tip.textContent===t.getAttribute("aria-label")&&t.getAttribute("aria-describedby")===tip.id&&!!t.getAttribute("datetime")&&!t.hasAttribute("title")})()'),'full time, accessible association and original timestamp match'
        wait('(()=>{const r=document.querySelector('+json.dumps(tooltip)+').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})()')
        command('press','Escape');wait('!document.querySelector('+json.dumps(tooltip)+')')
        assert evaluate('document.activeElement===document.querySelector('+json.dumps(source)+') && !document.querySelector('+json.dumps(source)+').hasAttribute("aria-describedby")')
        if client=='desktop':
            command('click','[data-primary-editor=true]');wait('!document.querySelector('+json.dumps(tooltip)+')')
            command('hover',source);wait('!!document.querySelector('+json.dumps(tooltip)+')')
            command('hover','[data-primary-editor=true]');wait('!document.querySelector('+json.dumps(tooltip)+')')
        else:
            command('click',source);wait('!!document.querySelector('+json.dumps(tooltip)+')')
            command('click','[data-primary-editor=true]');wait('!document.querySelector('+json.dumps(tooltip)+')')
        no_overflow();command('focus',source);wait('!!document.querySelector('+json.dumps(tooltip)+')')
        if client=='desktop':desktop()
        else:mobile()
        wait('!document.querySelector('+json.dumps(tooltip)+')')
        check(client+' '+str(width)+': recorded full timestamp, tooltip, keyboard, close and route cleanup')
