"""Recorded feature choices are edited and confirmed only in local mock state."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_feature_plan(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['320','740']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地应用方案组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        def feature(ident,status='pending',readonly=False):
            return {'id':ident,'type':'feature-plan','title':'报销审批应用方案','status':status,'readOnly':readonly,'features':[{'id':'new','text':'拍摄票据'},{'id':'approval','text':'审批报销'}],'styles':[{'id':'light','name':'简洁'},{'id':'dark','name':'深色'}],'selectedStyleId':'light','powers':[{'id':'storage','name':'文件存储','description':'仅为本地记录','selected':False},{'id':'database','name':'数据库','description':'仅为本地记录','selected':True}]}
        readonly_feature=feature('feature-readonly',readonly=True);readonly_feature['shopify']={'available':True}
        skip_feature=feature('feature-skip');skip_feature['shopify']={'available':True}
        live_feature=feature('feature-live');live_feature['shopify']={'available':True};live_feature['styles'][0]['cover']='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jM1sAAAAASUVORK5CYII='
        auto_feature=feature('feature-auto');auto_feature['countdown']={'deadline':1}
        cancel_feature=feature('feature-cancel');cancel_feature['countdown']={'deadline':1}
        editor_feature=feature('feature-editor');editor_feature['countdown']={'deadline':1}
        events=[{'id':'intro','type':'chat','text':'整理应用功能'},feature('feature-initializing','initiating'),readonly_feature,skip_feature,live_feature,auto_feature,cancel_feature,editor_feature,{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};task.contentStream.items.find(item=>item.id==='feature-auto').countdown.deadline=Date.now()+8000;for(const id of ['feature-cancel','feature-editor'])task.contentStream.items.find(item=>item.id===id).countdown.deadline=Date.now()+60000;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        card=turn+' [data-feature-plan-id=feature-live]';readonly=turn+' [data-feature-plan-id=feature-readonly]';skip=turn+' [data-feature-plan-id=feature-skip]'
        wait('!!document.querySelector('+json.dumps(card)+')')
        auto=turn+' [data-feature-plan-id=feature-auto]';cancel=turn+' [data-feature-plan-id=feature-cancel]'
        wait('!!document.querySelector('+json.dumps(auto+' [data-feature-countdown]')+')')
        wait('document.querySelector('+json.dumps(auto)+')?.dataset.featurePlanStatus==="confirmed"')
        assert evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='feature-auto').skipped===true"), 'only the explicit local countdown simulates skip'
        command('scrollintoview',cancel+' [data-feature-add]');command('click',cancel+' [data-feature-add]')
        wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='feature-cancel').countdown.stopped===true")
        assert evaluate('!document.querySelector('+json.dumps(cancel+' [data-feature-countdown]')+') && !!document.querySelector('+json.dumps(cancel+' [data-feature-input]')+')'), 'starting an edit stops the countdown before showing a draft'
        command('fill','[data-primary-editor=true]','保留未发送草稿')
        wait(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='feature-editor').countdown.stopped===true")
        assert evaluate('!document.querySelector('+json.dumps(readonly+' [data-feature-add]')+') && !document.querySelector('+json.dumps(readonly+' [data-feature-shop-choose]')+') && !document.querySelector("[data-feature-plan-id=feature-initializing] .th-feature-nav")')
        shop=card+' [data-feature-shop-choose]';command('scrollintoview',shop);command('click',shop);shop_dialog='.th-feature-shop-dialog[role=dialog]';wait('!!document.querySelector('+json.dumps(shop_dialog)+')')
        assert evaluate('document.querySelector('+json.dumps(shop_dialog)+').textContent.includes("不连接或创建真实商店")')
        command('press','Escape');wait('!document.querySelector('+json.dumps(shop_dialog)+')');wait('document.activeElement===document.querySelector('+json.dumps(shop)+')')
        command('click',shop);command('click',shop_dialog+' [data-feature-shop-create]');wait('document.querySelector('+json.dumps(card+' [data-feature-shop-mode]')+')?.dataset.featureShopMode==="create"')
        command('click',card+' [data-feature-shop-configure]');command('click',shop_dialog+' [data-feature-shop-connect]');wait('document.querySelector('+json.dumps(card+' [data-feature-shop-mode]')+')?.dataset.featureShopMode==="connect"')
        command('scrollintoview',card+' [data-feature-id=new] [data-feature-edit]');command('click',card+' [data-feature-id=new] [data-feature-edit]')
        assert evaluate('document.querySelector('+json.dumps(card+' [data-feature-next]')+').disabled && document.querySelector('+json.dumps(card+' [data-feature-id=approval] [data-feature-remove]')+').disabled'),'an unfinished edit cannot be discarded by navigation or another row action'
        command('fill',card+' [data-feature-input]','拍摄并识别票据');command('click',card+' [data-feature-save]')
        wait('document.querySelector('+json.dumps(card+' [data-feature-id=new]')+').textContent.includes("拍摄并识别票据")')
        command('click',card+' [data-feature-add]');command('fill',card+' [data-feature-input]','统计预算');command('click',card+' [data-feature-save]')
        wait('!!document.querySelector('+json.dumps(card+' [data-feature-id=local-1]')+')')
        command('click',card+' [data-feature-id=approval] [data-feature-remove]');wait('!document.querySelector('+json.dumps(card+' [data-feature-id=approval]')+')')
        command('scrollintoview',card+' [data-feature-next]');command('click',card+' [data-feature-next]');wait('!!document.querySelector('+json.dumps(card+' [data-feature-style=dark]')+')')
        assert evaluate('!!document.querySelector('+json.dumps(card+' [data-feature-style=light] img')+') && document.querySelector('+json.dumps(card+' [data-feature-style=dark]')+').textContent.includes("封面未记录")'), 'recorded covers and missing-cover fallback remain distinct'
        command('click',card+' [data-feature-style=dark]');wait('document.querySelector('+json.dumps(card+' [data-feature-style=dark]')+').getAttribute("aria-pressed")==="true"')
        command('click',card+' [data-feature-next]');wait('!!document.querySelector('+json.dumps(card+' [data-feature-power=storage]')+')')
        command('click',card+' [data-feature-power=storage]');wait('document.querySelector('+json.dumps(card+' [data-feature-power=storage]')+').checked')
        all_button=card+' [data-feature-all]';command('scrollintoview',all_button)
        evaluate('document.querySelector('+json.dumps(all_button)+').scrollIntoView({block:"center"})')
        wait('(()=>{const n=document.querySelector('+json.dumps(all_button)+'),r=n.getBoundingClientRect();return n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()')
        command('click',all_button);modal='.th-feature-dialog[role=dialog]';wait('!!document.querySelector('+json.dumps(modal)+')')
        assert evaluate('document.querySelector('+json.dumps(modal)+').textContent.includes("文件存储")')
        assert evaluate('document.querySelectorAll('+json.dumps(modal+' [data-power-id]')+').length===9 && !!document.querySelector('+json.dumps(modal+' [data-power-id=voice-to-text]')+') && !!document.querySelector('+json.dumps(modal+' [data-power-id=llm]')+')'), 'the all-powers catalog is complete and does not depend on this event’s selected subset'
        assert evaluate('document.querySelector('+json.dumps(modal)+').textContent.includes("不代表已开通")'), 'the catalog does not claim a real service connection'
        command('click',modal+' [data-feature-all-close]');wait('!document.querySelector('+json.dumps(modal)+')');wait('document.activeElement===document.querySelector('+json.dumps(card+' [data-feature-all]')+')')
        command('scrollintoview',card+' [data-feature-build]');command('click',card+' [data-feature-build]');wait('document.querySelector('+json.dumps(card)+').dataset.featurePlanStatus==="confirmed"');wait('document.activeElement===document.querySelector('+json.dumps(card)+')')
        command('click',card+' [data-feature-toggle]');wait('document.querySelector('+json.dumps(card+' [data-feature-toggle]')+').getAttribute("aria-expanded")==="true"')
        assert evaluate('document.querySelector('+json.dumps(card+' [data-feature-power=storage]')+').checked && document.querySelector('+json.dumps(card+' [data-feature-power=storage]')+').disabled')
        command('scrollintoview',skip+' [data-feature-shop-dismiss]');command('click',skip+' [data-feature-shop-dismiss]');wait('!document.querySelector('+json.dumps(skip+' [data-feature-shop-choose]')+')')
        command('scrollintoview',skip+' [data-feature-skip]');command('click',skip+' [data-feature-skip]');wait('document.querySelector('+json.dumps(skip)+').dataset.featurePlanStatus==="confirmed"')
        command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        wait('document.querySelector('+json.dumps(card)+')?.dataset.featurePlanStatus==="confirmed" && document.querySelector('+json.dumps(skip)+')?.dataset.featurePlanStatus==="confirmed"')
        saved=evaluate(f"{STORE}.tasks.find(item=>item.id==={json.dumps(task_id)}).contentStream.items.find(item=>item.id==='feature-live')")
        assert saved['selectedStyleId']=='dark' and saved['powers'][0]['selected'] and saved['shopify']['mode']=='connect' and [row['text'] for row in saved['features']]==['拍摄并识别票据','统计预算']
        no_overflow();check(client+' mock feature editing, styles, powers, confirmation, skip and history')
