"""Render a model-generated recorded checkpoint in an isolated browser session."""
import base64
import gzip
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import quote

from verify_helpers import STORE

ROOT=Path(__file__).resolve().parents[1]

def verify_expense_checkpoint(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clean_network,clients=('desktop','mobile')):
    raw=subprocess.run(['node',str(ROOT/'scripts/fixtures/render-expense-checkpoint.mjs'),'travel','running','receipt-example'],cwd=ROOT,check=True,capture_output=True).stdout
    fixture=json.loads(raw)
    assert fixture['provenance']=='simulated-transient'
    payload=base64.b64encode(gzip.compress(json.dumps(fixture['snapshot'],ensure_ascii=False).encode())).decode('ascii')
    task_id=fixture['taskId']
    with TemporaryDirectory(prefix='team-harness-expense-checkpoint-') as directory:
        clock=Path(directory)/'clock.js'
        clock.write_text('Date.now = () => '+str(fixture['clock'])+';')
        # Installed only in this suite's disposable browser, before app startup.
        command('--init-script',str(clock),'open')
        desktop()
        evaluate("(async()=>{const bytes=Uint8Array.from(atob("+json.dumps(payload)+"),c=>c.charCodeAt(0));const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));localStorage.setItem('team-harness.demo.v1',await new Response(stream).text());return true})()")
        command('reload')
        wait("window.__TEAM_APP__?.ready === true")
        for client in clients:
            command('set','viewport','1416' if client=='desktop' else '390','827' if client=='desktop' else '844')
            if client=='desktop':desktop('task?id='+quote(task_id))
            else:mobile('task','?id='+quote(task_id))
            event=task_id+':1:receipt-example'
            card='[data-step-item-id='+json.dumps(event)+']'
            wait('document.querySelector('+json.dumps(card)+')?.getAttribute("data-job-status")==="running"')
            assert evaluate(f"Date.now()==={fixture['clock']} && {STORE}.tasks.find(t=>t.id==={json.dumps(task_id)}).replay.cursor===3"), 'the browser must remain at the exact model event'
            if evaluate("Intl.DateTimeFormat().resolvedOptions().timeZone==='Asia/Shanghai'"):
                assert evaluate("[...document.querySelectorAll("+json.dumps('[data-turn-id="'+task_id+'"] time')+")].some(node=>node.textContent.trim()==='16:35')"), 'the captured turn time must appear in the reference timezone'
            command('scrollintoview',card+' :is(button,uni-button)')
            command('click',card+' :is(button,uni-button)')
            wait("document.querySelector('[data-testid=child-detail]')?.dataset.childStatus==='running'")
            assert evaluate("!document.querySelector('[data-testid=child-detail] .th-child-result')"), 'running mock data must not expose the final child result'
            no_overflow();screenshot('expense-checkpoint/'+client+'-running-child.png')
            check(client+' recorded checkpoint: frozen event, real child interaction and no premature result')
            if client=='desktop':
                command('fill','[data-primary-editor=true]','停止后保留的报销草稿')
                command('click','[data-testid=composer-stop]')
                wait(f"{STORE}.tasks.find(t=>t.id==={json.dumps(task_id)})?.status==='cancelled'")
                turn='[data-turn-id='+json.dumps(task_id)+']'
                assert evaluate(f"(()=>{{const d={STORE},t=d.tasks.find(x=>x.id==={json.dumps(task_id)});return t?.attempt===1&&t.replay?.cursor===3&&!d.artifacts.some(a=>a.taskId===t.id)&&!d.tasks.some(x=>x.recoveryOf===t.id)}})()"), 'stopping the recorded running turn cannot create a result or recovery'
                command('reload');wait(f"{STORE}.tasks.find(t=>t.id==={json.dumps(task_id)})?.status==='cancelled'")
                wait('!!document.querySelector('+json.dumps(turn+' [data-testid=turn-continue]')+')')
                assert evaluate("document.querySelector('[data-primary-editor=true]').dataset.editorSource==='停止后保留的报销草稿'"), 'reload preserves the unsent draft after stopping'
                count_before=evaluate(f'{STORE}.tasks.length')
                command('scrollintoview',turn+' [data-testid=turn-continue]')
                command('click',turn+' [data-testid=turn-continue]')
                wait("document.activeElement===document.querySelector('[data-primary-editor=true]') && document.querySelector('[data-primary-editor=true]').dataset.editorSource==='停止后保留的报销草稿\\n\\n继续完成上一条任务'")
                assert evaluate(f'{STORE}.tasks.length')==count_before, 'continue prepares a draft without submitting a new turn'
                screenshot('expense-checkpoint/desktop-stopped-draft.png')
                check('desktop recorded running turn stops, survives reload and prepares continuation without creating a result')
        count=clean_network()
        check('isolated checkpoint browser: '+str(count)+' local requests and no external requests or console errors')
