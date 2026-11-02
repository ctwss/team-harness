#!/usr/bin/env python3
"""Exercise report isolation and delivery propagation without starting browsers."""
import contextlib
import hashlib
import io
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import verify_full_sharded as runner
from verify_helpers import report_root

base=runner.ROOT/'reports'
base.mkdir(exist_ok=True)
with TemporaryDirectory(prefix='full-isolation-test-',dir=base) as temporary:
    parent=Path(temporary)
    delivery=parent/'delivery'
    for client in ('desktop','mobile'):
        (delivery/client).mkdir(parents=True)
        (delivery/client/'index.html').write_text('fixture')
    (delivery/'.build-stamp.json').write_text('{"digest":"fixture","outputs":"fixture-output"}')
    output=parent/'run'
    seen=[]
    def fake_child(name, command, env, log_path):
        root=Path(env['TEAM_VERIFY_REPORT_ROOT'])
        assert root == output/name
        assert (env.get('TEAM_VERIFY_DELIVERY') or command[command.index('--delivery')+1]) == str(delivery)
        root.mkdir(parents=True)
        (root/'report.json').write_text(json.dumps({'result':'PASS','checks':[name], 'screenshots':['sample.png'], 'visual_scope':'full'}))
        if name=='visual':
            assert '--archive-screenshots' in command
            visual=root/'report'/'screenshots'/'manus-ui'
            visual.mkdir(parents=True)
            matrix,baseline=runner.VISUAL_SCOPE_CONTRACTS['full']
            (visual/'matrix.json').write_text(json.dumps([{}]*matrix))
            (visual/'baseline-comparison.json').write_text(json.dumps([{}]*baseline))
        seen.append(name)
        return {'name':name,'returncode':0,'seconds':0,'log':str(log_path.relative_to(runner.ROOT))}
    argv=['verify_full_sharded.py','--delivery',str(delivery),'--report-root',str(output),'--jobs','2']
    with patch.object(runner,'FULL_SUITES',('visual','chat')), patch.object(runner,'EXPECTED_CHILDREN',('foundation','visual','chat')), patch.object(runner,'run_child',side_effect=fake_child), patch.object(runner,'source_digest',return_value='fixture'), patch.object(runner,'output_digest',return_value='fixture-output'), patch('sys.argv',argv), contextlib.redirect_stdout(io.StringIO()):
        runner.main()
        report=json.loads((output/'browser.json').read_text())
        assert report['result']=='PASS' and set(seen)=={'foundation','visual','chat'}
        assert report['delivery']==str(delivery) and 'visual/sample.png' in report['screenshots']
        before=(output/'browser.json').read_bytes()
        with contextlib.redirect_stderr(io.StringIO()):
            try: runner.main()
            except SystemExit as error: assert error.code==2
            else: raise AssertionError('an existing report directory must be refused')
        assert (output/'browser.json').read_bytes()==before
    with patch.dict(os.environ,{'TEAM_VERIFY_REPORT_ROOT':str(parent/'child')}):
        assert report_root()==parent/'child'
    with patch.dict(os.environ,{'TEAM_VERIFY_REPORT_ROOT':'/tmp/outside-team-reports'}):
        try: report_root()
        except ValueError: pass
        else: raise AssertionError('report roots outside the project must be refused')
    stale=parent/'stale'
    with patch('sys.argv',['verify_full_sharded.py','--delivery',str(delivery),'--report-root',str(stale)]), patch.object(runner,'source_digest',return_value='changed'), patch.object(runner,'output_digest',return_value='fixture-output'), contextlib.redirect_stderr(io.StringIO()):
        try: runner.main()
        except SystemExit as error: assert error.code==2
        else: raise AssertionError('a stale delivery must be refused')
    assert not stale.exists(), 'a rejected delivery must not create a report directory'
    desktop=parent/'desktop-delivery'
    (desktop/'desktop').mkdir(parents=True)
    (desktop/'desktop/index.html').write_text('desktop fixture')
    stamp={'version':runner.CACHE_VERSION,'clients':['desktop'],'digest':'desktop-source','outputs':'desktop-output'}
    (desktop/'.build-stamp.json').write_text(json.dumps(stamp))
    desktop_output=parent/'desktop-run';desktop_seen=[]
    def fake_desktop(name,command,env,log_path):
        root=Path(env['TEAM_VERIFY_REPORT_ROOT']);assert root==desktop_output/name
        assert command[command.index('--delivery')+1]==str(desktop) and command[command.index('--client')+1]=='desktop' and '--archive-screenshots' in command
        image=root/'report/screenshots/fixture.png';image.parent.mkdir(parents=True);image.write_bytes(name.encode())
        relative='report/screenshots/fixture.png'
        child={'result':'PASS','result_scope':'automated_checks_only','clients':['desktop'],'checks':[name],'screenshots':[relative],
               'screenshot_evidence':[{'file':relative,'sha256':hashlib.sha256(image.read_bytes()).hexdigest()}],
               'provenance':{'delivery':str(desktop),'build':stamp}}
        (root/'report.json').write_text(json.dumps(child));desktop_seen.append(name)
        assert runner.desktop_evidence_valid(child,root,desktop,stamp)
        wrong={**child,'clients':['desktop','mobile']};assert not runner.desktop_evidence_valid(wrong,root,desktop,stamp)
        wrong={**child,'provenance':{'delivery':str(desktop),'build':{**stamp,'digest':'other'}}};assert not runner.desktop_evidence_valid(wrong,root,desktop,stamp)
        image.write_bytes(b'changed');assert not runner.desktop_evidence_valid(child,root,desktop,stamp);image.write_bytes(name.encode())
        return {'name':name,'returncode':0,'seconds':0,'log':str(log_path.relative_to(runner.ROOT))}
    desktop_argv=['verify_full_sharded.py','--client','desktop','--delivery',str(desktop),'--report-root',str(desktop_output),'--jobs','2']
    with patch.object(runner,'DESKTOP_CORE_SUITES',('expense-preview','reading')),patch.object(runner,'run_child',side_effect=fake_desktop),patch.object(runner,'source_digest',return_value='desktop-source'),patch.object(runner,'output_digest',return_value='desktop-output'),patch('sys.argv',desktop_argv),contextlib.redirect_stdout(io.StringIO()):
        runner.main();report=json.loads((desktop_output/'browser.json').read_text())
        assert report['result']=='PASS' and report['profile']=='desktop-core' and report['result_scope']=='automated_desktop_core_only'
        assert report['visual_scope']=='not_run' and report['reference_comparison']=='not_run' and set(desktop_seen)=={'expense-preview','reading'}
        assert report['expected_children']==['expense-preview','reading'] and not (desktop_output/'foundation').exists()
    invalid=parent/'desktop-wrong-scope'
    with patch('sys.argv',['verify_full_sharded.py','--client','desktop','--delivery',str(delivery),'--report-root',str(invalid)]),contextlib.redirect_stderr(io.StringIO()):
        try:runner.main()
        except SystemExit as error:assert error.code==2
        else:raise AssertionError('a dual-client build must not satisfy desktop-only isolation')
    assert not invalid.exists()
    malformed_output=parent/'malformed-report'
    def malformed_child(name,command,env,log_path):
        root=Path(env['TEAM_VERIFY_REPORT_ROOT']);root.mkdir(parents=True)
        (root/'report.json').write_text('[]')
        return {'name':name,'returncode':0,'seconds':0,'log':str(log_path.relative_to(runner.ROOT))}
    malformed_argv=['verify_full_sharded.py','--client','desktop','--delivery',str(desktop),'--report-root',str(malformed_output)]
    with patch.object(runner,'DESKTOP_CORE_SUITES',('reading',)),patch.object(runner,'run_child',side_effect=malformed_child),patch.object(runner,'source_digest',return_value='desktop-source'),patch.object(runner,'output_digest',return_value='desktop-output'),patch('sys.argv',malformed_argv),contextlib.redirect_stdout(io.StringIO()):
        try:runner.main()
        except SystemExit as error:assert error.code==1
        else:raise AssertionError('malformed child reports must fail the aggregate')
    malformed=json.loads((malformed_output/'browser.json').read_text())
    assert malformed['result']=='FAIL' and malformed['failed_children']==['reading'] and malformed['missing_children']==['reading']
    missing_stamp_output=parent/'missing-stamp'
    def remove_stamp_child(name,command,env,log_path):
        result=malformed_child(name,command,env,log_path)
        (desktop/'.build-stamp.json').unlink()
        return result
    with patch.object(runner,'DESKTOP_CORE_SUITES',('reading',)),patch.object(runner,'run_child',side_effect=remove_stamp_child),patch.object(runner,'source_digest',return_value='desktop-source'),patch.object(runner,'output_digest',return_value='desktop-output'),patch('sys.argv',['verify_full_sharded.py','--client','desktop','--delivery',str(desktop),'--report-root',str(missing_stamp_output)]),contextlib.redirect_stdout(io.StringIO()):
        try:runner.main()
        except SystemExit as error:assert error.code==1
        else:raise AssertionError('a delivery stamp removed during verification must fail the aggregate')
    missing_stamp=json.loads((missing_stamp_output/'browser.json').read_text())
    assert 'delivery-changed-during-verification' in missing_stamp['failed_children']
print('PASS full sharded isolation: distinct reports, shared delivery, no overwrite, root boundary')
