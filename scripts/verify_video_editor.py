"""Local video workspace: library, generate, trim/split, aspect, text, export and reload."""
import json
from verify_helpers import STORE, reset_desktop, role_clicker


def verify_video_editor(command,evaluate,wait,desktop,mobile,no_overflow,check):
    click=role_clicker(command)
    for client in ('desktop','mobile'):
        command('set','viewport',*(['1440','900'] if client=='desktop' else ['390','844']))
        reset_desktop(desktop,click,wait)
        if client=='mobile':mobile()
        command('fill','[data-primary-editor=true]','本地视频工作区组件测试');command('click','[data-testid=composer-send]')
        wait(f"{STORE}.tasks[0].status==='succeeded'");task_id=evaluate(f'{STORE}.tasks[0].id')
        events=[{'id':'video-entry','type':'video-offer','generationId':'video-workspace-demo','description':'把四段素材剪成一支产品短片','offers':[{'choice':'standard','label':'标准方案'}]},{'id':'video-answer','type':'answer'}]
        evaluate("(()=>{const data="+STORE+",task=data.tasks.find(item=>item.id==="+json.dumps(task_id)+");task.status='succeeded';task.answer.text='本地演示完成。';task.answer.deliveryKind='result';delete task.answer.contents;task.contentStream={schema:1,items:"+json.dumps(events,ensure_ascii=False)+"};localStorage.setItem('team-harness.demo.v1',JSON.stringify(data));try{sessionStorage.removeItem('team-harness.video-editor.v1:video-workspace-demo')}catch(e){} })()")
        command('reload');turn='[data-turn-id="'+task_id+'"]';entry=turn+' [data-video-id=video-entry]'
        wait('!!document.querySelector('+json.dumps(entry+' [data-video-workspace]')+')')
        command('scrollintoview',entry+' [data-video-workspace]');command('click',entry+' [data-video-workspace]')
        editor='[data-testid=video-editor]'
        selected_clip=editor+' [data-testid=video-editor-timeline] [data-clip-selected=true] [data-clip-select], '+editor+' [data-testid=video-editor-timeline] [data-clip-selected=true][data-clip-select]'
        wait('!!document.querySelector('+json.dumps(editor)+')')
        clips=editor+' [data-testid=video-editor-timeline] [data-clip-select]'
        assert evaluate('document.querySelectorAll('+json.dumps(clips)+').length===2'),'initial timeline'
        assert evaluate('document.querySelector('+json.dumps(editor)+').dataset.aspect==="16:9"'),'default aspect'
        # library adds a clip and selects it
        command('click',editor+' [data-testid=video-editor-library]');wait('!!document.querySelector('+json.dumps(editor+' [data-testid=video-editor-assets]')+')')
        command('click',editor+' [data-testid=video-editor-assets] [data-library-id=library-forest]')
        wait('document.querySelectorAll('+json.dumps(clips)+').length===3')
        assert evaluate('document.querySelector('+json.dumps(selected_clip)+')?.dataset.clipSelect.endsWith("library-forest")'),'library clip becomes the selection'
        # trim keeps at least one second and split inserts a second clip
        command('click',editor+' [data-trim-end-dec]');command('click',editor+' [data-trim-end-dec]')
        wait('document.querySelector('+json.dumps(editor+' [data-testid=video-editor-timeline] [data-clip-selected=true] small')+').textContent.startsWith("7.0")')
        command('click',editor+' [data-clip-split]');wait('document.querySelectorAll('+json.dumps(clips)+').length===4')
        before=evaluate('Array.from(document.querySelectorAll('+json.dumps(clips)+')).map(node=>node.dataset.clipSelect)')
        assert len(before)==4 and before[3].startswith(before[2]+':b'),'split keeps the tail directly after its source'
        command('click',editor+' [data-clip-left]')
        wait('document.querySelector('+json.dumps(selected_clip)+')?.dataset.clipSelect==='+json.dumps(before[2]))
        after=evaluate('Array.from(document.querySelectorAll('+json.dumps(clips)+')).map(node=>node.dataset.clipSelect)')
        assert after.index(before[2])==before.index(before[2])-1,'selected clip moves one slot left'
        # aspect, text presets and adjustments
        if client=='desktop':
            command('click',editor+' [data-testid=video-editor-size]');command('click',editor+' [data-video-aspect="9:16"]')
        else:
            command('select',editor+' [data-testid=video-editor-size]','9:16')
        wait('document.querySelector('+json.dumps(editor)+').dataset.aspect==="9:16"')
        command('click',editor+' [data-text-preset=headline]');wait('!!document.querySelector('+json.dumps(editor+' [data-video-text=headline]')+')')
        command('click',editor+' [data-adjust-inc=brightness]');command('click',editor+' [data-adjust-inc=brightness]')
        wait('document.querySelector('+json.dumps(editor+' [data-testid=video-editor-stage]')+').style.filter.includes("1.2")')
        # generate panel adds a generated clip after the mock settles
        command('click',editor+' [data-testid=video-editor-generate]');wait('!!document.querySelector('+json.dumps(editor+' [data-testid=video-editor-prompt]')+')')
        command('click',editor+' [data-prompt-sample]')
        wait('document.querySelector('+json.dumps(editor+' [data-testid=video-editor-generate-run]')+').disabled===false')
        command('click',editor+' [data-testid=video-editor-generate-run]')
        wait('document.querySelectorAll('+json.dumps(clips)+').length===5')
        assert evaluate('document.querySelector('+json.dumps(editor+' [data-testid=video-editor-generator-state]')+').textContent.includes("1")'),'generated counter'
        # export runs, can be cancelled, then completes
        command('click',editor+' [data-testid=video-editor-export]')
        wait('document.querySelector('+json.dumps(editor)+').dataset.export==="running"')
        wait('!!document.querySelector('+json.dumps(editor+' [data-testid=video-editor-export-dialog]')+')')
        command('click',editor+' [data-export-cancel]');wait('document.querySelector('+json.dumps(editor)+').dataset.export==="cancelled"')
        command('click',editor+' [data-export-dismiss]');wait('document.querySelector('+json.dumps(editor)+').dataset.export==="idle"')
        command('click',editor+' [data-testid=video-editor-export]');wait('document.querySelector('+json.dumps(editor)+').dataset.export==="done"')
        command('click',editor+' [data-export-dismiss]');wait('document.querySelector('+json.dumps(editor)+').dataset.export==="idle"')
        # project state survives reload, and closing returns to the conversation
        command('reload');wait('!!document.querySelector('+json.dumps(entry+' [data-video-workspace]')+')')
        command('click',entry+' [data-video-workspace]');wait('!!document.querySelector('+json.dumps(editor)+')')
        assert evaluate('document.querySelectorAll('+json.dumps(clips)+').length===5 && document.querySelector('+json.dumps(editor)+').dataset.aspect==="9:16"'),'reload restores the local project'
        assert evaluate('document.querySelector('+json.dumps(editor)+').dataset.export==="idle" && !document.querySelector('+json.dumps(editor+' [data-testid=video-editor-export-dialog]')+')'),'a finished export does not reopen its dialog after reload'
        command('click',editor+' [data-testid=video-editor-close]');wait('!document.querySelector('+json.dumps(editor)+')')
        no_overflow();check(client+' local video workspace: library, trim/split, aspect, text, adjustments, generate, export and reload')
