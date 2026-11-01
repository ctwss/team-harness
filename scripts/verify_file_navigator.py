"""The reader navigator searches and switches exact local files on both clients."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from verify_helpers import STORE,reset_desktop,role_clicker


def verify_file_navigator(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,740)]:
        command('set','viewport',str(width),str(height));reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','文件导航测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        files=[]
        for file_id,name,content in [('alpha','甲.txt','甲文件正文'),('beta','乙.txt','乙文件正文')]:
            files.append({'id':file_id,'name':name,'size':len(content.encode()),'type':'text/plain','excerpt':content,'reconstructedText':True})
        files.append({'id':'gamma','name':'摘要.txt','size':99,'type':'text/plain','excerpt':'部分内容'})
        events=[{'id':'file-'+file['id'],'type':'resource','file':file} for file in files]+[{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload')
        if client=='desktop':desktop('task/'+task_id)
        else:mobile('task','?id='+task_id)
        wait('!!document.querySelector('+json.dumps('[data-turn-id="'+task_id+'"] [data-testid=content-resource]')+')')
        command('find','role','button','click','--name','甲.txt','--exact')
        wait("document.querySelector('[data-testid=workspace-attachment]')?.textContent.includes('甲文件正文')")
        toggle='[data-file-navigator-toggle]';navigator='[data-testid=file-navigator]';search=navigator+' [aria-label="搜索文件"]'
        command('click',toggle);wait('!!document.querySelector('+json.dumps(navigator)+')')
        assert evaluate('document.querySelectorAll('+json.dumps(navigator+' [data-navigator-file]')+').length===3')
        assert evaluate('document.querySelector('+json.dumps(navigator+' [data-navigator-file-id=alpha]')+').getAttribute("aria-current")==="true"')
        assert evaluate('(()=>{const r=document.querySelector('+json.dumps(navigator)+').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})()'),'navigator fits the viewport'
        command('fill',search,'乙');wait('document.querySelectorAll('+json.dumps(navigator+' [data-navigator-file]')+').length===1')
        command('press','Escape');wait('document.querySelectorAll('+json.dumps(navigator+' [data-navigator-file]')+').length===3')
        command('click',navigator+' [data-navigator-file-id=beta]')
        wait("document.querySelector('[data-testid=workspace-attachment]')?.textContent.includes('乙文件正文')")
        assert evaluate('document.querySelector('+json.dumps(navigator+' [data-navigator-file-id=beta]')+').getAttribute("aria-current")==="true"'),'switching keeps the navigator and exact selection'
        resize=navigator+' [role=separator]';command('focus',resize);command('press','ArrowLeft');wait('document.querySelector('+json.dumps(resize)+').getAttribute("aria-valuenow")==="270"')
        point=evaluate('(()=>{const r=document.querySelector('+json.dumps(resize)+').getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)}})()')
        command('mouse','move',str(point['x']),str(point['y']));command('mouse','down');command('mouse','move',str(point['x']-20),str(point['y']));command('mouse','up')
        wait('document.querySelector('+json.dumps(resize)+').getAttribute("aria-valuenow")==="290"')
        command('click',navigator+' [aria-label="选择文件"]')
        assert evaluate('document.querySelector('+json.dumps(navigator+' [data-navigator-file-id=gamma]')+').disabled'),'partial text is not offered as a complete download'
        command('click',navigator+' .th-file-navigator-footer input[type=checkbox]')
        wait('document.querySelectorAll('+json.dumps(navigator+' [role=checkbox][aria-checked=true]')+').length===2')
        with TemporaryDirectory(prefix='team-harness-navigator-download-') as directory:
            destination=Path(directory)/'files.zip';command('download',navigator+' [aria-label="下载所选文件"]',str(destination))
            with ZipFile(destination) as archive:
                assert sorted(archive.read(name).decode() for name in archive.namelist())==['乙文件正文','甲文件正文']
        command('click',navigator+' .th-file-navigator-footer [aria-label="取消选择"]')
        command('focus',search);command('press','Escape');wait('!document.querySelector('+json.dumps(navigator)+')')
        assert evaluate('document.activeElement===document.querySelector('+json.dumps(toggle)+')'),'escape returns focus to navigator trigger'
        no_overflow();check(client+' '+str(width)+': search, exact file switch, resize, complete-text batch download and focus')
