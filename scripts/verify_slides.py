"""Recorded slide outline and local workspace preview are scoped to one tool event."""
import json,struct,tempfile,zlib
from verify_helpers import STORE, reset_desktop, role_clicker


def synthetic_png():
    def chunk(name,data):
        return struct.pack('!I',len(data))+name+data+struct.pack('!I',zlib.crc32(name+data)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('!IIBBBBB',1,1,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(b'\x00\x00\x80\xff\xff'))+chunk(b'IEND',b'')


def verify_slides(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    def rightclick(selector):
        command('scrollintoview',selector)
        position=evaluate('(()=>{const target=document.querySelector('+json.dumps(selector)+'),r=target.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,hit=document.elementFromPoint(x,y);return {x,y,reachable:hit===target||target.contains(hit)}})()')
        assert position['reachable'],'the slide element must remain reachable beneath the toolbar'
        assert evaluate('(()=>{const bar=document.querySelector("[data-slide-edit-toolbar]"),button=bar.querySelector("[type=button]");return getComputedStyle(button).whiteSpace==="nowrap" && button.getBoundingClientRect().height<40})()'),'slide toolbar controls keep their native layout at narrow widths'
        command('mouse','move',str(round(position['x'])),str(round(position['y'])));command('mouse','down','right');command('mouse','up','right')
    for client,width,height in [('desktop',1440,900),('mobile',390,844),('mobile',320,740)]:
        command('set','viewport',str(width),str(height))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地幻灯片组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        pages=[{'id':'page-'+str(i),'title':'第 '+str(i)+' 页','description':'页面说明 '+str(i),'content':'本地页面内容 '+str(i)} for i in range(1,8)]
        pages[2].pop('content');pages[2]['previewState']='generating'
        pages[3]['previewState']='unavailable'
        pages[4]['previewState']='generating'
        pages[5].pop('content');pages[5].pop('description');pages[5]['image']='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jM1sAAAAASUVORK5CYII='
        pages[6]['image']='data:image/png;base64,YmFk'
        pages.append({'id':'page-8','title':'HTML 第 8 页','html':'<meta http-equiv="refresh" content="0;url=https://example.com/"><link rel="preconnect" href="https://example.com/"><style>body{background:#eef}</style><h1>本地 HTML 幻灯片一</h1>'})
        pages.append({'id':'page-9','title':'HTML 第 9 页','html':'<h1>独立的第九页</h1>'})
        pages.append({'id':'page-10','title':'结构化第 10 页','structured':{'size':[960,540],'theme':{'colors':{'text':'#102030','accent':'#2455aa'},'textStyles':{}},'page':{'pageType':'content','background':{'type':'solid','color':'#ffffff'},'elements':[
            {'elementId':'heading','elementType':'text','bounds':[24,24,600,70],'content':{'text':'<strong>出差报销流程</strong><img src="https://invalid.example/x">','fontSize':28,'color':'$text'}},
            {'elementId':'shape','elementType':'shape','bounds':[24,120,100,60],'shapeName':'roundRect','fill':{'type':'solid','color':'$accent'}},
            {'elementId':'table','elementType':'table','bounds':[160,120,400,120],'rows':[[{'content':{'text':'项目'}},{'content':{'text':'金额'}}],[{'content':{'text':'交通'}},{'content':{'text':'120'}}]]},
            {'elementId':'chart','elementType':'chart','bounds':[24,260,300,200],'type':'bar','x':'类别','y':['金额'],'data':[{'类别':'交通','金额':40},{'类别':'住宿','金额':60}],'dataLabels':{'show':True}},
            {'elementId':'missing-chart','elementType':'chart','bounds':[350,260,200,200]},
            {'elementId':'plane-icon','elementType':'icon','bounds':[600,260,50,50],'iconName':'plane','fill':{'type':'solid','color':'$accent'}},
            {'elementId':'train-icon','elementType':'icon','bounds':[670,260,50,50],'iconName':'fas:train'},
            {'elementId':'fallback-icon','elementType':'icon','bounds':[740,260,50,50],'iconName':'future:made-up-icon'},
            {'elementId':'crop-image','elementType':'image','bounds':[24,460,100,60],'src':pages[5]['image'],'crop':{'left':.25,'right':.25,'top':.25,'bottom':.25}},
            {'elementId':'ellipse-image','elementType':'image','bounds':[150,460,60,60],'src':pages[5]['image'],'shapeName':'ellipse','fit':{'mode':'contain'}},
            {'elementId':'rich-text','elementType':'text','bounds':[300,460,300,60],'content':{'direction':'rtl','language':'ar','text':'<p dir="rtl" lang="ar"><span style="color:$accent;font-size:24px">交通 &amp; 住宿 \\(x^2\\)</span></p>'}},
            {'elementId':'styled-table','elementType':'table','bounds':[600,360,300,100],'columnWidths':[.3,.3,.4],'border':{'width':1,'color':'#111'},'style':{'headerFill':'#ccc','bodyFill':['#eee'],'bodyBorderV':{'width':3,'color':'#bbb'},'borderRight':{'width':4,'color':'#f00'}},'rows':[[{'content':{'text':'A'},'rowSpan':2},{'content':{'text':'B'},'colSpan':2}],[{'content':{'text':'C'},'borders':{'top':{'width':5,'style':'dash','color':'#abc'}}},{'content':{'text':'D'}}]]},
            {'elementId':'triangle-shape','elementType':'shape','bounds':[620,460,100,80],'shapeName':'triangle','adjustments':[75000],'fill':{'type':'gradient','stops':[{'position':0,'color':'#fff'},{'position':1,'color':'$accent'}]}},
            {'elementId':'line-shape','elementType':'shape','bounds':[740,500,100,0],'shapeName':'line','arrow':[None,'arrow']}
        ]}}})
        outline={'id':'slide-outline','type':'tool','tool':'slides','title':'生成幻灯片大纲','status':'succeeded','output':{'kind':'slides','mode':'outline','title':'本地演示大纲','pages':pages}}
        edit={'id':'slide-edit','type':'tool','tool':'slides','title':'编辑幻灯片','status':'succeeded','output':{'kind':'slides','mode':'edit','title':'本地演示文稿','pages':pages,'currentId':'page-2'}}
        image_edit={'id':'slide-image-edit','type':'tool','tool':'slides','title':'图片幻灯片','status':'succeeded','output':{'kind':'slides','mode':'edit','title':'本地图片文稿','pages':pages,'currentId':'page-6'}}
        html_edit={'id':'slide-html-edit','type':'tool','tool':'slides','title':'HTML 幻灯片','status':'succeeded','output':{'kind':'slides','mode':'edit','title':'本地 HTML 文稿','pages':pages,'currentId':'page-8'}}
        structured_edit={'id':'slide-structured-edit','type':'tool','tool':'slides','title':'结构化幻灯片','status':'succeeded','output':{'kind':'slides','mode':'edit','title':'本地结构化文稿','pages':pages,'currentId':'page-10'}}
        failed_edit={'id':'slide-failed-edit','type':'tool','tool':'slides','title':'生成失败','status':'failed','output':{'kind':'slides','mode':'edit','title':'失败的文稿','pages':pages,'currentId':'page-3'}}
        empty={'id':'slide-empty','type':'tool','tool':'slides','title':'生成失败','status':'failed','output':{'kind':'slides','mode':'outline','title':'失败示例','pages':[]}}
        stopped={'id':'slide-stopped','type':'tool','tool':'slides','title':'未完成的幻灯片','status':'running','output':{'kind':'slides','mode':'outline','title':'停止示例','pages':[]}}
        events=[{'id':'slide-intro','type':'chat','text':'开始整理幻灯片。'},outline,edit,image_edit,html_edit,structured_edit,failed_edit,empty,stopped,{'id':'slide-answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.recordedPromptAt=1760000000000;task.answer='本地演示完成。';task.answerDeliveryKind='result';delete task.workTrace;delete task.answerContents;delete task.question;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data))})()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';toggle=turn+' [data-testid=progress-toggle]';wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        outline_card=turn+' [data-step-item-id=slide-outline]';edit_card=turn+' [data-step-item-id=slide-edit]';empty_card=turn+' [data-step-item-id=slide-empty]'
        wait('!!document.querySelector('+json.dumps(edit_card)+' )')
        timestamp=turn+' [data-user-message] time'
        assert evaluate('document.querySelector('+json.dumps(timestamp)+')?.dateTime===new Date(1760000000000).toISOString() && document.querySelector('+json.dumps(timestamp)+')?.dataset.timelineTooltip===new Intl.DateTimeFormat("zh-CN",{year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).format(1760000000000)'),'the user time uses the recorded event and exposes its full timestamp'
        assert evaluate('document.querySelector('+json.dumps(timestamp)+')?.getAttribute("aria-label")===document.querySelector('+json.dumps(timestamp)+')?.dataset.timelineTooltip'),'the full time is also available to assistive technology'
        wait('document.querySelector("[data-step-item-id=slide-image-edit] [data-image-state=loaded] img")?.naturalWidth===1')
        wait('!!document.querySelector("[data-step-item-id=slide-html-edit] [data-slide-html-state=ready] iframe[data-slide-html-frame]")')
        wait('!!document.querySelector("[data-step-item-id=slide-structured-edit] [data-has-structured=true] [data-slide-html-state=ready]")')
        assert evaluate('document.querySelector('+json.dumps(outline_card)+').textContent.includes("第 4 页") && document.querySelector('+json.dumps(empty_card)+').textContent.includes("生成失败") && document.querySelector("[data-step-item-id=slide-stopped]").textContent.includes("生成已停止")')
        assert evaluate('document.querySelector("[data-step-item-id=slide-failed-edit]").textContent.includes("生成失败") && !document.querySelector("[data-step-item-id=slide-failed-edit]").textContent.includes("正在生成幻灯片")'),'a failed tool does not claim that its stale page is still generating'
        collapse=outline_card+' [data-slides-toggle]';command('scrollintoview',collapse)
        assert evaluate('document.querySelector('+json.dumps(collapse)+').getAttribute("aria-label")==="显示更少"')
        command('click',collapse)
        wait('document.querySelector('+json.dumps(collapse)+').getAttribute("aria-expanded")==="false"')
        assert evaluate('!document.querySelector('+json.dumps(outline_card+' ol')+') && document.querySelector('+json.dumps(collapse)+').getAttribute("aria-label")==="显示更多"')
        command('click',collapse);wait('document.querySelector('+json.dumps(outline_card+' ol')+')?.children.length===10')
        launch=edit_card+' button';command('scrollintoview',launch);command('click',launch)
        preview='[data-testid=slides-preview]';wait('!!document.querySelector('+json.dumps(preview)+')')
        assert evaluate('document.querySelector('+json.dumps(preview)+').textContent.includes("本地模拟预览") && document.querySelector("[data-slide-id=page-2]").textContent.includes("本地页面内容 2")')
        command('click','[data-slide-nav=next]');wait('!!document.querySelector("[data-slide-id=page-3]")')
        assert evaluate('document.querySelector("[data-slide-id=page-3]").textContent.includes("正在生成幻灯片")'),'a recorded in-progress page displays its own state'
        command('click','[data-slide-nav=next]');wait('!!document.querySelector("[data-slide-id=page-4]")')
        assert evaluate('document.querySelector("[data-slide-id=page-4]").textContent.includes("此页暂时无法预览") && !document.querySelector("[data-slide-id=page-4]").textContent.includes("本地页面内容 4")'),'an unavailable page cannot masquerade as a completed preview'
        command('click','[data-slide-nav=next]');wait('!!document.querySelector("[data-slide-id=page-5]")')
        assert evaluate('document.querySelector("[data-slide-id=page-5]").textContent.includes("本地页面内容 5") && document.querySelector("[data-slide-id=page-5]").textContent.includes("正在生成幻灯片")'),'an in-progress page retains content actually recorded so far'
        command('click','[data-slide-nav=next]');wait('document.querySelector("[data-slide-id=page-6][data-image-state=loaded] img")?.naturalWidth===1')
        assert evaluate('!document.querySelector("[data-slide-id=page-6]").textContent.includes("正在加载幻灯片预览")'),'the loading overlay clears after the recorded image loads'
        command('click','[data-slide-nav=next]');wait('document.querySelector("[data-slide-id=page-7]")?.dataset.imageState==="error"')
        assert evaluate('document.querySelector("[data-slide-id=page-7]").textContent.includes("本地页面内容 7") && !document.querySelector("[data-slide-id=page-7] img")'),'a broken image falls back to the recorded text'
        command('click','[data-slide-nav=next]');html='[data-slide-id=page-8]';frame=html+' iframe[data-slide-html-frame]'
        wait('!!document.querySelector('+json.dumps(html+' [data-slide-html-state=ready]')+') && !!document.querySelector('+json.dumps(frame)+')')
        assert evaluate('document.querySelector('+json.dumps(frame)+').getAttribute("sandbox")==="" && document.querySelector('+json.dumps(frame)+').srcdoc.includes("default-src \'none\'") && document.querySelector('+json.dumps(frame)+').srcdoc.includes("本地 HTML 幻灯片一")'),'the recorded HTML is rendered in an isolated, network-restricted frame'
        assert evaluate('(()=>{const r=document.querySelector('+json.dumps(frame)+').getBoundingClientRect();return r.width>0&&r.height>0&&Math.abs(r.width/r.height-16/9)<.01})()'),'the iframe scales to a visible 16:9 surface'
        assert evaluate('!document.querySelector('+json.dumps(frame)+').srcdoc.toLowerCase().includes("refresh") && !document.querySelector('+json.dumps(frame)+').srcdoc.toLowerCase().includes("preconnect")'),'automatic navigation and preconnect are removed from the stored HTML'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.contentStream.items.find(item=>item.id==='slide-edit').output.pages.find(page=>page.id==='page-8').html='<h1>本地 HTML 幻灯片二</h1>';const value=JSON.stringify(data);localStorage.setItem('team-harness.demo.v1',value);window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',newValue:value}));return true})()")
        wait('document.querySelector('+json.dumps(frame)+')?.srcdoc.includes("本地 HTML 幻灯片二") && document.querySelectorAll('+json.dumps(frame)+').length===1')
        command('click','[data-slide-nav=next]');wait('!!document.querySelector("[data-slide-id=page-9]")')
        assert evaluate('[...document.querySelectorAll("[data-slide-id=page-9] iframe[data-slide-html-frame]")].every(frame=>!frame.srcdoc.includes("本地 HTML 幻灯片二"))'),'a different slide does not reuse the prior page frame'
        wait('document.querySelector("[data-slide-id=page-9] iframe[data-slide-html-frame]")?.srcdoc.includes("独立的第九页")')
        command('click','[data-slide-nav=next]');structured='[data-slide-id=page-10][data-has-structured=true]';structured_frame=structured+' iframe[data-slide-html-frame]'
        wait('!!document.querySelector('+json.dumps(structured+' [data-slide-html-state=ready]')+')')
        assert evaluate('(()=>{const f=document.querySelector('+json.dumps(structured_frame)+');return f?.getAttribute("sandbox")==="" && f.srcdoc.includes("出差报销流程") && f.srcdoc.includes("data-slide-element=\\"table\\"") && f.srcdoc.includes("<svg") && f.srcdoc.includes("交通") && f.srcdoc.includes("图表数据不完整") && f.srcdoc.includes("title="+String.fromCharCode(34)+"plane"+String.fromCharCode(34)) && f.srcdoc.includes("title="+String.fromCharCode(34)+"fas:train"+String.fromCharCode(34)) && f.srcdoc.includes(">MUI</span>") && f.srcdoc.includes("left:-50px;top:-30px;width:200px;height:120px") && f.srcdoc.includes("<clipPath") && f.srcdoc.includes("color:#2455aa;font-size:24px") && f.srcdoc.includes("<math") && f.srcdoc.includes("border-top:5px dashed #abc") && f.srcdoc.includes("border-inline-end:4px solid #f00") && f.srcdoc.includes("M0 80 L75 0 L100 80 Z") && f.srcdoc.includes("marker-end=") && !f.srcdoc.includes("https://invalid.example")})()'),'structured text, table, chart, icons, cropped images and shapes use the sandbox, while missing data and unknown icons have fallbacks'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.contentStream.items.find(item=>item.id==='slide-edit').output.pages.find(page=>page.id==='page-10').structured.page.elements.find(item=>item.elementId==='heading').content.text='<strong>更新后的报销流程</strong>';const value=JSON.stringify(data);localStorage.setItem('team-harness.demo.v1',value);window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',newValue:value}));return true})()")
        wait('document.querySelector('+json.dumps(structured_frame)+')?.srcdoc.includes("更新后的报销流程") && document.querySelectorAll('+json.dumps(structured_frame)+').length===1')
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='running';task.started=Date.now();task.executionStartedAt=Date.now();task.step=0;task.contentStream.items.find(item=>item.id==='slide-edit').status='running';const value=JSON.stringify(data);localStorage.setItem('team-harness.demo.v1',value);window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',newValue:value}));return true})()")
        wait('document.querySelector("[data-slide-edit-layer]")?.hidden===true')
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.contentStream.items.find(item=>item.id==='slide-edit').status='succeeded';const value=JSON.stringify(data);localStorage.setItem('team-harness.demo.v1',value);window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',newValue:value}));return true})()")
        wait('document.querySelector("[data-slide-edit-layer]")?.hidden===false')
        saved_page='('+STORE+').tasks.find(task=>task.id==='+json.dumps(task_id)+').contentStream.items.find(item=>item.id==="slide-edit").output.pages.find(page=>page.id==="page-10")'
        shape='[data-slide-edit-element=shape]';shape_data=saved_page+'.structured.page.elements.find(item=>item.elementId==="shape")';guide='[data-slide-snap-guides] [data-slide-guide=vertical]'
        def drag_to_alignment(selector):
            command('scrollintoview',selector)
            point=evaluate('(()=>{const node=document.querySelector('+json.dumps(selector)+'),r=node.getBoundingClientRect(),x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2),hit=document.elementFromPoint(x,y),shape=document.querySelector('+json.dumps(shape)+').getBoundingClientRect();return {x,y,dx:Math.round(36*shape.width/100),reachable:hit===node||node.contains(hit)}})()')
            assert point['reachable'] and point['dx']>0,'the drag begins on the visible element or resize handle'
            command('mouse','move',str(point['x']),str(point['y']));command('mouse','down');command('mouse','move',str(point['x']+point['dx']),str(point['y']),'--duration','150','--steps','6')
            wait('Array.from(document.querySelectorAll('+json.dumps(guide)+')).some(line=>Number(line.getAttribute("x1"))===160)')
            assert evaluate('!!document.querySelector("[data-slide-snap-guides] [data-slide-guide-target]")'),'an element target is outlined while its alignment guide is visible'
        drag_to_alignment(shape);command('focus','[data-slide-edit-layer]');command('press','Escape');command('mouse','up')
        wait('!document.querySelector("[data-slide-snap-guides]")');assert evaluate(shape_data+'.bounds[0]===24'),'cancelling a drag does not save the draft'
        drag_to_alignment(shape);command('mouse','up');wait(shape_data+'.bounds[0]===60 && !document.querySelector("[data-slide-snap-guides]")')
        undo='[data-slide-edit-undo]';command('scrollintoview',undo);command('click',undo);wait(shape_data+'.bounds[0]===24')
        command('focus',shape);handle='[data-slide-edit-resize=e]';drag_to_alignment(handle);command('mouse','up');wait(shape_data+'.bounds[2]===136 && !document.querySelector("[data-slide-snap-guides]")')
        command('scrollintoview',undo);command('click',undo);wait(shape_data+'.bounds[2]===100')
        heading='[data-slide-edit-element=heading]';wait('!!document.querySelector('+json.dumps(heading)+')')
        command('scrollintoview',heading);command('focus',heading);command('press','ArrowRight');wait(saved_page+'.structured.page.elements.find(item=>item.elementId==="heading").bounds[0]===25')
        wait('document.activeElement?.dataset.slideEditElement==="heading"');command('press','ArrowRight');wait(saved_page+'.structured.page.elements.find(item=>item.elementId==="heading").bounds[0]===26')
        command('press','Control+z');wait(saved_page+'.structured.page.elements.find(item=>item.elementId==="heading").bounds[0]===25')
        undo='[data-slide-edit-undo]';command('scrollintoview',undo);command('click',undo);wait(saved_page+'.structured.page.elements.find(item=>item.elementId==="heading").bounds[0]===24')
        command('focus',heading);edit='[data-slide-edit-text]';command('scrollintoview',edit);command('click',edit);wait('!!document.querySelector(".th-slide-edit-dialog[open] textarea")')
        command('fill','.th-slide-edit-dialog textarea','本地编辑后的标题');command('click','.th-slide-edit-dialog button[type=submit]')
        wait(saved_page+'.structured.page.elements.find(item=>item.elementId==="heading").content.text==="本地编辑后的标题"')
        wait('document.querySelector('+json.dumps(structured_frame)+')?.srcdoc.includes("本地编辑后的标题")')
        table='[data-slide-edit-element=table]';command('scrollintoview',table);command('focus',table);command('scrollintoview',edit);command('click',edit);wait('!!document.querySelector(".th-slide-edit-dialog[open] select")')
        command('select','.th-slide-edit-dialog select','3');command('fill','.th-slide-edit-dialog textarea','150');command('click','.th-slide-edit-dialog button[type=submit]')
        wait(saved_page+'.structured.page.elements.find(item=>item.elementId==="table").rows[1][1].content.text==="150"')
        delete='[data-slide-edit-delete]';command('scrollintoview',delete);command('click',delete);wait('!'+saved_page+'.structured.page.elements.some(item=>item.elementId==="table")')
        command('scrollintoview',undo);command('click',undo);wait(saved_page+'.structured.page.elements.some(item=>item.elementId==="table" && item.rows[1][1].content.text==="150")')
        command('focus',table);table_fill='[data-slide-table-control=fill]';command('scrollintoview',table_fill);command('click',table_fill);wait('!!document.querySelector("[data-slide-color-picker]")');command('click','[data-slide-color="#ff0000"]')
        table_data=saved_page+'.structured.page.elements.find(item=>item.elementId==="table")';wait(table_data+'.style.fill.color==="#ff0000"');wait('document.activeElement?.dataset.slideTableControl==="fill"')
        command('scrollintoview',undo);command('click',undo);wait(table_data+'.style===undefined')
        table_scope='[data-slide-table-control=border-scope]';command('scrollintoview',table_scope);command('select',table_scope,'outside');wait('!!'+table_data+'.style.border && !'+table_data+'.style.bodyBorder')
        command('scrollintoview',undo);command('click',undo);wait(table_data+'.style===undefined')
        table_bold='[data-slide-table-control=bold]';command('scrollintoview',table_bold);command('click',table_bold);wait(table_data+'.rows.every(row=>row.every(cell=>cell.content.bold===true))')
        command('scrollintoview',undo);command('click',undo);wait(table_data+'.rows.every(row=>row.every(cell=>cell.content.bold===undefined))')
        column='[data-slide-table-divider=column][data-slide-table-index="0"]';row='[data-slide-table-divider=row][data-slide-table-index="0"]'
        command('focus',column);command('press','Shift+ArrowRight');wait(table_data+'.columnWidths?.[0]===.525 && '+table_data+'.columnWidths?.[1]===.475')
        wait('document.activeElement?.dataset.slideTableDivider==="column"');command('press','Control+z');wait(table_data+'.columnWidths===undefined')
        command('focus',row);command('press','Shift+ArrowDown');wait(table_data+'.rowHeights?.[0]===70 && '+table_data+'.rowHeights?.[1]===50');command('press','Control+z');wait(table_data+'.rowHeights===undefined')
        cell='[data-slide-table-cell="1:1"]';command('scrollintoview',cell);command('click',cell);wait('document.querySelector('+json.dumps(cell)+')?.dataset.selected==="true"')
        cell_fill='[data-slide-cell-control=fill]';command('scrollintoview',cell_fill);command('click',cell_fill);wait('!!document.querySelector("[data-slide-color-picker]")');command('click','[data-slide-color="#ff0000"]')
        wait(table_data+'.rows[1][1].fill.color==="#ff0000"');assert evaluate(table_data+'.rows[0][0].fill===undefined'),'cell formatting leaves other cells unchanged'
        command('scrollintoview',undo);command('click',undo);wait(table_data+'.rows[1][1].fill===undefined')
        command('scrollintoview',edit);command('click',edit);wait('document.querySelector(".th-slide-edit-dialog[open] select")?.value==="3"')
        command('fill','.th-slide-edit-dialog textarea','155');command('click','.th-slide-edit-dialog button[type=submit]');wait(table_data+'.rows[1][1].content.text==="155"')
        command('scrollintoview',undo);command('click',undo);wait(table_data+'.rows[1][1].content.text==="150"')
        count=evaluate(saved_page+'.structured.page.elements.length')
        rightclick(heading)
        wait('!!document.querySelector("[data-slide-context-menu]")')
        assert evaluate('(()=>{const r=document.querySelector("[data-slide-context-menu]").getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})()'),'the context menu stays inside the viewport'
        command('click','[data-slide-context-action=copy]');wait('!document.querySelector("[data-slide-context-menu]")')
        command('press','Control+v');wait(saved_page+'.structured.page.elements.length==='+str(count+1))
        assert evaluate(saved_page+'.structured.page.elements.at(-1).content.text==="本地编辑后的标题"'),'the local copied object retains its recorded content'
        command('press','Control+z');wait(saved_page+'.structured.page.elements.length==='+str(count))
        rightclick(heading);wait('!!document.querySelector("[data-slide-context-action=duplicate]")')
        command('click','[data-slide-context-action=duplicate]');wait(saved_page+'.structured.page.elements.length==='+str(count+1))
        command('press','Control+z');wait(saved_page+'.structured.page.elements.length==='+str(count))
        rightclick(heading);wait('!!document.querySelector("[data-slide-context-action=delete]")')
        command('click','[data-slide-context-action=delete]');wait('!'+saved_page+'.structured.page.elements.some(item=>item.elementId==="heading")')
        command('press','Control+z');wait(saved_page+'.structured.page.elements.some(item=>item.elementId==="heading")')
        command('focus',heading);bold='[data-slide-text-control=bold]';command('scrollintoview',bold);command('click',bold)
        wait(saved_page+'.structured.page.elements.find(item=>item.elementId==="heading").content.bold===true')
        wait('document.activeElement?.dataset.slideTextControl==="bold"')
        wait('document.querySelector('+json.dumps(structured_frame)+')?.srcdoc.includes("font-weight:700")')
        command('scrollintoview',undo);command('click',undo);wait(saved_page+'.structured.page.elements.find(item=>item.elementId==="heading").content.bold===undefined')
        align='[data-slide-text-control=align]';command('scrollintoview',align);command('select',align,'center');wait(saved_page+'.structured.page.elements.find(item=>item.elementId==="heading").content.align[0]==="center"')
        command('scrollintoview',undo);command('click',undo);wait(saved_page+'.structured.page.elements.find(item=>item.elementId==="heading").content.align===undefined')
        color='[data-slide-text-control=color]';command('scrollintoview',color);command('click',color);wait('!!document.querySelector("[data-slide-color-picker]")')
        assert evaluate('(()=>{const r=document.querySelector("[data-slide-color-picker]").getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})()'),'the color picker stays inside the viewport'
        command('click','[data-slide-color="#ff0000"]');wait(saved_page+'.structured.page.elements.find(item=>item.elementId==="heading").content.color==="#ff0000"')
        wait('document.querySelector('+json.dumps(structured_frame)+')?.srcdoc.includes("color:#ff0000")')
        command('scrollintoview',undo);command('click',undo);wait(saved_page+'.structured.page.elements.find(item=>item.elementId==="heading").content.color==="$text"')
        shape='[data-slide-edit-element=shape]';command('focus',shape);fill='[data-slide-paint-control=fill]';command('scrollintoview',fill);command('click',fill)
        wait('!!document.querySelector("[data-slide-color-picker]")');command('click','[data-slide-color="#ff0000"]')
        wait(saved_page+'.structured.page.elements.find(item=>item.elementId==="shape").fill.color==="#ff0000"');wait('document.activeElement?.dataset.slidePaintControl==="fill"')
        command('scrollintoview',undo);command('click',undo);wait(saved_page+'.structured.page.elements.find(item=>item.elementId==="shape").fill.color==="$accent"')
        border='[data-slide-paint-control=border-style]';command('scrollintoview',border);command('select',border,'dash');wait(saved_page+'.structured.page.elements.find(item=>item.elementId==="shape").border.style==="dash"')
        command('scrollintoview',undo);command('click',undo);wait(saved_page+'.structured.page.elements.find(item=>item.elementId==="shape").border===undefined')
        command('focus','[data-slide-edit-element=plane-icon]');size='[data-slide-paint-control=icon-size]';command('scrollintoview',size);command('fill',size,'60');command('press','Tab')
        wait(saved_page+'.structured.page.elements.find(item=>item.elementId==="plane-icon").bounds[2]===60')
        command('scrollintoview',undo);command('click',undo);wait(saved_page+'.structured.page.elements.find(item=>item.elementId==="plane-icon").bounds[2]===50')
        command('focus','[data-slide-edit-element=chart]');chart_edit='[data-slide-chart-control=edit]';command('scrollintoview',chart_edit);command('click',chart_edit)
        wait('!!document.querySelector("[data-slide-chart-dialog][open]") && document.querySelector("[data-slide-chart-dialog] iframe")?.srcdoc.includes("<svg")')
        assert evaluate('document.querySelector("[data-slide-chart-dialog] iframe").getAttribute("sandbox")===""'),'the chart preview remains isolated'
        chart_cell='[data-slide-chart-row="0"][data-slide-chart-key="金额"]';command('fill',chart_cell,'75');command('press','Tab')
        command('fill','[data-slide-chart-series="0"]','费用');command('press','Tab');command('click','[data-slide-chart-add-row]');command('click','[data-slide-chart-add-column]');command('click','[data-slide-chart-save]')
        chart=saved_page+'.structured.page.elements.find(item=>item.elementId==="chart")'
        wait(chart+'.data.length===3 && '+chart+'.y.length===2 && '+chart+'.data[0]["金额"]===75 && '+chart+'.names[0]==="费用"')
        wait('!document.querySelector("[data-slide-chart-dialog]")');command('scrollintoview',undo);command('click',undo);wait(chart+'.data.length===2 && '+chart+'.data[0]["金额"]===40')
        chart_elements='[data-slide-chart-control=elements]';command('scrollintoview',chart_elements);command('click',chart_elements);wait('!!document.querySelector("[data-slide-context-action=legend]")')
        command('click','[data-slide-context-action=legend]');wait(chart+'.legend.show===true');command('scrollintoview',undo);command('click',undo);wait(chart+'.legend===undefined')
        command('focus','[data-slide-edit-element=crop-image]');crop='[data-slide-image-control=crop]';command('scrollintoview',crop);command('click',crop)
        wait('!!document.querySelector("[data-slide-crop-overlay]") && !document.querySelector("[data-slide-crop-apply]").disabled')
        handle='[data-slide-crop-mode=frame][data-slide-crop-handle=e]';command('scrollintoview',handle)
        assert evaluate('(()=>{const e=document.querySelector('+json.dumps(handle)+'),r=e.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e})()'),'the crop handle is not covered by the floating controls'
        command('focus',handle);command('press','Shift+ArrowLeft')
        picture=saved_page+'.structured.page.elements.find(item=>item.elementId==="crop-image")';assert evaluate(picture+'.bounds[2]')==100,'crop remains a draft until it is applied'
        command('click','[data-slide-crop-apply]');wait(picture+'.bounds[2]===90 && Math.abs('+picture+'.crop.right-.3)<.00001')
        command('scrollintoview',undo);command('click',undo);wait(picture+'.bounds[2]===100 && '+picture+'.crop.right===.25')
        original=evaluate(picture+'.src')
        with tempfile.NamedTemporaryFile(prefix='team-harness-slide-image-',suffix='.png') as fixture:
            fixture.write(synthetic_png());fixture.flush();command('upload','[data-slide-image-input]',fixture.name);wait(picture+'.src!=='+json.dumps(original))
        command('scrollintoview',undo);command('click',undo);wait(picture+'.src==='+json.dumps(original))
        command('click','[data-slide-nav=previous]');wait('!!document.querySelector("[data-slide-id=page-9]")')
        command('click','[data-slide-nav=previous]');wait('!!document.querySelector("[data-slide-id=page-8] [data-slide-html-state=ready]")')
        command('click','[data-slide-nav=previous]')
        command('click','[data-slide-nav=previous]');command('click','[data-slide-nav=previous]')
        command('click','[data-slide-nav=previous]');command('click','[data-slide-nav=previous]');command('click','[data-slide-nav=previous]');wait('!!document.querySelector("[data-slide-id=page-2]")')
        present='[data-testid=slides-preview] [data-slides-present]';command('scrollintoview',present);command('click',present)
        presentation='[data-slide-presentation]';wait('document.querySelector('+json.dumps(presentation)+')?.open && !!document.querySelector('+json.dumps(presentation+' [data-slide-id=page-1]')+')')
        command('press','ArrowRight');wait('!!document.querySelector('+json.dumps(presentation+' [data-slide-id=page-2]')+')')
        command('press','Enter');wait('!!document.querySelector('+json.dumps(presentation+' [data-slide-id=page-3]')+')')
        assert evaluate('(()=>{const e=new MouseEvent("contextmenu",{bubbles:true,cancelable:true});document.querySelector('+json.dumps(presentation+' .th-slide-presentation-stage')+').dispatchEvent(e);return e.defaultPrevented})()'),'right-click moves back without showing a browser context menu'
        wait('!!document.querySelector('+json.dumps(presentation+' [data-slide-id=page-2]')+')')
        command('click',presentation+' .th-slide-presentation-stage');wait('!!document.querySelector('+json.dumps(presentation+' [data-slide-id=page-3]')+')')
        assert evaluate('(()=>{const e=new WheelEvent("wheel",{deltaY:-100,bubbles:true,cancelable:true});document.querySelector('+json.dumps(presentation+' .th-slide-presentation-stage')+').dispatchEvent(e);return e.defaultPrevented})()'),'wheel navigation prevents background scrolling'
        wait('!!document.querySelector('+json.dumps(presentation+' [data-slide-id=page-2]')+')')
        evaluate('(()=>{window.__slidePeer=new BroadcastChannel("team-harness-slides-presenter");window.__slidePeerMessages=[];window.__slidePeer.onmessage=event=>window.__slidePeerMessages.push(event.data);window.__slideScope=document.querySelector('+json.dumps(presentation)+').dataset.presentationScope;window.__slidePeer.postMessage({type:"slide",scope:"unrelated",slideId:"page-9"});return true})()')
        assert evaluate('(async()=>{await new Promise(resolve=>setTimeout(resolve,120));return !!document.querySelector('+json.dumps(presentation+' [data-slide-id=page-2]')+')})()'),'another presentation scope cannot change this page'
        evaluate('window.__slidePeer.postMessage({type:"slide",scope:window.__slideScope,slideId:"page-4"});true')
        wait('!!document.querySelector('+json.dumps(presentation+' [data-slide-id=page-4]')+')')
        command('press','ArrowLeft');wait('!!document.querySelector('+json.dumps(presentation+' [data-slide-id=page-3]')+')')
        wait('window.__slidePeerMessages.some(value=>value.type==="slide" && value.scope===window.__slideScope && value.slideId==="page-3")')
        evaluate('window.__slidePeer.postMessage({type:"end",scope:window.__slideScope});true')
        wait('!document.querySelector('+json.dumps(presentation)+') && !document.fullscreenElement');wait('document.activeElement===document.querySelector('+json.dumps(present)+')')
        command('click',present);wait('document.querySelector('+json.dumps(presentation)+')?.open')
        command('press','Escape');wait('!document.querySelector('+json.dumps(presentation)+') && !document.fullscreenElement');wait('document.activeElement===document.querySelector('+json.dumps(present)+')')
        command('click',present);wait('document.querySelector('+json.dumps(presentation)+')?.open')
        command('click',presentation+' [data-presentation-close]');wait('!document.querySelector('+json.dumps(presentation)+') && !document.fullscreenElement');wait('document.activeElement===document.querySelector('+json.dumps(present)+')')
        evaluate('window.__slidePeer.close();true')
        command('click','aside[data-open=true] header [aria-label=关闭]' if client=='desktop' else '.mobile-preview .preview-head [aria-label=关闭]')
        wait('!document.querySelector('+json.dumps(preview)+')');wait('document.activeElement===document.querySelector('+json.dumps(launch)+')')
        command('scrollintoview',edit_card)
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+"),output=task.contentStream.items.find(item=>item.id==='slide-edit').output,page=output.pages.find(item=>item.id==='page-10');output.currentId=page.id;page.previewState='generating';const value=JSON.stringify(data);localStorage.setItem('team-harness.demo.v1',value);window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',newValue:value}));return true})()")
        stream=edit_card+' [data-slide-stream-count]'
        wait('(()=>{const e=document.querySelector('+json.dumps(stream)+');return !!e?.dataset.slideStreamActive&&Number(e.dataset.slideStreamCount)<14})()')
        assert evaluate('!!document.querySelector('+json.dumps(stream+' .th-slide-stream-overlay rect')+')'),'a streaming recorded page marks the active element without changing stored data'
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+"),page=task.contentStream.items.find(item=>item.id==='slide-edit').output.pages.find(item=>item.id==='page-10');page.structured.page.elements.push({elementId:'stream-late',elementType:'shape',bounds:[800,100,40,40],shapeName:'rectangle'});const value=JSON.stringify(data);localStorage.setItem('team-harness.demo.v1',value);window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',newValue:value}));return true})()")
        command('set','media','light','reduced-motion')
        wait('document.querySelector('+json.dumps(stream)+')?.dataset.slideStreamReduced==="true" && Number(document.querySelector('+json.dumps(stream)+')?.dataset.slideStreamCount)===15')
        assert evaluate('!document.querySelector('+json.dumps(stream+' .th-slide-stream-overlay')+')'),'reduced motion reveals all recorded elements without an animated frame'
        command('set','media','light')
        wait('document.querySelector('+json.dumps(stream)+')?.dataset.slideStreamReduced==="false"')
        evaluate('(()=>{const node=document.querySelector('+json.dumps(stream)+');window.__slideStreamTrace=[];window.__slideStreamObserver=new MutationObserver(()=>{if(node.dataset.slideStreamActive)window.__slideStreamTrace.push(node.dataset.slideStreamActive)});window.__slideStreamObserver.observe(node,{attributes:true,attributeFilter:["data-slide-stream-active"]});return true})()')
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+"),page=task.contentStream.items.find(item=>item.id==='slide-edit').output.pages.find(item=>item.id==='page-10');page.structured.page.elements.push({elementId:'stream-final',elementType:'shape',bounds:[850,100,40,40],shapeName:'rectangle'});const value=JSON.stringify(data);localStorage.setItem('team-harness.demo.v1',value);window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',newValue:value}));return true})()")
        wait('window.__slideStreamTrace.includes("stream-final")');wait('Number(document.querySelector('+json.dumps(stream)+')?.dataset.slideStreamCount)===16');evaluate('window.__slideStreamObserver.disconnect();true')
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+"),page=task.contentStream.items.find(item=>item.id==='slide-edit').output.pages.find(item=>item.id==='page-10');delete page.previewState;const value=JSON.stringify(data);localStorage.setItem('team-harness.demo.v1',value);window.dispatchEvent(new StorageEvent('storage',{key:'team-harness.demo.v1',newValue:value}));return true})()")
        wait('(()=>{const e=document.querySelector('+json.dumps(stream)+');return e&&!e.dataset.slideStreamActive&&Number(e.dataset.slideStreamCount)===16})()')
        wait('document.querySelector('+json.dumps(stream+' iframe[data-slide-html-frame]')+')?.srcdoc.includes("stream-final")')
        command('reload');wait('!!document.querySelector('+json.dumps(toggle)+')')
        if evaluate('document.querySelector('+json.dumps(toggle)+').getAttribute("aria-expanded")==="false"'):
            command('scrollintoview',toggle);command('click',toggle)
        wait('!!document.querySelector('+json.dumps(edit_card)+')');no_overflow()
        check(client+' '+str(width)+' local slide outline, structured editing, context menu, text, table, shape, chart and image tools, isolated preview, presentation navigation, focus and refresh')
