"""Local message template snapshot: inline reference, dialog and keyboard behavior."""
import json
from verify_helpers import STORE,reset_desktop,role_clicker, install_long_fixture


def verify_game_template(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    command('set','viewport','1440','900')
    reset_desktop(desktop,click,wait);install_long_fixture(command,evaluate,wait)
    task='example-project-32'
    image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
    template={'id':'local-game','title':'示例游戏模板','description':'本地示例详情','prompt':'创建一个棋盘游戏','thumbnail':image,'cover':image,'images':[image,'data:image/png;base64,YmFk'],'simulated':True}
    evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");if(!task)throw Error('missing task');task.gameTemplate="+json.dumps(template,ensure_ascii=False)+";localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));return true})()")
    command('reload');wait("window.__TEAM_APP__?.ready === true")
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,700)]:
        command('set','viewport',str(width),str(height))
        if client=='desktop':desktop('task/'+task)
        else:mobile('task','?id='+task)
        button='[data-turn-id="'+task+'"] [data-message-content] [data-game-template="local-game"]'
        dialog='[data-testid="game-template-dialog"]'
        wait('!!document.querySelector('+json.dumps(button)+')')
        assert evaluate('(()=>{const e=document.querySelector('+json.dumps(button)+');return e.closest("[data-message-content]").querySelector(".th-game-reference+p")!==null})()'),'the template reference precedes message text inside the message'
        command('scrollintoview',button)
        if client=='desktop':
            command('hover',button)
            wait("!!document.querySelector('[data-testid=reference-hover][data-reference-kind=game] img')")
            assert evaluate("document.querySelector('[data-testid=reference-hover] img').naturalWidth===1"),'hover uses the recorded local cover'
        command('focus',button);command('press','Enter')
        wait('!!document.querySelector('+json.dumps(dialog)+')')
        assert evaluate('document.querySelector('+json.dumps(dialog)+').textContent.includes("本地模拟模板，未连接模板库")'),'simulated template is marked locally'
        assert evaluate('document.querySelector('+json.dumps(dialog+' .th-game-template-preview img')+').naturalWidth===1'),'recorded image renders in the viewer'
        command('press','ArrowRight')
        wait('document.querySelector('+json.dumps(dialog+' .th-game-template-preview')+').textContent.includes("没有记录模板图片")')
        assert evaluate('document.querySelectorAll('+json.dumps(dialog+' .th-game-template-thumbs button')+')[1].getAttribute("aria-pressed")==="true"'),'invalid image falls back without changing selected identity'
        command('click',dialog+' .th-game-template-thumbs button:first-child')
        wait('!!document.querySelector('+json.dumps(dialog+' .th-game-template-preview img')+')')
        command('click',dialog+' [data-game-template-copy]')
        wait('document.querySelector('+json.dumps(dialog+' [data-game-template-copy]')+').textContent.includes("已复制")')
        no_overflow()
        command('press','Escape');wait('!document.querySelector('+json.dumps(dialog)+')')
        wait('document.activeElement===document.querySelector('+json.dumps(button)+')')
        command('reload');wait('!!document.querySelector('+json.dumps(button)+')')
        check(client+' '+str(width)+': local template reference, cover, image fallback, navigation, copy, dismissal, focus and reload')
