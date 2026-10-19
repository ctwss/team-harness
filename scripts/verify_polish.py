"""Conversation presentation, source browsing and draft-safe file reuse in compiled clients."""
from verify_helpers import role_clicker
def verify_polish(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    click = role_clicker(command)
    for client in clients:
        phone=client=='mobile'
        command('set','viewport',*(['390','844'] if phone else ['1440','900']))
        mobile('task','?id=example-project-32') if phone else desktop('task/example-project-32')
        wait("document.querySelectorAll('[data-turn-id]').length===32")
        evaluate("document.querySelector('[class*=toast] [aria-label=关闭]')?.click()")
        sources='[data-testid=turn-sources]'
        assert evaluate("Array.from(document.querySelectorAll('"+sources+"')).some(node=>node.textContent.includes('来源') && node.textContent.includes('5'))"),'delivery turn exposes fixed source summary'
        command('focus',sources+' summary');command('press','Enter')
        wait("document.querySelector('"+sources+"').open")
        assert evaluate("document.querySelectorAll('"+sources+" :is(button,[role=button])').length===5")
        command('focus',sources+' :is(button,[role=button])');command('press','Enter')
        wait("!!document.querySelector('aside[data-open=true],.mobile-preview')")
        assert evaluate("document.querySelector('aside[data-open=true],.mobile-preview').textContent.includes('需求与验收')")
        command('click','.mobile-preview .preview-head [aria-label=关闭]' if phone else 'aside[data-open=true] header [aria-label=关闭]')
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        assert evaluate("document.activeElement===document.querySelector('"+sources+" :is(button,[role=button])')"),'closing a source preview returns focus to its trigger'
        group='[data-testid=collaboration-group]'
        assert evaluate("!!document.querySelector('"+group+" details:not([open])')")
        member=evaluate("document.querySelector('"+group+" details:not([open]) [data-turn-id]').dataset.turnId")
        if not phone:wait("!!document.querySelector('nav[aria-label=轮次]')")
        command('focus',group+' :is(button,[role=button]):first-of-type');command('press','Enter')
        wait("document.querySelector('[data-turn-id="+member+"]').getBoundingClientRect().top>=40 && document.querySelector('[data-turn-id="+member+"]').getBoundingClientRect().top<220")
        assert evaluate("document.querySelector('[data-turn-id="+member+"]').closest('details[data-chat-group]').open")
        command('fill','textarea','保留我的精修草稿')
        assert evaluate("document.querySelector('[data-turn-id="+member+"]').closest('details[data-chat-group]').open"),'draft updates must not close the expanded group'
        no_overflow();screenshot('conversation-polish/'+client+'-collaboration.png')
        command('focus','[data-preview-open=artifact-example-project-29]');command('press','Enter')
        wait("document.querySelectorAll('[data-artifact-source]').length===5")
        source=evaluate("document.querySelector('[data-artifact-source]').getAttribute('data-artifact-source')")
        command('click','[data-testid=artifact-sources]>summary')
        command('click','[data-artifact-source="'+source+'"]')
        wait("!!document.querySelector('[data-resource-scroll^=\""+source+"\"]')")
        click('返回上个内容')
        wait("document.querySelector('[data-resource-scroll^=artifact-example-project-29]') && document.querySelectorAll('[data-artifact-source]').length===5")
        assert evaluate("!Array.from(document.querySelectorAll('button,[role=button]')).some(e=>e.textContent.trim()==='返回上个内容')")
        no_overflow();screenshot('conversation-polish/'+client+'-handoff.png')
        if not phone:
            command('set','viewport','1180','820')
            assert evaluate("(()=>{const h=document.querySelector('[class*=taskHeader]'),r=h.getBoundingClientRect();return Array.from(h.querySelectorAll('button')).filter(e=>e.getClientRects().length).every(e=>{const b=e.getBoundingClientRect();return b.left>=r.left&&b.right<=r.right+1})})()"),'pane header actions overflow'
            no_overflow();screenshot('conversation-polish/desktop-split.png')
        click('关联内容')
        command('find','role','button' if phone else 'menuitem','click','--name','文件','--exact')
        wait("!!document.querySelector('[data-context-file-open]')")
        file=evaluate("document.querySelector('[data-context-file-open]').getAttribute('data-context-file-open')")
        # Restrict to the selected file row; there can be several stored files.
        selector="[data-context-file-open=\""+file+"\"]"
        command('click',selector)
        wait("!!document.querySelector('[role=dialog] pre')")
        no_overflow();screenshot('conversation-polish/'+client+'-file.png')
        command('press','Escape')
        wait("!document.querySelector('[role=dialog] pre') && !!document.querySelector('[data-context-file-open]')")
        if phone:assert evaluate("!!document.querySelector('[role=dialog][aria-label=会话上下文]')"),'only the nested reader closes'
        command('click',selector+' ~ * :is(button,[role=button]):last-child')
        wait("document.querySelector('textarea').value==='保留我的精修草稿' && !!document.querySelector('[aria-label^=\"移除附件\"]')")
        wait("document.querySelector('textarea')===document.activeElement")
        # Reopen the same file and locate the actual author message without changing branches.
        click('关联内容');command('find','role','button' if phone else 'menuitem','click','--name','文件','--exact')
        command('click',selector+' ~ * :is(button,[role=button]):first-child')
        wait("!!document.activeElement?.getAttribute('data-turn-id')")
        assert evaluate("location.hash.includes('example-project-32')")
        if not phone:
            command('click','aside[data-open=true] header [aria-label=关闭]')
        click('添加内容')
        command('find','role','button' if phone else 'menuitem','click','--name','本轮设置','--exact')
        wait("!!document.querySelector('[role=dialog][aria-label=本轮设置]')")
        assert evaluate("!!document.querySelector('[role=dialog][aria-label=本轮设置] [aria-label=执行位置]')")
        command('press','Escape')
        wait("!document.querySelector('[role=dialog][aria-label=本轮设置]')")
        assert evaluate("document.querySelector('textarea').value==='保留我的精修草稿'")
        command('reload');wait("document.querySelectorAll('[data-turn-id]').length===32")
        assert evaluate("!document.querySelector('aside[data-open=true],.mobile-preview')")
        assert evaluate("document.querySelector('textarea').value==='保留我的精修草稿'")
        check(client+' compact conversation: delegated groups/reveal, fixed source chain/back, narrow header, nested attachment reader, draft-safe file reuse/origin and configuration')
