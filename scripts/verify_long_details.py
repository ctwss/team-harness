"""Long-history reading contracts, using actual controls in both compiled clients."""
from verify_helpers import conversation_tool, open_execution_details, role_clicker, install_long_fixture
def verify_long_details(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    install_long_fixture(command,evaluate,wait)
    click = role_clicker(command)
    for client in clients:
        phone=client=='mobile'
        command('set','viewport',*(['390','844'] if phone else ['1440','900']))
        def visit(root,last):
            mobile('task','?id=example-'+root+'-'+str(last)) if phone else desktop('task/example-'+root+'-'+str(last))
            wait("document.querySelectorAll('[data-turn-id]').length>1")
            evaluate("document.querySelector('[class*=toast] [aria-label=关闭]')?.click()")
        visit('release-project',19)
        assert evaluate("document.querySelectorAll('[data-turn-id]').length===21")
        assert evaluate("!document.querySelector('[data-turn-id=example-release-project] [data-testid=turn-activity]')")
        conversation_tool(command,evaluate,wait,'轮次') if phone else None
        if phone:
            wait("!!document.querySelector('.turn-sheet')")
            assert evaluate("Array.from(document.querySelectorAll('.turn-list :is(button,[role=button])')).filter(node=>node.textContent.includes('成员留言')).length===2")
            command('press','Escape')
        else:
            assert evaluate("document.querySelectorAll('nav[aria-label=轮次] button[aria-label^=成员留言]').length===2")
        command('click','[data-testid=project-outline] summary')
        wait("document.querySelector('[data-testid=project-outline]').hasAttribute('open')")
        assert evaluate("document.querySelector('[data-testid=project-outline]').textContent.includes('李明')")
        no_overflow();screenshot('long-detail-fix/'+client+'-directory.png')
        click('02 · 局部修订')
        wait("!document.querySelector('[data-testid=project-outline]').hasAttribute('open')")
        command('fill','[data-primary-editor=true]','我的未发送草稿')
        selector='[data-turn-id=example-release-project-6] :is(button,[role=button])[aria-label=复用提示词]'
        command('focus',selector);command('press','Enter')
        wait("document.querySelector('[data-primary-editor=true]').dataset.editorSource.includes('我的未发送草稿')&&document.querySelector('[data-primary-editor=true]').dataset.editorSource.includes('按这两处意见修订')")
        assert evaluate("document.querySelector(':is([data-testid=task-composer],.task-composer) [data-testid=context-references]').textContent.includes('v1')")
        no_overflow();screenshot('long-detail-fix/'+client+'-reuse.png')
        visit('knowledge-project',16)
        command('click','[data-testid=project-outline] summary');click('03 · 分工核验')
        dispatch=evaluate("JSON.parse(localStorage.getItem('team-harness.demo.v1')).tasks.find(task=>task.id.startsWith('example-knowledge-project')&&task.delegations?.length).id")
        command('click','[data-turn-id="'+dispatch+'"] [data-testid=progress-toggle]')
        wait("document.querySelector('[data-turn-id=\""+dispatch+"\"] [data-testid=progress-toggle]')?.getAttribute('aria-expanded')==='true'")
        open_execution_details(command,wait,'[data-turn-id="'+dispatch+'"] [data-testid=turn-activity]')
        wait("document.querySelectorAll('[data-testid=collaboration-results] :is(button,[role=button])').length===2")
        no_overflow();screenshot('long-detail-fix/'+client+'-collaboration.png')
        command('press', 'Escape')
        wait("!document.querySelector('[data-testid=collaboration-results]')")
        # Existing fixed document family and source navigation, without changing the viewed branch.
        visit('business-review',18)
        command('click','[data-testid=project-outline] summary');click('04 · 报告与修订')
        command('click','[data-preview-open=artifact-example-business-review-14]')
        wait("!!document.querySelector('[data-testid=document-preview]')")
        assert evaluate("document.querySelector('[data-testid=artifact-provenance]').textContent.includes('历史版本')")
        no_overflow();screenshot('long-detail-fix/'+client+'-historical.png')
        click('定位生成消息')
        if phone:wait("!document.querySelector('.mobile-preview')")
        wait("document.activeElement?.getAttribute('data-turn-id')==='example-business-review-14'")
        assert evaluate("location.hash.includes('example-business-review-18')"),'source jump retains the selected history branch'
        if not phone:command('click','aside[data-open=true] header [aria-label=关闭]')
        visit('login-project',17)
        assert evaluate("document.querySelector('[data-turn-id=example-login-project-14]').textContent.includes('已有后续恢复记录')")
        no_overflow();screenshot('long-detail-fix/'+client+'-recovery.png')
        check(client+' long history: meaningful activity, classified navigation, directory, draft-safe reuse, collaboration results, historical provenance and recovery')
