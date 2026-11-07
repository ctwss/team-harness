"""Measure how much of the component catalog the seeded demo can actually open.

The nominal implementation rate counts symbols whose renderer exists. It does not say
whether a reviewer can reach that renderer from the shipped demonstration. This script
joins two facts that already exist in the repository:

* ``reports/summary/manus-component-catalog.json`` — per-symbol bucket and event family.
* the seeded snapshot itself, rendered through the real model by
  ``scripts/fixtures/render-seed-usage.mjs``.

It prints an ``openable`` rate for implemented symbols plus the event families that no
seeded conversation reaches. Nothing here marks a symbol implemented; the catalog status
remains the single authority for that.

    python3 scripts/verify_catalog_usage.py [--json]
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / 'reports/summary/manus-component-catalog.json'
RENDER = ROOT / 'scripts/fixtures/render-seed-usage.mjs'

# Event families that are decided by turn structure rather than by a recorded content
# event. They stay out of the openable denominator instead of counting as reached.
STRUCTURAL = {
    'message.user': 'each turn renders its own prompt',
    'message.reply-actions': 'every settled reply renders its actions',
    'message.header': 'assistant header renders with the answer',
    'message.notice': 'plain narration rides the process stream',
    'work.trace': 'process groups render from tool/thought events',
    'tool.generic': 'generic tool rows render from tool events',
}
# A family is reachable when at least one of these recorded event types is seeded.
EVENT_TYPES = {
    'message.answer-question': {'answer', 'question'},
    'artifact.card': {'artifact'},
    'project.init': {'project-integration'},
    'calendar': {'calendar-search', 'calendar-cards'},
    'email': {'email-drafts'},
    'work.jobs': {'job'},
    'meeting': {'meeting-record'},
    'tool.terminal': {'tool'},
    'question.secret': {'question'},
    'scheduled.task': {'schedule-mode-notice'},
    'resource.access': {'resource-access'},
    'approval': {'client-authorization', 'video-approval', 'video-offer', 'payment-request'},
    'media.generate': {'video-offer', 'video-approval'},
    'media.image': {'image-generation'},
    'slides': {'tool:slides'},
    'addon': {'addon-notice', 'browser-choice'},
    'connector.inspection': {'connector-inspection'},
    'connector.suggestion': {'config-suggestion'},
    'skill': {'tool:skill'},
    'markdown': {'tool:plan'},
    'website.create': {'artifact'},
    'payment.request': {'payment-request'},
    'data.control': {'data-level-changed'},
    'queue.cancel': {'queue-cancelled'},
    'workflow.confirm': {'workflow-confirmation'},
    'touchpoint': {'memory-update', 'session-forked'},
    'service.notice': {'service-notice'},
    'social': {'social-search', 'social-post'},
    'shopify': {'shopify-delete'},
    'marketing': {'marketing-mode'},
    'new.task': {'new-task-suggestion'},
}


def render_seed() -> dict:
    completed = subprocess.run(
        ['node', str(RENDER)], cwd=ROOT, check=True, capture_output=True, text=True
    )
    return json.loads(completed.stdout)


def load_catalog() -> dict:
    return json.loads(CATALOG.read_text())


def reachable_events(seed_types: set[str], seed_tags: set[str]) -> tuple[set[str], dict[str, str]]:
    reached, reasons = set(), {}
    for family, reason in STRUCTURAL.items():
        reached.add(family)
        reasons[family] = reason
    available = seed_types | seed_tags
    for family, candidates in EVENT_TYPES.items():
        hit = candidates & available
        if hit:
            reached.add(family)
            reasons[family] = ', '.join(sorted(hit))
    return reached, reasons


STATES = ROOT / 'scripts/fixtures/component-family-states.json'


def evidence_report(catalog: dict) -> dict:
    """Every business symbol must name a renderer and a suite that actually exists.

    This closes the blind spot where a family could stay "implemented" in the reviewed
    index while no local suite was recorded against it: the catalog now fails instead of
    silently counting it. Suite names are checked against the verification authority.
    """
    try:
        sys.path.insert(0, str(ROOT / 'scripts'))
        import verification_manifest
        known = set(verification_manifest.SUITE_NAMES)
    except Exception as error:  # pragma: no cover - the authority ships with the repo
        raise SystemExit('verification manifest unavailable: ' + repr(error))
    states = json.loads(STATES.read_text())['families']
    business = [row for row in catalog['components'] if row.get('role') == 'business']
    families = {row['family'] for row in business}
    orphans = sorted(set(states) - families)
    if orphans:
        raise SystemExit('family-state entries without business symbols: ' + ', '.join(orphans))
    unknown_suites = set()
    for family, entry in states.items():
        names = [entry.get('suite')] + [item.get('evidence') for item in entry.get('states', [])]
        unknown_suites.update(name for name in names if name and name not in known)
    if unknown_suites:
        raise SystemExit('family-state entries cite unknown suites: ' + ', '.join(sorted(unknown_suites)))
    silent = [row['symbol'] for row in business if not row.get('localRenderer')]
    if silent:
        raise SystemExit('business symbols without a renderer: ' + ', '.join(silent[:12]))
    bare = [row['symbol'] for row in business
            if not row.get('stateSuite') and not row.get('suiteCited')]
    if bare:
        raise SystemExit('business symbols without any suite evidence: ' + ', '.join(bare[:12]))
    return {
        'business': len(business),
        'renderers': sum(1 for row in business if row.get('localRenderer')),
        'stateSuites': sum(1 for row in business if row.get('stateSuite')),
        'citedOnly': sum(1 for row in business if row.get('stateSuite') is None and row.get('suiteCited')),
        'familiesWithStates': len(states),
    }

def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--json', action='store_true', help='print the full report as JSON')
    args = parser.parse_args()

    seed, catalog = render_seed(), load_catalog()
    declared = {row.get('event') or 'misc' for row in catalog['components']}
    # ``misc`` is the catalog fallback bucket, not an event family; it has no usage rule
    # and is reported separately instead of counting as an unreached family.
    unknown = sorted(declared - set(EVENT_TYPES) - set(STRUCTURAL) - {'misc'})
    if unknown:
        raise SystemExit('catalog families without a usage rule: ' + ', '.join(unknown))
    seed_types = set(seed['types'])
    seed_tags = {'tool:' + kind for kind in seed.get('toolKinds', [])}
    if seed.get('skills'):
        # A tool event carrying a recorded skill reaches the skill reader regardless of name.
        seed_tags.add('tool:skill')
    reached, reasons = reachable_events(seed_types, seed_tags)
    components = catalog['components']
    implemented = [row for row in components if row.get('bucket') == 'implemented']
    openable = [row for row in implemented if row.get('event') in reached]
    blocked = {}
    for row in implemented:
        event = row.get('event') or 'misc'
        if event not in reached:
            blocked.setdefault(event, []).append(row['symbol'])
    families = sorted({row.get('event') or 'misc' for row in components})
    unreached_families = [family for family in families if family != 'misc' and family not in reached]

    report = {
        'schema': 1,
        'source': 'reports/summary/manus-component-catalog.json + rendered seed snapshot',
        'seed': {
            'schema': seed['schema'],
            'conversations': seed['conversations'],
            'turns': seed['turns'],
            'eventTypes': sorted(seed_types),
            'toolKinds': seed.get('toolKinds', []),
            'skills': seed.get('skills', []),
        },
        'symbols': {
            'business': catalog['totals']['business'],
            'implemented': len(implemented),
            'openable': len(openable),
            'implementedOpenableRate': round(len(openable) / len(implemented), 4) if implemented else 0,
            'openableOfBusiness': round(len(openable) / catalog['totals']['business'], 4),
        },
        'events': {
            'families': len(families),
            'reached': sorted(reached),
            'unreached': unreached_families,
            'hitRules': reasons,
        },
        'blockedSymbols': blocked,
    }

    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return 0
    symbols, events = report['symbols'], report['events']
    print(
        'seed: schema {schema} · {turns} turns · {count} conversations · {types} event types'.format(
            schema=seed['schema'], turns=seed['turns'],
            count=len(seed['conversations']), types=len(seed_types),
        )
    )
    print(
        'implemented symbols: {implemented}/{business} nominal · {openable} reachable '
        '({rate:.1%} of implemented, {ofBusiness:.1%} of business)'.format(
            rate=symbols['implementedOpenableRate'], ofBusiness=symbols['openableOfBusiness'],
            **symbols,
        )
    )
    print('event families: {}/{total} reached by the seed'.format(
        len(events['reached']), total=events['families']))
    if events['unreached']:
        print('unreached families: ' + ', '.join(events['unreached']))
    for family in sorted(blocked):
        print('  blocked {family}: {count} symbols ({symbols})'.format(
            family=family, count=len(blocked[family]),
            symbols=', '.join(blocked[family][:8]) + (' …' if len(blocked[family]) > 8 else '')))
    evidence = evidence_report(catalog)
    print('evidence: {business} business · {renderers} renderer mapped · {stateSuites} state suite '
          'recorded · {citedOnly} cited-only · {familiesWithStates} families with state lists'.format(**evidence))
    print('PASS catalog usage measured; nominal implementation is not proof of a reachable demo path')
    return 0


if __name__ == '__main__':
    sys.exit(main())
