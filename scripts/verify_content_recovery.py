"""Inject one DOM reader fault in a separate browser session; never corrupt product data."""
from verify_helpers import STORE, role_clicker, open_composer_context
from pathlib import Path

def verify_content_recovery(command,evaluate,wait,desktop,mobile,screenshot,check):
    store=STORE
    click = role_clicker(command)
    desktop()
    for phone in [False,True]:
        command('set','viewport',*(['390','844'] if phone else ['1440','900']))
        artifact=evaluate(store+".artifacts.find(a=>a.kind==='document'&&!a.approved)")
        if phone:mobile('task','?id='+artifact['taskId'])
        else:desktop('task/'+artifact['taskId'])
        # Direct entry restores the transcript position. Open through the
        # keyboard so an in-flight scroll cannot move the pointer target.
        command('focus','[data-preview-open="'+artifact['id']+'"]')
        command('press','Enter')
        wait("!!document.querySelector('[data-document-start]')")
        command('focus','[data-testid=document-preview] section:first-of-type')
        command('focus','[data-testid=document-preview] section:first-of-type :is(button,[role=button]):first-of-type')
        command('press','Enter')
        composer=':is([data-testid=task-composer],.task-composer)'
        wait("!!document.querySelector(':is([data-testid=task-composer],.task-composer) [data-testid=context-references]')")
        for operation in ['retry','fix']:
            open_composer_context(command,evaluate)
            evaluate("""(()=>{window.__readerScroll=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(options){if(this.hasAttribute('data-document-start'))throw new Error('Reader recovery fixture');return window.__readerScroll.call(this,options)}})()""")
            command('focus',composer+' [data-testid=context-references] :is(button[title],.reference-source)')
            command('press','Enter')
            wait("document.querySelector('[role=alert]')?.textContent.includes('Reader recovery fixture')")
            assert evaluate("!!document.querySelector('[data-primary-editor=true]')"),'a reader error must not remove the conversation'
            evaluate("Element.prototype.scrollIntoView=window.__readerScroll;delete window.__readerScroll")
            if operation=='retry':
                wait("!!document.querySelector('[role=alert] :is(button,[role=button])')")
                command('eval',"document.querySelector('[role=alert] :is(button,[role=button])').click();true")
                wait("!!document.querySelector('[data-document-start]')&&!document.querySelector('[role=alert]')")
                if phone:command('press','Escape')
            else:
                wait("!!document.querySelector('[role=alert] :is(button,[role=button])')")
                command('eval',"Array.from(document.querySelectorAll('[role=alert] :is(button,[role=button])'))[1]?.click();true")
                if phone:wait("!document.querySelector('.mobile-preview')")
                open_composer_context(command,evaluate)
                wait("!!document.querySelector('"+composer+" textarea[aria-label^=修改要求]')")
                wait("Array.from(document.querySelectorAll('"+composer+" textarea[aria-label^=修改要求]')).some(input=>input.value.includes('Reader recovery fixture'))")
                assert evaluate(store+".tasks.every(task=>!task.prompt.includes('Reader recovery fixture'))"),'recovery prepares a draft without submitting it'
                screenshot('conversation-refinement/'+('mobile' if phone else 'desktop')+'-reader-recovery.png')
        check(('mobile' if phone else 'desktop')+' isolated reader failure, remount retry and explicit error-to-draft recovery')
