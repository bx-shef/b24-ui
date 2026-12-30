"""Read only the five registered deals. Never output responses or credentials."""
import re

import requests


def editor_cases(url, ids):
    if not re.fullmatch(r'https://b24-78941z\.bitrix24\.ru/rest/\d+/[a-zA-Z0-9]+/?', url):
        raise ValueError('target')
    if len(set(ids)) != 5 or min(ids) < 1 or len(ids) != 5:
        raise ValueError('scope')
    with requests.Session() as client:
        client.trust_env = False
        payload = client.post(url.rstrip('/') + '/crm.item.list.json', json={
            'entityTypeId': 2, 'filter': {'@id': ids}, 'select': ['*'],
        }, timeout=30, allow_redirects=False).json()
    rows = payload['result']['items']
    if sorted(int(row['id']) for row in rows) != ids:
        raise ValueError('fixture')
    cases = []
    for key, name, kind in [('contactIds', 'contactsId', 'contact'), ('observers', 'observersId', 'user')]:
        values = sorted({int(v) for row in rows for v in (row[key] or [])})
        if not values or 98765432 in values:
            raise ValueError('links')
        for subset in [values[:2], [98765432]]:
            expected = sorted(int(r['id']) for r in rows if set(map(int, r[key] or [])) & set(subset))
            cases.append([name, 'in', [dict(entityType=kind, id=n) for n in subset], expected])
    for day in sorted({r['begindate'][:10] for r in rows}):
        expected = sorted(int(r['id']) for r in rows if r['begindate'][:10] == day)
        cases.append(['beginTime', '=', dict(period='exact', start=day, timezone='Europe/Minsk'), expected])
    return cases
