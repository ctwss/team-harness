"""Mobile project card follows the local version and publication state."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker,install_component_fixture


def verify_mobile_project(command,evaluate,wait,desktop,mobile,no_overflow,check,clients=('desktop','mobile'),screenshot=None):
    click=role_clicker(command)
    for client in clients:
        command('set','viewport','1416','827');reset_desktop(desktop,click,wait)
        wait(f"{STORE}.tasks.some(task=>task.id==='example-manus-long-expense-5')")
        if client=='desktop':desktop('task?id=example-manus-long-expense-5')
        else:command('set','viewport','390','844');mobile('task','?id=example-manus-long-expense-5')
        older=evaluate(f"{STORE}.artifacts.find(item=>item.development?.expenseRelease===2).id")
        latest=evaluate(f"{STORE}.artifacts.find(item=>item.development?.expenseRelease===3).id")
        old='[data-mobile-project='+json.dumps(older)+']';new='[data-mobile-project='+json.dumps(latest)+']'
        viewer="aside[data-open=true] [data-testid=expense-preview]" if client=='desktop' else ".mobile-preview [data-testid=expense-preview]"
        wait('!!document.querySelector('+json.dumps(old+' [data-mobile-project-action=rollback]')+') && !!document.querySelector('+json.dumps(new+' [data-mobile-project-action=publish]')+')')
        if client=='desktop':
            assert evaluate("(()=>{const a=document.querySelector("+json.dumps(old+' [data-mobile-project-action=rollback]')+"),s=getComputedStyle(a);return s.borderTopWidth==='1px' && s.borderTopStyle==='solid'})()"), 'the earlier version rollback action has a visible theme border'
            evaluate("(()=>{const data="+STORE+";data.theme='dark';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
            command('reload');wait("document.documentElement.dataset.theme==='dark' && !!document.querySelector("+json.dumps(old+' [data-mobile-project-action=rollback]')+")")
            dark_action=old+' [data-mobile-project-action=rollback]'
            command('scrollintoview',dark_action)
            assert evaluate("(()=>{const a=document.querySelector("+json.dumps(dark_action)+"),card=a.closest('[data-testid=task-result]'),probe=document.createElement('i');probe.style.border='1px solid var(--line-strong)';card.append(probe);const expected=getComputedStyle(probe).borderTopColor;probe.remove();return [a,card].every(n=>{const s=getComputedStyle(n);return s.borderTopStyle==='solid' && s.borderTopWidth==='1px' && s.borderTopColor===expected})})()"), 'dark result card and rollback button use the current theme border'
            command('click',dark_action)
            dark_dialog='[role=dialog][aria-label="回滚到此版本？"]';wait('!!document.querySelector('+json.dumps(dark_dialog)+')')
            assert evaluate("(()=>{const d=document.querySelector("+json.dumps(dark_dialog)+"),b=d.querySelector('footer button'),p=document.createElement('i');p.style.border='1px solid var(--line-strong)';d.append(p);const expected=getComputedStyle(p).borderTopColor;p.remove();const s=getComputedStyle(b);return s.borderTopStyle==='solid'&&s.borderTopWidth==='1px'&&s.borderTopColor===expected})()"), 'dark rollback dialog cancel uses the current theme border'
            if screenshot:screenshot('project-delivery/desktop-rollback-dialog-dark.png')
            command('press','Escape');wait('!document.querySelector('+json.dumps(dark_dialog)+')')
            evaluate("(()=>{const data="+STORE+";data.theme='light';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
            command('reload');wait("document.documentElement.dataset.theme==='light' && !!document.querySelector("+json.dumps(old+' [data-mobile-project-action=rollback]')+")")
            check('desktop dark result card and rollback dialog follow the theme border and close without action')
        command('scrollintoview',old+' [data-preview-open]');command('click',old+' [data-preview-open]')
        wait('document.querySelector('+json.dumps(viewer)+')?.dataset.expenseRelease==="3"')
        def close_preview():
            if client=='mobile':command('click','[data-testid=expense-options-close]')
            else:
                if evaluate("document.querySelector('aside[data-open=true] [data-testid=expense-options]').getAttribute('aria-expanded')!=='true'"):
                    command('click','aside[data-open=true] [data-testid=expense-options]')
                command('click','aside[data-open=true] header [aria-label=关闭]')
            wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        close_preview()
        action=old+' [data-mobile-project-action=rollback]';command('scrollintoview',action);command('focus',action);command('press','Enter')
        dialog='[role=dialog][aria-label="回滚到此版本？"]';wait('!!document.querySelector('+json.dumps(dialog)+')');no_overflow()
        if client=='desktop':
            assert evaluate("(()=>{const buttons=[...document.querySelectorAll("+json.dumps(dialog+' footer button')+")],probe=document.createElement('i');probe.style.border='1px solid var(--line-strong)';document.querySelector("+json.dumps(dialog)+").append(probe);const expected=getComputedStyle(probe).borderTopColor;probe.remove();const s=getComputedStyle(buttons[0]);return buttons.length===2 && s.borderTopWidth==='1px' && s.borderTopStyle==='solid' && s.borderTopColor===expected})()"), 'rollback cancel action has the visible theme border'
            if screenshot:screenshot('project-delivery/desktop-rollback-dialog.png')
        command('click',dialog+' [data-mobile-project-confirm]')
        wait(f"{STORE}.projectDeliveries?.[0]?.activeArtifactId==={json.dumps(older)}")
        wait('document.querySelector('+json.dumps(viewer)+')?.dataset.expenseRelease==="2"')
        wait("document.querySelector('aside[data-open=true],.mobile-preview')?.contains(document.activeElement)")
        close_preview()
        action=old+' [data-mobile-project-action=publish]';wait('!!document.querySelector('+json.dumps(action)+')');command('scrollintoview',action);command('click',action)
        dialog='[role=dialog][aria-label="发布移动应用"]';wait('!!document.querySelector('+json.dumps(dialog)+')')
        assert evaluate('document.querySelector('+json.dumps(dialog)+').textContent.includes("不会发布应用")'),'the panel must state the simulation boundary'
        command('check',dialog+' input[value=link]');command('click',dialog+' [data-mobile-project-confirm]')
        wait(f"{STORE}.projectDeliveries?.[0]?.publishedArtifactId==={json.dumps(older)} && {STORE}.projectDeliveries?.[0]?.visibility==='link'")
        wait('document.activeElement===document.querySelector('+json.dumps(action)+')')
        command('reload');wait('!!document.querySelector('+json.dumps(old+' [data-mobile-project-action=publish]')+')')
        assert evaluate('!!document.querySelector('+json.dumps(new+' [data-mobile-project-action=rollback]')+')'),'rollback and publication survive reload'
        command('scrollintoview',new+' [data-preview-open]');command('click',new+' [data-preview-open]')
        wait('document.querySelector('+json.dumps(viewer)+')?.dataset.expenseRelease==="2"');close_preview()
        evaluate("(()=>{const data="+STORE+";data.projectDeliveries[0].readOnly=true;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('!!document.querySelector('+json.dumps(old+' [data-preview-open]')+')')
        assert evaluate('document.querySelector('+json.dumps(old+' [data-preview-open]')+').disabled && !document.querySelector('+json.dumps(old+' [data-mobile-project-action]')+')'),'read-only project hides modifications and disables opening'
        no_overflow();check(client+' mobile project active preview, simulated rollback/publication, reload and read-only')

    # Website and game cards consume the same version state; the game record is
    # changed only inside this isolated browser fixture.
    for client in clients:
        command('set','viewport',*(['1416','827'] if client=='desktop' else ['390','844']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        task_id=install_component_fixture(command,evaluate,wait,'website')
        if client=='desktop':desktop('task?id='+task_id)
        else:mobile('task','?id='+task_id)
        artifact=evaluate(f'{STORE}.tasks.find(t=>t.id==='+json.dumps(task_id)+').artifactId')
        card='[data-project-card='+json.dumps(artifact)+']';wait('document.querySelector('+json.dumps(card)+')?.dataset.projectPlatform==="web"')
        assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("预览图未记录")'),'unrecorded screenshots are identified rather than fabricated'
        thumbnail='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jM1sAAAAASUVORK5CYII='
        evaluate("(()=>{const data="+STORE+";data.artifacts.find(item=>item.id==="+json.dumps(artifact)+").projectThumbnail="+json.dumps(thumbnail)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('document.querySelector('+json.dumps(card+' [data-preview-open] img')+')?.naturalWidth===1')
        command('scrollintoview',card+' [data-preview-open]');command('click',card+' [data-preview-open]')
        wait("!!document.querySelector('aside[data-open=true] [data-testid=development-workspace],.mobile-preview [data-testid=development-workspace]')")
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        action=card+' [data-project-delivery-action=publish]';command('scrollintoview',action);command('focus',action);command('press','Enter')
        dialog='[role=dialog][aria-label="发布网站"]';wait('!!document.querySelector('+json.dumps(dialog)+')')
        assert evaluate('document.querySelector('+json.dumps(dialog)+').textContent.includes("不会发布网站")'),'publish remains a local simulation'
        assert evaluate('document.querySelector('+json.dumps(dialog+' [data-web-publish]')+').dataset.webPublish==="unpublished" && !document.querySelector("[data-web-publish-outdated]")'),'a first publication has its own status and no stale-version notice'
        email=dialog+' input[type=email]';command('fill',email,'invalid');command('click',dialog+' [data-web-invite-add]')
        wait('document.querySelector('+json.dumps(dialog+' [role=alert]')+')?.textContent.includes("有效")')
        command('fill',email,'Person@Example.invalid');command('click',dialog+' [data-web-invite-add]')
        wait(f"{STORE}.projectDeliveries?.[0]?.invitedEmails?.includes('person@example.invalid')")
        remove=dialog+' [aria-label="移除模拟成员 · person@example.invalid"]';command('click',remove)
        confirm='[role=dialog][aria-label="移除访问权限？"]';wait('!!document.querySelector('+json.dumps(confirm)+')')
        command('press','Escape');wait('!document.querySelector('+json.dumps(confirm)+')')
        assert evaluate(f"{STORE}.projectDeliveries[0].invitedEmails.includes('person@example.invalid')"),'cancelling keeps the simulated member'
        command('click',remove);wait('!!document.querySelector('+json.dumps(confirm)+')')
        command('click',confirm+' [data-web-invite-remove-confirm]');wait(f"{STORE}.projectDeliveries[0].invitedEmails.length===0")
        command('fill',email,'person@example.invalid');command('click',dialog+' [data-web-invite-add]');wait(f"{STORE}.projectDeliveries[0].invitedEmails.length===1")
        assert evaluate('document.querySelector('+json.dumps(dialog+' [data-web-publish-owner]')+')?.textContent.includes("所有者")'),'the recorded owner is labelled next to invited members'
        assert evaluate('document.querySelector('+json.dumps(dialog+' [data-web-invite-status=pending]')+')?.textContent.includes("待接受")'),'a simulated invite exposes its pending status'
        command('fill',email,'person@example.invalid');command('click',dialog+' [data-web-invite-add]')
        wait('document.querySelector('+json.dumps(dialog+' [role=alert]')+')?.textContent.includes("已在模拟邀请列表")')
        assert evaluate(f"{STORE}.projectDeliveries[0].invitedEmails.length===1"),'a duplicate invite is rejected before it reaches the local record'
        assert evaluate('document.querySelector('+json.dumps(dialog+' [data-web-publish-auto-status]')+').textContent.includes("已停用")'),'auto-publish reports its disabled state before enabling'
        command('click',dialog+' [data-web-publish-auto]')
        wait(f"{STORE}.projectDeliveries?.[0]?.autoPublish===true")
        wait('document.querySelector('+json.dumps(dialog+' [data-web-publish-auto]')+').getAttribute("aria-checked")==="true"')
        wait('document.querySelector('+json.dumps(dialog+' [data-web-publish-auto-status]')+')?.textContent.includes("已启用")')
        command('click',dialog+' .th-web-publish-scope summary');command('click',dialog+' [data-web-publish-scope=public]')
        assert evaluate('!document.querySelector('+json.dumps(email)+')'),'public access hides the invitation controls'
        command('click',dialog+' [data-mobile-project-confirm]')
        cancel=dialog+' [data-web-publish-cancel-publish]';wait('!!document.querySelector('+json.dumps(cancel)+')')
        command('click',cancel);wait('document.querySelector('+json.dumps(dialog+' [data-web-publish-cancelled]')+')?.textContent.includes("已取消发布") && !document.querySelector('+json.dumps(cancel)+')')
        assert evaluate(f"!{STORE}.projectDeliveries?.[0]?.publishedArtifactId"),'cancelling a simulated publish leaves the project unpublished'
        assert evaluate('!document.querySelector('+json.dumps(dialog+' [data-web-publish-cancel-publish]')+')'),'the cancel control disappears after the simulated publish stops'
        command('click',dialog+' [data-mobile-project-confirm]')
        wait(f"{STORE}.projectDeliveries?.[0]?.publishedArtifactId==={json.dumps(artifact)}")
        success='[role=dialog][aria-label="模拟发布完成"]';wait('!!document.querySelector('+json.dumps(success+' [data-web-publish-success]')+')')
        assert evaluate('document.querySelector('+json.dumps(success)+').textContent.includes("首次模拟发布") && document.querySelector('+json.dumps(success)+').textContent.includes("任何持链接者")'),'success shows the first local publication and selected scope'
        command('click',success+' [data-web-publish-success] button:not([data-web-publish-success-close])')
        wait('!!document.querySelector('+json.dumps(dialog)+')');command('press','Escape');wait('!document.querySelector('+json.dumps(dialog)+')')
        add=card+' [data-project-add]';command('scrollintoview',add);command('click',add)
        picker='[data-project-picker]';wait('!!document.querySelector('+json.dumps(picker)+')')
        command('click',picker+' [data-project-option=project-expense]')
        wait(f"{STORE}.projectDeliveries[0].projectId==='project-expense'")
        assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("报销助手")'),'the card records its local project link'
        command('click',add);wait('!!document.querySelector('+json.dumps(picker)+')')
        command('click',picker+' [data-project-option=project-starlight]')
        replace='[data-project-replace-body]';wait('!!document.querySelector('+json.dumps(replace)+')')
        assert evaluate('document.querySelector('+json.dumps(replace)+').textContent.includes("Starlight 官网") && document.querySelector('+json.dumps(replace)+').textContent.includes("另一个网站")'),'replacing another website asks for confirmation with the recorded project'
        command('click','[data-project-replace-confirm]');wait(f"{STORE}.projectDeliveries[0].projectId==='project-starlight'")
        command('click',add);wait('!!document.querySelector('+json.dumps(picker)+')')
        command('click',picker+' [data-project-new]');wait(f"{STORE}.projectDeliveries[0].projectId.startsWith('project-new-')")
        assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("新建网站项目")'),'a new local project can be created and linked'
        dashboard=card+' [data-project-dashboard]';wait('document.activeElement===document.querySelector('+json.dumps(dashboard)+')')
        command('click',dashboard)
        workspace=('aside[data-open=true] ' if client=='desktop' else '.mobile-preview ')+'[data-testid=project-dashboard]';wait('!!document.querySelector('+json.dumps(workspace)+')')
        assert evaluate('document.querySelector('+json.dumps(workspace)+').textContent.includes("没有连接网站统计服务") && document.querySelector('+json.dumps(workspace)+').textContent.includes("暂无访问数据")'),'the dashboard never invents analytics'
        command('click',workspace+' .th-project-dashboard-metrics button:nth-child(3)')
        assert evaluate('document.querySelector('+json.dumps(workspace+' .th-project-dashboard-metrics button:nth-child(3)')+').getAttribute("aria-pressed")==="true"'),'a recorded metric view can be selected'
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        command('scrollintoview',card+' [data-preview-open]');command('click',card+' [data-preview-open]')
        wait("!!document.querySelector('aside[data-open=true] [data-testid=development-workspace],.mobile-preview [data-testid=development-workspace]')")
        assert evaluate('!document.querySelector('+json.dumps(workspace)+')'),'opening a preview switches away from the dashboard'
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait("!document.querySelector('aside[data-open=true],.mobile-preview')")
        def open_settings():
            menu=card+' .th-web-project-menu'
            if evaluate('document.querySelector('+json.dumps(menu)+')?.open'):
                command('press','Escape');wait('document.querySelector('+json.dumps(menu)+')?.open===false')
            command('scrollintoview',menu+' summary');command('click',menu+' summary')
            wait('!!document.querySelector('+json.dumps(card+' [data-project-publish-settings]')+')')
            command('click',card+' [data-project-publish-settings]')
        command('reload');wait('document.querySelector('+json.dumps(card)+')?.textContent.includes("已模拟发布")')
        summary=card+' .th-web-project-menu summary';command('scrollintoview',summary);command('focus',summary);command('press','Enter')
        wait('document.querySelector('+json.dumps(card+' .th-web-project-menu')+')?.open===true')
        assert evaluate('(()=>{const menu=document.querySelector('+json.dumps(card+' .th-web-project-menu')+');return menu.querySelector("button[title]").disabled&&menu.querySelector("[data-project-delivery-action=rollback]").disabled})()'),'without a real URL and with the current version, visit and rollback are unavailable'
        command('press','Escape');wait('document.querySelector('+json.dumps(card+' .th-web-project-menu')+')?.open===false')
        assert evaluate('document.activeElement===document.querySelector('+json.dumps(summary)+')'),'closing the project menu restores focus'
        open_settings();wait('!!document.querySelector('+json.dumps(dialog)+')')
        assert evaluate('document.querySelector('+json.dumps(dialog+' [data-web-publish]')+').dataset.webPublish==="published" && document.querySelector('+json.dumps(dialog+' [data-mobile-project-confirm]')+').disabled'),'the unchanged published version has no redundant publish action'
        assert evaluate('document.querySelector('+json.dumps(dialog)+').textContent.includes("本地模拟不生成公开链接") && document.querySelector('+json.dumps(dialog)+').textContent.includes("未接入 SEO 设置")'),'no public address or SEO capability is invented'
        # An explicitly recorded published address renders as link+copy and QR popover.
        evaluate("(()=>{const data="+STORE+";data.projectDeliveries[0].publishedUrl='https://demo.example.invalid/focus-list';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('document.querySelector('+json.dumps(card)+')?.textContent.includes("已模拟发布")')
        open_settings();wait('!!document.querySelector('+json.dumps(dialog)+')')
        link=dialog+' .th-publish-url a';wait('!!document.querySelector('+json.dumps(link)+')')
        assert evaluate('document.querySelector('+json.dumps(link)+').getAttribute("href")==="https://demo.example.invalid/focus-list"'),'only the explicitly recorded published address is shown'
        command('click',dialog+' [data-project-url-copy]')
        wait('document.querySelector('+json.dumps(dialog+' .th-publish-url-status')+')?.textContent.includes("已复制")')
        command('click',dialog+' [data-project-qr]')
        qr_panel=dialog+' [data-project-qr-panel]';wait('!!document.querySelector('+json.dumps(qr_panel)+')')
        if client=='desktop':
            wait('document.querySelector('+json.dumps(qr_panel+' img')+')?.naturalWidth>0')
            assert evaluate('document.querySelector('+json.dumps(qr_panel+' img')+').naturalWidth>0'),'the QR code renders for the recorded address'
        else:
            assert evaluate('document.querySelector('+json.dumps(qr_panel)+').textContent.length>0'),'the phone-view popover offers its local fallback'
        command('press','Escape')
        evaluate("(()=>{const data="+STORE+";delete data.projectDeliveries[0].publishedUrl;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('document.querySelector('+json.dumps(card)+')?.textContent.includes("已模拟发布")')
        open_settings();wait('!!document.querySelector('+json.dumps(dialog)+')')
        assert evaluate('document.querySelector('+json.dumps(dialog+' [data-web-publish-auto]')+').getAttribute("aria-checked")==="true"'),'the local setting survives reload'
        assert evaluate(STORE+".projectDeliveries[0].visibility==='public' && document.querySelector("+json.dumps(dialog+' [data-web-publish-seo]')+").dataset.webPublishSeo==='recorded'"),'a public publication records the SEO state before the scope changes'
        command('click',dialog+' .th-web-publish-scope summary');command('click',dialog+' [data-web-publish-scope=private]')
        private_confirm=dialog+' [data-web-publish-private-confirm-panel]';wait('!!document.querySelector('+json.dumps(private_confirm)+')')
        assert evaluate('document.querySelector('+json.dumps(private_confirm)+').textContent.includes("高级 SEO 设置会关闭")'),'going private explains the SEO consequence'
        assert evaluate(f"{STORE}.projectDeliveries[0].visibility==='public'"),'the confirmation waits for an explicit choice'
        command('click',private_confirm+' [data-web-publish-private-confirm]')
        wait('!document.querySelector('+json.dumps(private_confirm)+')')
        assert evaluate('document.querySelector('+json.dumps(dialog+' [data-web-publish-scope=private]')+').getAttribute("aria-checked")==="true" && !document.querySelector('+json.dumps(dialog+' [data-mobile-project-confirm]')+').disabled'),'the confirmed scope is selected and still needs a local publication'
        assert evaluate('document.querySelector('+json.dumps(dialog)+').textContent.includes("person@example.invalid")'),'simulated members remain available after refresh'
        # Team scope: invites are restricted to team members (unverifiable in the demo).
        command('click',dialog+' .th-web-publish-scope summary');command('click',dialog+' [data-web-publish-scope=team]')
        wait('document.querySelector('+json.dumps(dialog+' [data-web-publish-scope=team]')+').getAttribute("aria-checked")==="true"')
        assert evaluate('document.querySelector('+json.dumps(dialog+' [data-web-publish-scope=team]')+').textContent.includes("星河产品团队全体成员")'),'the team scope names everyone in the team'
        command('fill',email,'outsider@example.invalid');command('click',dialog+' [data-web-invite-add]')
        wait('document.querySelector('+json.dumps(dialog+' [role=alert]')+')?.textContent.includes("仅限团队成员")')
        assert evaluate(f"{STORE}.projectDeliveries[0].invitedEmails.length===1"),'an unverifiable external invite is rejected in team scope'
        command('click',dialog+' .th-web-publish-scope summary');command('click',dialog+' [data-web-publish-scope=private]')
        wait('!!document.querySelector('+json.dumps(dialog+' [data-web-publish-private-confirm-panel]')+')')
        command('click',dialog+' [data-web-publish-private-confirm]')
        wait('document.querySelector('+json.dumps(dialog+' [data-web-publish-scope=private]')+').getAttribute("aria-checked")==="true"')
        # A newer version makes the published link stale; syncing republishes it.
        evaluate("(()=>{const data="+STORE+",art=data.artifacts.find(item=>item.id==="+json.dumps(artifact)+");if(!data.artifacts.some(item=>item.id==='website-v2')){const clone=structuredClone(art);clone.id='website-v2';clone.previousArtifactId="+json.dumps(artifact)+";clone.version=(art.version||0)+1;data.artifacts.push(clone)}const task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");if(!task.contentStream.items.some(item=>item.artifactId==='website-v2'))task.contentStream.items.push({artifactId:'website-v2',id:'v2-artifact-item',type:'artifact'});const saved=data.projectDeliveries[0];saved.headArtifactId='website-v2';saved.activeArtifactId='website-v2';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('!!document.querySelector("[data-project-card=website-v2]")')
        v2card='[data-project-card=website-v2]'
        command('scrollintoview',v2card+' [data-project-delivery-action=publish]');command('click',v2card+' [data-project-delivery-action=publish]')
        wait('!!document.querySelector('+json.dumps(dialog)+')')
        wait('!!document.querySelector('+json.dumps(dialog+' [data-web-publish-outdated]')+')')
        assert evaluate('document.querySelector('+json.dumps(dialog+' [data-web-publish-outdated]')+').textContent.includes("较早的版本")'),'the published link names the newer version before syncing'
        command('click',dialog+' [data-web-publish-sync]')
        wait(f"{STORE}.projectDeliveries[0].publishedArtifactId==='website-v2'")
        wait('!!document.querySelector('+json.dumps(success+' [data-web-publish-success]')+')')
        assert evaluate(f"{STORE}.projectDeliveries[0].publishedArtifactId==='website-v2'"),'syncing republishes the newer version'
        command('click',success+' [data-web-publish-success-close]')
        wait('!document.querySelector('+json.dumps(success)+')')
        # Restore the original head so later steps keep the recorded card identity.
        evaluate("(()=>{const data="+STORE+";data.artifacts=data.artifacts.filter(item=>item.id!=='website-v2');const task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.contentStream.items=task.contentStream.items.filter(item=>item.artifactId!=='website-v2');const saved=data.projectDeliveries[0];saved.headArtifactId="+json.dumps(artifact)+";saved.activeArtifactId="+json.dumps(artifact)+";saved.publishedArtifactId="+json.dumps(artifact)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('!!document.querySelector('+json.dumps(card)+')')
        command('press','Escape');wait('!document.querySelector('+json.dumps(dialog)+')')
        evaluate("(()=>{const data="+STORE+";data.projectDeliveries[0].publishError='模拟构建失败';localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('!!document.querySelector('+json.dumps(dashboard)+')')
        open_settings();wait('!!document.querySelector('+json.dumps(dialog+' [data-web-publish-fix]')+')')
        command('click',dialog+' [data-web-publish-detail]')
        error_dialog='[role=dialog][aria-label="发布错误详情"]';wait('!!document.querySelector('+json.dumps(error_dialog)+')')
        assert evaluate('document.querySelector('+json.dumps(error_dialog+' pre')+').textContent.includes("模拟构建失败")'),'error details retain the recorded message'
        command('click',error_dialog+' [data-web-publish-copy]');wait('document.querySelector('+json.dumps(error_dialog+' [data-web-publish-copy]')+')?.textContent.includes("已复制")')
        command('press','Escape');wait('!document.querySelector('+json.dumps(error_dialog)+')')
        task_count=evaluate(f'{STORE}.tasks.length')
        command('click',dialog+' [data-web-publish-detail]');wait('!!document.querySelector('+json.dumps(error_dialog)+')')
        command('click',error_dialog+' [data-web-publish-detail-fix]')
        wait("document.querySelector('[data-primary-editor=true]')?.dataset.editorSource.includes('模拟构建失败')")
        wait("document.activeElement===document.querySelector('[data-primary-editor=true]')")
        assert evaluate(f'{STORE}.tasks.length==={task_count}'),'error details prepare a draft without submitting'
        open_settings();wait('!!document.querySelector('+json.dumps(dialog+' [data-web-publish-fix]')+')')
        command('click',dialog+' [data-web-publish-fix]')
        wait("document.querySelector('[data-primary-editor=true]')?.dataset.editorSource.includes('模拟构建失败')")
        assert evaluate(f'{STORE}.tasks.length==={task_count}'),'asking for a fix only prepares a draft'
        open_settings();wait('!!document.querySelector('+json.dumps(dialog+' [data-web-publish-retry]')+')')
        command('scrollintoview',dialog+' [data-web-publish-retry]');command('click',dialog+' [data-web-publish-retry]')
        wait(f"{STORE}.projectDeliveries?.[0]?.publishError===undefined")
        wait('!!document.querySelector('+json.dumps(success+' [data-web-publish-success]')+')')
        assert evaluate('document.querySelector('+json.dumps(success)+').textContent.includes("最新版本")'),'retry shows the simulated update result'
        command('click',success+' [data-web-publish-success-close]')
        wait('document.activeElement===document.querySelector('+json.dumps(dashboard)+')')
        evaluate("(()=>{const data="+STORE+";data.projectDeliveries[0].readOnly=true;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('!!document.querySelector('+json.dumps(card)+')')
        assert evaluate('document.querySelector('+json.dumps(card+' [data-preview-open]')+').disabled && !document.querySelector('+json.dumps(dashboard)+') && !document.querySelector('+json.dumps(card+' [data-project-delivery-action]')+')'),'read-only cards cannot modify or open the local project'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+"),artifact=data.artifacts.find(item=>item.id==="+json.dumps(artifact)+");for(const dev of [task.development,artifact.development]){delete dev.focusRelease;delete dev.focusRecordedCounts;dev.projectPlatform='game'}data.projectDeliveries[0].readOnly=false;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait('document.querySelector('+json.dumps(card)+')?.dataset.projectPlatform==="game"')
        assert evaluate('document.querySelector('+json.dumps(card)+').textContent.includes("游戏")'),'explicit game records select the game card'
        command('scrollintoview',summary);command('click',summary)
        settings=card+' [data-project-publish-settings]'
        assert evaluate('(()=>{const button=document.querySelector('+json.dumps(settings)+'),rect=button.getBoundingClientRect();return button.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2))})()'),'game project settings are visible and receive pointer events'
        command('click',settings);wait('!!document.querySelector(\'[role=dialog][aria-label="发布游戏"]\')')
        command('press','Escape');wait('!document.querySelector(\'[role=dialog][aria-label="发布游戏"]\')')
        command('scrollintoview',card+' [data-preview-open]');command('click',card+' [data-preview-open]')
        wait("!!document.querySelector('aside[data-open=true] [data-testid=development-workspace],.mobile-preview [data-testid=development-workspace]')")
        click('创建分享');wait("location.hash.includes('snapshot=')")
        assert evaluate("(()=>{const raw=new URLSearchParams(location.hash.split('?')[1]||'').get('snapshot');return !!raw&&!('projectThumbnail' in JSON.parse(raw))})()"),'portable links omit locally stored project thumbnails'
        no_overflow();check(client+' web and game project dispatch, local preview, simulated publication, read-only and reload')
