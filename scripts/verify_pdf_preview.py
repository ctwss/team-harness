"""Preview a real local PDF, a malformed file and a missing original without external services."""
import base64
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def pdf_fixture():
    first=b'BT /F1 24 Tf 72 720 Td (Local PDF page one) Tj ET'
    second=b'BT /F1 24 Tf 72 720 Td (Local PDF page two) Tj ET'
    objects=[b'<< /Type /Catalog /Pages 2 0 R >>',b'<< /Type /Pages /Kids [3 0 R 6 0 R] /Count 2 >>',b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',b'<< /Length %d >>\nstream\n'%len(first)+first+b'\nendstream',b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 7 0 R >>',b'<< /Length %d >>\nstream\n'%len(second)+second+b'\nendstream']
    data=bytearray(b'%PDF-1.4\n');offsets=[]
    for i,obj in enumerate(objects,1):
        offsets.append(len(data));data.extend(f'{i} 0 obj\n'.encode()+obj+b'\nendobj\n')
    xref=len(data);data.extend(f'xref\n0 {len(objects)+1}\n0000000000 65535 f \n'.encode())
    data.extend(b''.join(f'{offset:010d} 00000 n \n'.encode() for offset in offsets))
    data.extend(f'trailer\n<< /Size {len(objects)+1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n'.encode())
    return base64.b64encode(data).decode()


def verify_pdf_preview(command,evaluate,wait,desktop,mobile,no_overflow,check,clients=(('desktop',1440,900),('mobile',390,844),('mobile',320,740))):
    click=role_clicker(command)
    for client,width,height in clients:
        command('set','viewport',str(width),str(height))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        evaluate("(()=>{const create=URL.createObjectURL,revoke=URL.revokeObjectURL,WorkerClass=window.Worker,track={created:[],revoked:[]},workers={created:0,terminated:0};URL.createObjectURL=function(o){const u=create.call(URL,o);track.created.push(u);return u};URL.revokeObjectURL=function(u){track.revoked.push(u);return revoke.call(URL,u)};window.Worker=new Proxy(WorkerClass,{construct(target,args){const worker=Reflect.construct(target,args),terminate=worker.terminate;workers.created++;worker.terminate=function(){workers.terminated++;return terminate.call(worker)};return worker}});track.restore=()=>{URL.createObjectURL=create;URL.revokeObjectURL=revoke;window.Worker=WorkerClass};window.__pdfUrls=track;window.__pdfWorkers=workers})()")
        command('fill','[data-primary-editor=true]','查看本地 PDF')
        evaluate("(()=>{const files=new DataTransfer(),bytes=Uint8Array.from(atob("+json.dumps(pdf_fixture())+"),c=>c.charCodeAt(0));files.items.add(new File([bytes],'本地报告.pdf',{type:'application/pdf'}));files.items.add(new File(['bad'],'损坏报告.pdf',{type:'application/pdf'}));files.items.add(new File(['%PDF-1.4\\ninvalid'],'伪造报告.pdf',{type:'application/pdf'}));document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:files}))})()")
        wait("!!document.querySelector('[aria-label=\"移除附件 伪造报告.pdf\"]')");command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        gallery='[data-turn-id="'+task_id+'"] [data-testid=message-attachments]'
        bad=gallery+' [title="损坏报告.pdf"]';invalid=gallery+' [title="伪造报告.pdf"]';valid=gallery+' [title="本地报告.pdf"]'
        command('scrollintoview',bad);command('click',bad)
        wait("document.querySelector('[data-pdf-preview]')?.textContent.includes('无法读取此 PDF')")
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        command('scrollintoview',invalid);command('click',invalid)
        wait("document.querySelector('[data-pdf-preview]')?.textContent.includes('无法读取此 PDF')")
        wait('window.__pdfWorkers.created>0 && window.__pdfWorkers.terminated===window.__pdfWorkers.created')
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        command('scrollintoview',valid);command('focus',valid);command('press','Enter')
        full='[data-pdf-pagination=full]';page=full+' input'
        wait("document.querySelector("+json.dumps(page)+")?.value==='1' && document.querySelector("+json.dumps(full)+").textContent.includes('/ 2')")
        wait("!!document.querySelector('[data-testid=pdf-viewer] [data-page-number=\"1\"] canvas')")
        wait("document.querySelector('[data-testid=pdf-viewer] [data-page-number=\"1\"] .textLayer')?.textContent.includes('Local PDF page one')")
        assert evaluate("document.querySelector('[data-pdf-preview]').textContent.includes('当前标签页')")
        for _ in range(3):
            command('click',full+' [aria-label="下一页"]');wait("document.querySelector("+json.dumps(page)+")?.value==='2'")
            command('fill',page,'1');command('press','Enter');wait("document.querySelector("+json.dumps(page)+")?.value==='1'")
        command('fill',page,'999');command('press','Tab');wait("document.querySelector("+json.dumps(page)+")?.value==='1'")
        evaluate("document.querySelector('[data-testid=pdf-viewer] [data-page-number=\"2\"]').scrollIntoView({block:'start'});true")
        wait("document.querySelector("+json.dumps(page)+")?.value==='2'")
        if client=='mobile':
            mini='[data-pdf-pagination=mini] input';wait("document.querySelector("+json.dumps(mini)+")?.value==='2'")
            command('fill',mini,'1');command('press','Enter');wait("document.querySelector("+json.dumps(page)+")?.value==='1'")
        command('click','[data-pdf-native]');wait("document.querySelector('[data-testid=pdf-frame]')?.src.startsWith('blob:')")
        native_url=evaluate("document.querySelector('[data-testid=pdf-frame]').src")
        assert evaluate("document.querySelector('[data-testid=pdf-frame]').getAttribute('title')==='本地报告.pdf'")
        command('click','[data-pdf-native]');wait('window.__pdfUrls.revoked.includes('+json.dumps(native_url)+')')
        wait("document.querySelector("+json.dumps(page)+")?.value==='1'")
        no_overflow();command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        wait('window.__pdfWorkers.terminated===window.__pdfWorkers.created')
        assert evaluate('document.activeElement===document.querySelector('+json.dumps(valid)+')'),'closing returns focus to the source file'
        evaluate('window.__pdfUrls.restore();true');command('reload');wait('!!document.querySelector('+json.dumps(valid)+')')
        command('scrollintoview',valid);command('click',valid)
        wait("document.querySelector('[data-pdf-preview]')?.textContent.includes('原文件未保留')")
        command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        check(client+' '+str(width)+' two-page local PDF, synchronized navigation, selectable text, native fallback, malformed files, reload fallback and focus')
