"""Read-only QA for controlled Bitrix fixtures. Inject an authenticated REST call.

call(method, params) must return the full REST envelope. The two ID lists
must cover the complete small fixture, never a page of a production dataset.
No credentials or record contents are written by this module.
"""

from decimal import Decimal


def check_portal_filters(call, task_ids, product_ids):
    def fetch(method, **params):
        response = call(method, params)
        if 'result' not in response or response.get('next') is not None:
            raise ValueError(f'{method}: failed or incomplete response')
        return response['result']

    def fixture(method, ids):
        scope = sorted({int(i) for i in ids})
        if not 2 <= len(scope) <= 50 or scope[0] < 1:
            raise ValueError('Expected 2 to 50 distinct positive fixture IDs')
        rows = fetch(method, filter={'ID': scope}, select=['*'])
        if method == 'tasks.task.list':
            rows = rows['tasks']
        if sorted(int(r.get('id', r.get('ID'))) for r in rows) != scope:
            raise ValueError(f'{method}: fixture scope changed')
        return scope, rows

    task_scope, tasks = fixture('tasks.task.list', task_ids)
    products, rows = fixture('crm.product.list', product_ids)
    catalogs = {int(row['CATALOG_ID']) for row in rows}
    if len(catalogs) != 1:
        raise ValueError('Use a single catalog per fixture')

    report = {}
    for field, name in [('PRICE', 'price'), ('VAT_ID', 'vatId'), ('MEASURE', 'measure')]:
        sample = next(r[field] for r in rows if r.get(field) not in (None, ''))
        for value in (sample, 98765432):
            expected = sorted(int(r['ID']) for r in rows if r.get(field) not in (None, '')
                              and Decimal(str(r[field])) == Decimal(str(value)))
            if (value == sample and not 0 < len(expected) < len(products)) or (value != sample and expected):
                raise ValueError(f'{field}: fixture does not discriminate')
            if field == 'PRICE':
                data = fetch('catalog.price.list', select=['productId', 'price'],
                             filter={'productId': products, 'price': value})
                actual = sorted({int(r['productId']) for r in data['prices']})
            else:
                data = fetch('catalog.product.list', select=['iblockId', 'id', name],
                             filter={'iblockId': next(iter(catalogs)), 'id': products, name: value})
                actual = sorted(int(r['id']) for r in data['products'])
            if actual != expected:
                raise ValueError(f'{field}: catalog returned unexpected IDs')
        report[field] = 'catalog_verified'

    for field, name in [('CHAT_ID', 'chatId'), ('STATUS_CHANGED_DATE', 'statusChangedDate'),
                        ('DURATION_PLAN', 'durationPlan'), ('CLOSED_BY', 'closedBy'),
                        ('OUTLOOK_VERSION', 'outlookVersion')]:
        sample = next(t[name] for t in tasks if t.get(name) not in (None, '', 0, '0'))
        expected = sorted(int(t['id']) for t in tasks if t.get(name) == sample)
        if len(expected) == len(tasks):
            raise ValueError(f'{field}: fixture does not discriminate')
        rows = fetch('tasks.task.list', filter={'ID': task_scope, field: sample}, select=['ID'])
        actual = sorted(int(t['id']) for t in rows['tasks'])
        if actual == expected:
            report[field] = 'matched'
        elif actual == task_scope:
            report[field] = 'ignored'
        else:
            raise ValueError(f'{field}: unexpected subset')
    return report
