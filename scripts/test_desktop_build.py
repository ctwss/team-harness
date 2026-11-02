#!/usr/bin/env python3
"""Verify desktop delivery scope using disposable synthetic inputs."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import build_demo


with TemporaryDirectory(prefix='team-harness-desktop-cache-') as directory:
    root = Path(directory)
    desktop = root / 'apps/desktop/src/main.ts'
    mobile = root / 'apps/mobile/main.ts'
    for path in (desktop, mobile):
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text('original')
    inputs = ['apps/desktop/src', 'apps/mobile/main.ts']
    with patch.object(build_demo, 'ROOT', root), patch.object(build_demo, 'INPUTS', inputs):
        digest = build_demo.source_digest(('desktop',))
        mobile.write_text('unrelated mobile change')
        assert build_demo.source_digest(('desktop',)) == digest, 'mobile changes must not invalidate desktop builds'
        desktop.write_text('desktop change')
        assert build_demo.source_digest(('desktop',)) != digest, 'desktop changes must invalidate desktop builds'
        delivery = root / 'delivery'
        (delivery / 'desktop').mkdir(parents=True)
        (delivery / 'desktop/index.html').write_text('desktop output')
        stamp = {'version':build_demo.CACHE_VERSION, 'digest':digest, 'clients':['desktop'], 'outputs':build_demo.output_digest(delivery)}
        (delivery / build_demo.STAMP_NAME).write_text(json.dumps(stamp))
        assert build_demo.cache_matches(digest, delivery, ('desktop',))
        assert not build_demo.cache_matches(digest, delivery), 'desktop delivery cannot satisfy the dual-client cache'
        (delivery / 'desktop/index.html').write_text('modified output')
        assert not build_demo.cache_matches(digest, delivery, ('desktop',)), 'modified output must invalidate the cache'

print('PASS desktop build scope: isolated source inputs, client identity and output integrity')
