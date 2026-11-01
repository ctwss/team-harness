"""Read a local ZIP tree and bounded members without extracting to disk."""
import base64
import io
import json
import zipfile
from verify_helpers import STORE, reset_desktop, role_clicker


def archive_fixture():
    output=io.BytesIO()
    with zipfile.ZipFile(output,'w',compression=zipfile.ZIP_DEFLATED) as archive:
        archive.writestr('docs/readme.md','本地归档内容\n第二行')
        archive.writestr('docs/unsafe.svg','<svg xmlns="http://www.w3.org/2000/svg"></svg>')
        archive.writestr('image.png',base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jM1sAAAAASUVORK5CYII='))
    return base64.b64encode(output.getvalue()).decode()


def verify_archive_preview(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['390','844']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        evaluate("(()=>{const create=URL.createObjectURL,revoke=URL.revokeObjectURL,track={created:[],revoked:[]};URL.createObjectURL=function(o){const u=create.call(URL,o);track.created.push(u);return u};URL.revokeObjectURL=function(u){track.revoked.push(u);return revoke.call(URL,u)};track.restore=()=>{URL.createObjectURL=create;URL.revokeObjectURL=revoke};window.__archiveUrls=track})()")
        command('fill','[data-primary-editor=true]','查看压缩包')
        evaluate("(()=>{const files=new DataTransfer(),bytes=Uint8Array.from(atob("+json.dumps(archive_fixture())+"),c=>c.charCodeAt(0));files.items.add(new File([bytes],'项目资料.zip',{type:'application/zip'}));files.items.add(new File(['bad'],'损坏.zip',{type:'application/zip'}));document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:files}))})()")
        wait("!!document.querySelector('[aria-label=\"移除附件 损坏.zip\"]')");command('click','[data-testid=composer-send]');wait(f"{STORE}.tasks[0].status==='succeeded'")
        task_id=evaluate(f'{STORE}.tasks[0].id');gallery='[data-turn-id="'+task_id+'"] [data-testid=message-attachments]';bad=gallery+' [title="损坏.zip"]';valid=gallery+' [title="项目资料.zip"]'
        command('scrollintoview',bad);command('click',bad);wait("document.querySelector('[data-archive-preview]')?.textContent.includes('无法读取此 ZIP')")
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        command('scrollintoview',valid);command('focus',valid);command('press','Enter');wait("!!document.querySelector('[data-archive-tree]')")
        command('click','[data-archive-toggle="docs"]');command('click','[data-archive-entry="docs/readme.md"]')
        wait("document.querySelector('[data-archive-content]')?.textContent.includes('本地归档内容')")
        if client=='mobile':
            assert evaluate("!document.querySelector('[data-archive-tree]') && document.activeElement===document.querySelector('[data-archive-tree-toggle]')")
        if client=='mobile':
            command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        command('scrollintoview',bad);command('click',bad)
        wait("document.querySelector('[data-archive-preview]')?.textContent.includes('无法读取此 ZIP')")
        assert evaluate("!document.querySelector('[data-archive-preview]').textContent.includes('本地归档内容')"),'switching archive tabs cannot show the previous file contents'
        command('find','role','tab','click','--name','项目资料.zip','--exact');wait("!!document.querySelector('[data-archive-tree]')")
        command('click','[data-archive-toggle="docs"]')
        command('click','[data-archive-entry="image.png"]');wait("document.querySelector('[data-archive-content] img')?.naturalWidth===1")
        if client=='mobile':command('click','[data-archive-tree-toggle]')
        command('click','[data-archive-entry="docs/unsafe.svg"]');wait("document.querySelector('[data-archive-content]')?.textContent.includes('暂不支持预览')")
        wait('window.__archiveUrls.created.length===1 && window.__archiveUrls.created.every(url=>window.__archiveUrls.revoked.includes(url))')
        no_overflow();command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        focus_target=bad if client=='mobile' else valid
        assert evaluate('document.activeElement===document.querySelector('+json.dumps(focus_target)+')'),'closing returns focus to the control that opened the workspace'
        evaluate('window.__archiveUrls.restore();true');command('reload');wait('!!document.querySelector('+json.dumps(valid)+')')
        command('scrollintoview',valid);command('click',valid);wait("document.querySelector('[data-archive-preview]')?.textContent.includes('原文件未保留')")
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        check(client+' local ZIP tree, text and image, unsupported and invalid entries, reload and URL cleanup')
