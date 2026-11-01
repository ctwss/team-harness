"""Project code selections retain their exact artifact version and source offsets."""
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_code_selection(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,740)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','直接开发一个亲子猜猜应用');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded' && !!{STORE}.tasks[0].artifactId")
        artifact=evaluate(f'{STORE}.tasks[0].artifactId');task=evaluate(f'{STORE}.tasks[0].id')
        command('click','[data-preview-open="'+artifact+'"]');wait("!!document.querySelector('[data-testid=development-toolbar]')")
        wait("(()=>{const panel=document.querySelector('aside[data-open=true],.mobile-preview');return panel&&!panel.getAnimations({subtree:true}).some(a=>a.playState==='running'&&a.effect?.getTiming().iterations!==Infinity)})()")
        command('click','[data-testid=development-toolbar] [aria-label="页面描述"]');wait("document.querySelectorAll('[data-testid=code-preview] [data-code-text]').length>1")
        def select():
            evaluate("(()=>{const line=document.querySelectorAll('[data-testid=code-preview] [data-code-text]')[1],r=document.createRange(),s=getSelection();r.setStart(line.firstChild,0);r.setEnd(line.firstChild,12);s.removeAllRanges();s.addRange(r);document.dispatchEvent(new Event('selectionchange'));return true})()")
            wait("!!document.querySelector('[data-testid=code-selection-toolbar]:not([hidden])')")
        select();command('focus','[data-code-selection-edit]');command('press','Enter')
        wait("document.activeElement===document.querySelector('[data-testid=code-selection-toolbar] textarea')");command('press','Escape')
        wait("!document.querySelector('[data-testid=code-selection-toolbar]:not([hidden])')");assert evaluate("document.activeElement===document.querySelector('[data-testid=code-preview]')"),'cancelling returns focus to the source';select();command('click','[data-code-selection-edit]')
        wait("!!document.querySelector('[data-testid=code-selection-toolbar] textarea')");command('fill','[data-testid=code-selection-toolbar] textarea','解释这个声明');command('press','Enter')
        if client=='desktop':command('click','aside[data-open=true] header [aria-label=关闭]')
        else:wait("!document.querySelector('.mobile-preview')")
        command('fill','[data-primary-editor=true]','解释这段代码');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].id!=="+repr(task)+f" && {STORE}.tasks[0].status==='succeeded'")
        reference=evaluate(f'{STORE}.tasks[0].references[0]')
        assert reference['artifactId']==artifact and reference['summary']=='export const' and reference['request']=='解释这个声明' and reference['codeRange']['end']-reference['codeRange']['start']==12,reference
        no_overflow();check(client+' '+str(width)+': project code selection, fixed artifact and submitted modification request')
