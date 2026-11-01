"""Read bounded local OOXML text and tables without executing embedded content."""
import base64
import io
import json
import zipfile
from verify_helpers import STORE, reset_desktop, role_clicker


def zipped(parts):
    out=io.BytesIO()
    with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED) as archive:
        for name,contents in parts.items():archive.writestr(name,contents)
    return base64.b64encode(out.getvalue()).decode()


def office_fixtures():
    body='<w:document xmlns:w="urn:word"><w:body><w:p><w:r><w:t>本地报告正文</w:t></w:r></w:p><w:tbl><w:tr><w:tc><w:p><w:r><w:t>审批记录</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body></w:document>'
    comments='<w:comments xmlns:w="urn:word"><w:comment w:id="0" w:author="评审甲" w:date="2026-10-31T10:00:00Z"><w:p><w:r><w:t>请补充审批规则</w:t></w:r></w:p></w:comment><w:comment w:id="1"><w:p><w:r><w:t>&lt;img src=x onerror=alert(1)&gt;</w:t></w:r></w:p></w:comment></w:comments>'
    word=zipped({'word/document.xml':body,'word/comments.xml':comments})
    broken_comments=zipped({'word/document.xml':body,'word/comments.xml':'<w:comments>'})
    book=zipped({
      'xl/workbook.xml':'<workbook xmlns="urn:x" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="预算" r:id="r1"/><sheet name="明细" r:id="r2"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels':'<Relationships xmlns="urn:rels"><Relationship Id="r1" Target="worksheets/sheet1.xml"/><Relationship Id="r2" Target="worksheets/sheet2.xml"/></Relationships>',
      'xl/sharedStrings.xml':'<sst xmlns="urn:x"><si><t>预算项目</t></si></sst>',
      'xl/worksheets/sheet1.xml':'<worksheet xmlns="urn:x"><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1"><f>2+2</f><v>4</v></c></row></sheetData></worksheet>',
      'xl/worksheets/sheet2.xml':'<worksheet xmlns="urn:x"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>报销明细</t></is></c></row></sheetData></worksheet>'})
    slides=zipped({'ppt/slides/slide1.xml':'<p:sld xmlns:p="urn:p" xmlns:a="urn:a"><a:t>封面文字</a:t></p:sld>','ppt/slides/slide2.xml':'<p:sld xmlns:p="urn:p" xmlns:a="urn:a"><a:t>第二页内容</a:t></p:sld>'})
    return word,book,slides,broken_comments


def verify_office_preview(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command);fixtures=office_fixtures()
    for client,width in (('desktop',1440),('mobile',390),('mobile',320)):
        command('set','viewport',*([str(width),'900'] if client=='desktop' else [str(width),'844']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','查看本地文档')
        evaluate("(()=>{const files=new DataTransfer(),specs="+json.dumps([['报告.docx',fixtures[0]],['预算.xlsx',fixtures[1]],['演示.pptx',fixtures[2]],['评论损坏.docx',fixtures[3]]],ensure_ascii=False)+";for(const [name,data] of specs){const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));files.items.add(new File([bytes],name,{type:'application/octet-stream'}))}files.items.add(new File(['bad'],'损坏.docx',{type:'application/octet-stream'}));document.querySelector('[data-primary-editor=true]').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:files}))})()")
        wait("!!document.querySelector('[aria-label=\"移除附件 损坏.docx\"]')");command('click','[data-testid=composer-send]');wait(f"{STORE}.tasks[0].status==='succeeded'")
        task=evaluate(f'{STORE}.tasks[0].id');gallery='[data-turn-id="'+task+'"] [data-testid=message-attachments]'
        def open_file(name,kind):
            target=gallery+' [title='+json.dumps(name,ensure_ascii=False)+']';command('scrollintoview',target);command('click',target);wait('document.querySelector("[data-office-preview]")?.dataset.officePreview==='+json.dumps(kind));return target
        def close_file():
            command('press','Escape');wait("!document.querySelector('[data-testid=workspace-attachment]')")
        target=open_file('报告.docx','word')
        assert evaluate("document.querySelector('[data-office-content]').textContent.includes('本地报告正文') && document.querySelector('[data-office-content] table').textContent.includes('审批记录')")
        wait("!!document.querySelector('[data-testid=office-comments-toggle][aria-label=\"评论（2）\"]')")
        command('click','[data-testid=office-comments-toggle]');wait("document.querySelector('[data-testid=office-comments]')?.textContent.includes('请补充审批规则')")
        assert evaluate("document.querySelector('[data-testid=office-comments]').textContent.includes('评审甲') && document.querySelector('[data-testid=office-comments]').textContent.includes('<img src=x onerror=alert(1)>') && !document.querySelector('[data-testid=office-comments] img')")
        no_overflow();command('focus','[data-testid=office-comments-toggle]');command('press','Space');wait("!document.querySelector('[data-testid=office-comments]')")
        assert evaluate("document.activeElement===document.querySelector('[data-testid=office-comments-toggle]')")
        close_file();assert evaluate('document.activeElement===document.querySelector('+json.dumps(target)+')')
        open_file('预算.xlsx','spreadsheet')
        assert evaluate("!document.querySelector('[data-testid=office-comments-toggle]')"),'other files must not inherit the previous file comments'
        assert evaluate("document.querySelector('[data-office-content]').textContent.includes('预算项目') && document.querySelector('[data-office-content]').textContent.includes('4')")
        first='[data-office-preview=spreadsheet] [role=tab]:first-child';command('focus',first);command('press','ArrowRight');wait("document.querySelector('[data-office-content]')?.textContent.includes('报销明细')")
        assert evaluate("document.activeElement?.getAttribute('role')==='tab' && document.activeElement?.getAttribute('aria-selected')==='true'")
        close_file();open_file('演示.pptx','presentation');wait("document.querySelector('[data-office-content]')?.textContent.includes('封面文字')")
        command('focus','[data-office-preview=presentation] [role=tab]:first-child');command('press','ArrowRight');wait("document.querySelector('[data-office-content]')?.textContent.includes('第二页内容')")
        assert evaluate("document.querySelector('[data-office-preview]').textContent.includes('不还原排版')")
        menu='[data-testid=office-presenter-menu] summary';wait('!!document.querySelector('+json.dumps(menu)+')')
        command('click',menu);command('click','[data-office-present-current]');wait("document.querySelector('[data-present-position]')?.textContent.trim()==='2 / 2'")
        assert evaluate("document.querySelector('[data-present-slide]').textContent.includes('第二页内容') && document.querySelector('[data-testid=office-presentation]').textContent.includes('本地文字演示')")
        focus=evaluate("(()=>{const dialog=document.querySelector('[data-testid=office-presentation]'),active=document.activeElement,close=dialog.querySelector('[aria-label=\"退出演示\"]');return {inside:dialog.contains(active),activeTag:active?.tagName,closeTag:close?.tagName,closeRects:close?.getClientRects().length,closeInert:!!close?.closest('[inert]'),closeDisabled:close?.disabled,controls:dialog.querySelectorAll('button:not(:disabled),[role=button]:not([disabled=true]),textarea,input,[contenteditable=true],[tabindex=\"0\"]').length}})()")
        assert focus['inside'],'presentation must take keyboard focus: '+repr(focus)
        no_overflow();command('press','ArrowLeft');wait("document.querySelector('[data-present-position]')?.textContent.trim()==='1 / 2'")
        command('press','Escape');wait("!document.querySelector('[data-testid=office-presentation]')");wait('document.activeElement===document.querySelector('+json.dumps(menu)+')')
        command('click',menu);command('click','[data-office-presenter-view]');wait("document.querySelector('[data-testid=office-presentation] aside')?.textContent.includes('第二页内容')")
        command('click','[data-present-next]');wait("document.querySelector('[data-testid=office-presentation] aside')?.textContent.includes('最后一页')");command('press','Escape')
        wait("!document.querySelector('[data-testid=office-presentation]')");command('click',menu);command('click','[data-office-present-start]');wait("document.querySelector('[data-present-position]')?.textContent.trim()==='1 / 2'")
        command('press','Escape');wait("!document.querySelector('[data-testid=office-presentation]')")
        no_overflow();close_file();open_file('评论损坏.docx','word')
        wait("!!document.querySelector('[data-testid=office-comments-toggle]')");command('click','[data-testid=office-comments-toggle]');wait("document.querySelector('[data-testid=office-comments] [role=alert]')?.textContent.includes('评论无法读取')")
        assert evaluate("document.querySelector('[data-office-content]').textContent.includes('本地报告正文')"),'broken optional comments must not hide the document'
        close_file()
        bad=gallery+' [title="损坏.docx"]'
        if not evaluate('!!document.querySelector('+json.dumps(bad)+')'):
            toggle=gallery+' .th-message-attachments-toggle';command('scrollintoview',toggle);command('click',toggle)
            wait('!!document.querySelector('+json.dumps(bad)+')')
        command('scrollintoview',bad);command('click',bad);wait("document.querySelector('.th-office-preview')?.textContent.includes('无法读取此 Office')")
        close_file();command('reload');target=gallery+' [title="报告.docx"]';wait('!!document.querySelector('+json.dumps(target)+')');command('scrollintoview',target);command('click',target);wait("document.querySelector('.th-office-preview')?.textContent.includes('原文件未保留')")
        close_file()
        summary={'id':'recorded-workbook','name':'摘要.xlsx','size':128,'type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','excerpt':'# 状态统计（本地摘要）\n\n| 状态 | 数量 |\n| --- | --- |\n| 完成 | 2 |'}
        events=[{'id':'summary-resource','type':'resource','file':summary},{'id':'answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task)+");task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');wait("!!document.querySelector('[data-testid=content-resource]')");click('摘要.xlsx')
        wait("document.querySelector('[data-testid=attachment-reader-body]')?.textContent.includes('状态统计（本地摘要）')")
        assert evaluate("document.querySelector('[data-testid=attachment-reader-body]').textContent.includes('原文件未保留')"),'legacy recorded summaries remain visible without claiming an original workbook'
        close_file();check(client+' '+str(width)+' local Office text, comments, presentation, keyboard, isolation, malformed and missing originals, legacy summary')
