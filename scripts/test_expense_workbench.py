#!/usr/bin/env python3
"""Verify the local workbench protocol without starting a shared preview."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import threading
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from unittest.mock import patch

import expense_workbench
from expense_workbench import CLOCK_KEY, make_server
from expense_workbench_automation import reach_preset, parse_file_scroll


def read(url):
    with urlopen(url, timeout=10) as response:
        return response.read().decode('utf-8')


def post(url, value, origin=None):
    headers = {'Content-Type': 'application/json'}
    if origin:
        headers['Origin'] = origin
    request = Request(url, data=json.dumps(value).encode(), headers=headers, method='POST')
    with urlopen(request, timeout=30) as response:
        return json.load(response)


with TemporaryDirectory(prefix='team-harness-workbench-test-') as directory:
    delivery = Path(directory)
    for client in ('desktop', 'mobile'):
        (delivery / client).mkdir()
        (delivery / client / 'index.html').write_text('<html><head><script type="module"></script></head></html>')
    server = make_server(delivery, check_build=False)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = 'http://127.0.0.1:' + str(server.server_port)
    try:
        catalog = json.loads(read(base + '/_checkpoint/catalog'))
        assert len(catalog) == 5 and not catalog[0]['terminal']
        presets=json.loads(read(base+'/_checkpoint/presets'))
        assert {item['id'] for item in presets}=={'question','plan-preview','plan-source','child-running','child-succeeded','travel-failed','travel-retry','travel-tool-summary','travel-tool-detail','recovery-running-check','recovery-complete','recovery-preview','recovery-version2','recovery-todo','recovery-todo-reading'}
        assert all(expense_workbench.valid_request(catalog,{key:item[key] for key in ('turn','event','phase')}) for item in presets)
        def unexpected_action(*_):raise AssertionError('invalid state must fail before browser actions')
        for bad_client,bad_preset in [('unknown',presets[0]),('desktop',{**presets[0],'id':'unknown'}),('desktop',{**presets[0],'event':'missing'}),('desktop',{**presets[0],'id':'child-running'}),('desktop',{**presets[0],'id':'travel-failed'})]:
            try:reach_preset(unexpected_action,unexpected_action,unexpected_action,base,bad_client,bad_preset,catalog)
            except ValueError:pass
            else:raise AssertionError('invalid automatic navigation was accepted')
        recovery=next(item for item in presets if item['id']=='recovery-preview')
        assert parse_file_scroll('60')==60 and parse_file_scroll('bottom')=='bottom'
        for bad in ('-1','1.5','1000001','１２',''):
            try:parse_file_scroll(bad)
            except ValueError:pass
            else:raise AssertionError('invalid file offset was accepted')
        for client,preset,file_id,view,scroll in [('mobile',recovery,'todo','preview','top'),('desktop',presets[0],'todo','preview','top'),('desktop',recovery,'','preview','top'),('desktop',recovery,None,'source','top'),('desktop',recovery,'todo','invalid','top')]:
            try:reach_preset(unexpected_action,unexpected_action,unexpected_action,base,client,preset,catalog,file_id,view,scroll)
            except ValueError:pass
            else:raise AssertionError('invalid file navigation was accepted')
        plan=next(item for item in presets if item['id']=='plan-preview')
        for view,scroll in [('preview','bottom'),('source','60')]:
            try:reach_preset(unexpected_action,unexpected_action,unexpected_action,base,'desktop',plan,catalog,'plan',view,scroll)
            except AssertionError as error:assert 'before browser actions' in str(error)
            else:raise AssertionError('a valid plan file state should reach the browser driver')
        child=next(item for item in presets if item['id']=='child-succeeded')
        for client,preset,file_id,panel in [('mobile',recovery,None,'settings'),('desktop',plan,None,'settings'),('desktop',recovery,'todo','database'),('desktop',recovery,None,'unknown')]:
            try:reach_preset(unexpected_action,unexpected_action,unexpected_action,base,client,preset,catalog,file_id=file_id,project_panel=panel)
            except ValueError:pass
            else:raise AssertionError('invalid project panel navigation was accepted')
        for panel,version in [(None,1),('settings',1),('history',0),('history',True)]:
            try:reach_preset(unexpected_action,unexpected_action,unexpected_action,base,'desktop',recovery,catalog,project_panel=panel,history_version=version)
            except ValueError:pass
            else:raise AssertionError('invalid history selection was accepted')
        for client,preset,expanded,focus in [('mobile',child,'both',None),('desktop',recovery,'both',None),('desktop',child,'unknown',None),('desktop',child,None,'unknown')]:
            try:reach_preset(unexpected_action,unexpected_action,unexpected_action,base,client,preset,catalog,child_expand=expanded,child_focus=focus)
            except ValueError:pass
            else:raise AssertionError('invalid child navigation was accepted')
        for preset in presets:
            try:reach_preset(unexpected_action,unexpected_action,unexpected_action,base,'desktop',preset,catalog)
            except AssertionError as error:assert 'before browser actions' in str(error)
            else:raise AssertionError('a valid preset should reach the browser driver')
        html = read(base + '/_checkpoint/')
        assert '本机隔离演示' in html and '本地模拟' in html
        for client in ('desktop', 'mobile'):
            entry = read(base + '/' + client + '/')
            assert entry.index(CLOCK_KEY) < entry.index('type="module"')
        result = post(base + '/_checkpoint/state', {'turn':'initial','phase':'present','event':'accounting-question'}, base)
        assert result['request']['event'] == 'accounting-question' and result['snapshot']['schema'] == 6
        assert isinstance(result['clock'], int) and result['provenance'] == 'recorded-sequence-local-replay'
        for value, origin, status in [({'turn':'initial','phase':'done'},base,400),
                                      ({'turn':'travel','phase':'running','event':'unknown'},base,400),
                                      ({'turn':'initial','phase':'present','event':'accounting-question'},'https://example.com',403)]:
            try:
                post(base + '/_checkpoint/state', value, origin)
                raise AssertionError('invalid workbench request was accepted')
            except HTTPError as error:
                assert error.code == status
    finally:
        server.shutdown()
        server.server_close()
    (delivery / 'mobile' / 'index.html').unlink()
    desktop_server = make_server(delivery, check_build=False)
    threading.Thread(target=desktop_server.serve_forever, daemon=True).start()
    desktop_base = 'http://127.0.0.1:' + str(desktop_server.server_port)
    try:
        assert json.loads(read(desktop_base + '/_checkpoint/clients')) == ['desktop']
        assert CLOCK_KEY in read(desktop_base + '/desktop/')
        try: read(desktop_base + '/mobile/')
        except HTTPError as error: assert error.code == 404
        else: raise AssertionError('desktop-only delivery must not expose a mobile entry')
    finally:
        desktop_server.shutdown()
        desktop_server.server_close()
    with patch.object(expense_workbench,'PRESETS',[{'id':'broken','turn':'travel','phase':'running','event':'missing'}]):
        try:make_server(delivery,check_build=False)
        except ValueError as error:assert '不可用' in str(error)
        else:raise AssertionError('an unreachable preset must prevent workbench startup')

print('PASS isolated expense workbench: recorded catalog, deterministic snapshot, clock injection and request boundaries')
