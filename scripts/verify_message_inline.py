"""Structured local user-message fragments retain their source order and behavior."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker, install_long_fixture


def verify_message_inline(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    command('set','viewport','1440','900');reset_desktop(desktop,click,wait);install_long_fixture(command,evaluate,wait)
    task='example-project-32'
    template={'id':'inline-game','title':'示例游戏','simulated':True}
    skill={'kind':'skill','id':'skill-1','name':'分析技能','description':'本地模拟的分析工具','owner':'project','icon':'bookOpen','canOpen':True,'simulated':True}
    unavailable={'kind':'skill','id':'skill-2','name':'不可用技能','canOpen':False,'simulated':True}
    parts=[{'kind':'text','text':'**请使用 '},skill,{'kind':'text','text':'** 处理 '},{'kind':'local-file','displayName':'说明.txt','relativePath':'docs/说明.txt','devicePath':'/demo/docs/说明.txt','directory':False},{'kind':'text','text':'，通知 '},{'kind':'mention','mention':'user','name':'小林'},{'kind':'text','text':'，查看 '},{'kind':'game','template':template},{'kind':'text','text':' 和 '},unavailable,{'kind':'text','text':'，查看 [链接中的 '},skill,{'kind':'text','text':'](https://example.invalid)。'}]
    plain='**请使用 分析技能** 处理 docs/说明.txt，通知 小林，查看 示例游戏 和 不可用技能，查看 [链接中的 分析技能](https://example.invalid)。'
    evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.prompt="+json.dumps(plain,ensure_ascii=False)+";task.inlineContents="+json.dumps({'schema':1,'parts':parts},ensure_ascii=False)+";task.gameTemplate="+json.dumps(template,ensure_ascii=False)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
    command('reload');wait('window.__TEAM_APP__?.ready === true')
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,700)]:
        command('set','viewport',str(width),str(height))
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        root='[data-turn-id="'+task+'"] [data-message-content]'
        wait('document.querySelector('+json.dumps(root)+')?.querySelectorAll("[data-inline-kind], [data-game-template]").length===6')
        assert evaluate('Array.from(document.querySelector('+json.dumps(root)+').querySelectorAll("[data-inline-kind], [data-game-template]")).map(e=>e.dataset.inlineKind||"game")')==['skill','local-file','mention','game','skill','skill'],'the six tags keep their original positions and the implicit game tag is not duplicated'
        assert evaluate('document.querySelector('+json.dumps(root+' strong [data-inline-kind=skill]')+')?.textContent.includes("分析技能")'),'Markdown emphasis encloses the referenced skill'
        assert evaluate('!!document.querySelector('+json.dumps(root+' a [data-inline-kind=skill]')+') && !document.querySelector('+json.dumps(root+' a [data-inline-kind=skill] button')+')'),'an inline tag cannot create a nested button inside a link'
        skill_button=root+' [data-inline-kind=skill] button'
        assert evaluate('Array.from(document.querySelectorAll('+json.dumps(root+' [data-inline-kind=skill]')+')).some(e=>e.textContent.includes("不可用技能")&&!e.querySelector("button"))'),'a missing or inaccessible skill has no fake action'
        command('scrollintoview',skill_button);command('hover',skill_button)
        wait("document.querySelector('[data-testid=reference-hover][data-reference-kind=skill] [data-reference-skill-owner=project]')?.textContent==='项目'")
        assert evaluate("(()=>{const h=document.querySelector('[data-testid=reference-hover][data-reference-kind=skill]');return !!h.querySelector('[data-reference-skill-icon=bookOpen]')&&h.querySelector('p')?.textContent==='本地模拟的分析工具'&&!!h.querySelector('[data-reference-skill-owner=project] svg')&&!!h.querySelector('[data-reference-hover-open]')})()"),'the skill hover keeps its recorded icon, description, source badge and open action distinct'
        assert evaluate('!!document.querySelector('+json.dumps(skill_button+' [data-icon=bookOpen]')+')'),'the inline tag uses the same recorded icon as its hover'
        command('focus',skill_button);command('press','Enter')
        wait("document.querySelector('[data-testid=inline-skill-dialog]')?.textContent.includes('本地模拟的分析工具')")
        assert evaluate("document.querySelector('[data-testid=inline-skill-dialog]').textContent.includes('本地模拟技能')")
        command('press','Escape');wait("!document.querySelector('[data-testid=inline-skill-dialog]')")
        wait('document.activeElement===document.querySelector('+json.dumps(skill_button)+')')
        unavailable_tag=root+' [data-inline-kind=skill]:not([data-hover-owner-kind]) .th-inline-tag'
        command('scrollintoview',unavailable_tag);command('hover',unavailable_tag)
        wait("!document.querySelector('[data-testid=reference-hover]')")
        assert evaluate('!document.querySelector('+json.dumps(unavailable_tag)+').closest("[data-reference-hover-anchor]")'),'an unresolved skill without metadata has no empty hover that could cover neighbouring tags'
        command('scrollintoview',skill_button);command('hover',skill_button);wait("!!document.querySelector('[data-testid=reference-hover] [data-reference-hover-open]')")
        command('click','[data-testid=reference-hover] [data-reference-hover-open]');wait("!!document.querySelector('[data-testid=inline-skill-dialog]')")
        command('press','Escape');wait("!document.querySelector('[data-testid=inline-skill-dialog]')")
        game=root+' [data-game-template="inline-game"]'
        command('scrollintoview',game);command('click',game);wait("!!document.querySelector('[data-testid=game-template-dialog]')")
        command('press','Escape');wait("!document.querySelector('[data-testid=game-template-dialog]')")
        no_overflow();command('reload');wait('!!document.querySelector('+json.dumps(skill_button)+')')
        check(client+' '+str(width)+': ordered text, markdown, skill and file/mention/game tags; skill permission, dialogs and reload')
    for client in ('desktop','mobile'):
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        code_parts=[{'kind':'text','text':'`'},{'kind':'mention','mention':'user','name':'小林'},{'kind':'text','text':'`'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.prompt='`小林`';task.inlineContents="+json.dumps({'schema':1,'parts':code_parts},ensure_ascii=False)+";delete task.gameTemplate;localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
        command('reload');wait('!!document.querySelector('+json.dumps(root+' code')+')')
        assert evaluate('document.querySelector('+json.dumps(root+' code')+').textContent==="小林" && !document.querySelector('+json.dumps(root)+').textContent.includes("TEAM-HARNESS-INLINE")'),'unsupported code slot shows the readable original without internal marker text'
        check(client+' code position falls back to readable original text')
    desktop('task/'+task)
    owners=[('official','官方'),('user','个人'),('team','团队'),('project','项目'),('device','设备')]
    owner_parts=[]
    for kind,label in owners:
        if owner_parts:owner_parts.append({'kind':'text','text':' '})
        owner_parts.append({'kind':'skill','id':'skill-'+kind,'name':label+'技能','owner':kind,'canOpen':True,'simulated':True})
    evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.prompt="+json.dumps(' '.join(label+'技能' for _,label in owners),ensure_ascii=False)+";task.inlineContents="+json.dumps({'schema':1,'parts':owner_parts},ensure_ascii=False)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
    command('reload');wait('document.querySelectorAll('+json.dumps(root+' [data-inline-kind=skill]')+').length===5')
    for kind,label in owners:
        tag=root+' [data-hover-owner-kind="'+kind+'"] button';command('scrollintoview',tag);command('hover',tag)
        badge='[data-testid=reference-hover] [data-reference-skill-owner="'+kind+'"]'
        wait('document.querySelector('+json.dumps(badge)+')?.textContent==='+json.dumps(label,ensure_ascii=False))
        assert evaluate('!!document.querySelector('+json.dumps(badge+' svg path')+')'),'each explicitly recorded source has its own icon and label'
        command('press','Escape');wait("!document.querySelector('[data-testid=reference-hover]')")
    no_overflow();check('desktop: five explicit skill owner types keep their individual source labels and icons')
    read_only={'kind':'skill','id':'skill-read-only','name':'只读技能','description':'仅可查看的记录','owner':'user','canOpen':False,'simulated':True}
    evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.prompt='只读技能';task.inlineContents="+json.dumps({'schema':1,'parts':[read_only]},ensure_ascii=False)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
    command('reload');readonly_tag=root+' [data-inline-kind=skill] .th-inline-tag';wait('!!document.querySelector('+json.dumps(readonly_tag)+')');command('scrollintoview',readonly_tag);command('hover',readonly_tag)
    wait("document.querySelector('[data-testid=reference-hover] [data-reference-skill-owner=user]')?.textContent==='个人'")
    assert evaluate("document.querySelector('[data-testid=reference-hover] p')?.textContent==='仅可查看的记录' && !document.querySelector('[data-testid=reference-hover] [data-reference-hover-open]')"),'recorded read-only skills still show metadata without an open action'
