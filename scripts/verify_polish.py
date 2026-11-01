"""Conversation presentation, source browsing and draft-safe file reuse in compiled clients."""
import json
from verify_helpers import STORE, role_clicker, install_long_fixture
def verify_polish(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    install_long_fixture(command,evaluate,wait)
    click = role_clicker(command)
    for client in clients:
        phone=client=='mobile'
        command('set','viewport',*(['390','844'] if phone else ['1440','900']))
        mobile('task','?id=example-project-32') if phone else desktop('task/example-project-32')
        wait("document.querySelectorAll('[data-turn-id]').length===32")
        evaluate("document.querySelector('[class*=toast] [aria-label=关闭]')?.click()")
        sources='[data-turn-id=example-project-32] [data-testid=turn-sources]'
        expected=evaluate(f"{STORE}.tasks.find(task=>task.id==='example-project-32').references.map(reference=>({{'title':reference.title,'version':reference.version}}))")
        assert len(expected)==3, 'the final discussion cites its three fixed inputs, separate from delivered files'
        assert evaluate("document.querySelector('"+sources+" summary small')?.textContent==='3'"),'delivery turn exposes its exact fixed source count'
        command('focus',sources+' summary');command('press','Enter')
        wait("document.querySelector('"+sources+"').open")
        assert evaluate("(()=>{const buttons=Array.from(document.querySelectorAll('"+sources+" :is(button,[role=button])'));return buttons.length===3&&"+json.dumps(expected)+".every(reference=>buttons.some(button=>button.textContent.includes(reference.title)&&button.textContent.includes('v'+reference.version)))})()"), 'every source retains its stored title and fixed version'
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
        command('fill','[data-primary-editor=true]','保留我的精修草稿')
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
        wait("!!document.querySelector('[data-testid=attachment-reader-body]')")
        assert evaluate("!!document.querySelector('[data-testid=workspace-attachment]')"),'the identified upload opens in the workspace'
        no_overflow();screenshot('conversation-polish/'+client+'-file.png')
        command('click','[data-testid=resource-tabs] [data-active] .th-resource-tab-close')
        wait("!document.querySelector('[data-testid=attachment-reader-body]') && !!document.querySelector('[data-context-file-open]')")
        if phone:assert evaluate("!!document.querySelector('[role=dialog][aria-label=会话上下文]')"),'closing the reader tab preserves the file workspace'
        command('click',selector+' ~ [aria-label="用于下一轮"]')
        wait("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留我的精修草稿' && !!document.querySelector('[aria-label^=\"移除附件\"]')")
        wait("document.querySelector('[data-primary-editor=true]')===document.activeElement")
        # Reopen the same file and locate the actual author message without changing branches.
        click('关联内容');command('find','role','button' if phone else 'menuitem','click','--name','文件','--exact')
        wait("(()=>{const e=document.querySelector('"+selector+" ~ [aria-label=定位来源消息]');if(!e)return false;const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))})()")
        command('click',selector+' ~ [aria-label="定位来源消息"]')
        wait("!!document.activeElement?.getAttribute('data-turn-id')")
        assert evaluate("location.hash.includes('example-project-32')")
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        click('执行位置')
        wait("!!document.querySelector('[role=menu],.ms-sheet[aria-label=执行位置]')")
        assert evaluate("document.querySelector('[role=menu],.ms-sheet[aria-label=执行位置]').textContent.includes('管理运行环境')")
        assert evaluate("[...document.querySelectorAll('[role=menuitemradio],.ms-sheet .ms-options button')].filter(n=>n.getAttribute('aria-checked')!=='true'&&n.getAttribute('aria-pressed')!=='true').every(n=>n.disabled||n.getAttribute('disabled')==='true')"), 'a continuing conversation retains its execution environment'
        command('press','Escape')
        wait("!document.querySelector('[role=menu],.ms-sheet[aria-label=执行位置]')")
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留我的精修草稿'")
        command('reload');wait("document.querySelectorAll('[data-turn-id]').length===32")
        assert evaluate("!document.querySelector('aside[data-open=true],.mobile-preview')")
        assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='保留我的精修草稿'")
        check(client+' compact conversation: delegated groups/reveal, fixed source chain/back, narrow header, nested attachment reader, draft-safe file reuse/origin and configuration')
