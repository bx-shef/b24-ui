"""Read-only QA583 checks. Print only synthetic row numbers and counts."""
import time
from datetime import datetime, timedelta, timezone


def check_boundaries(call, reg, owner):
    def read(method, **params):
        time.sleep(.55)
        result = call(method, **params)['result']
        if result is None or isinstance(result, dict) and result.get('error'):
            raise RuntimeError('unavailable')
        return result

    eid = int(reg['eid'])
    ids = [int(reg[f'row{i}']) for i in range(8)]
    obj = read('crm.type.get', id=reg['type'])['type']
    prefix = 'QA583-2912-BOUNDARY'
    if int(obj['entityTypeId']) != eid or obj['title'] != prefix or len(set(ids)) != 8:
        raise ValueError('scope')
    base = f"UF_CRM_{reg['type']}_QA583_"
    when, choices, notes = (base + suffix for suffix in ('WHEN', 'TAGS', 'NOTES'))
    options = dict(entityTypeId=eid, useOriginalUfNames='Y')
    schema = read('crm.item.fields', **options)['fields']
    enum = {item.get('VALUE', item.get('value')).split('-')[-1]: int(item.get('ID', item.get('id'))) for item in schema[choices]['items']}

    def lookup(extra):
        rows = read('crm.item.list', **options, filter={**extra, '@id': ids},
                    select=['*'])['items']
        indexes = []
        for row in rows:
            index = ids.index(int(row['id']))
            if row['title'] != f'{prefix}-{index}':
                raise ValueError('fixture')
            indexes.append(index)
        return sorted(indexes)

    if lookup({}) != list(range(8)):
        raise ValueError('incomplete scope')

    def probe(name, extra, expected):
        actual = lookup(extra)
        print(name, 'ok' if actual == expected else 'different', expected, actual, flush=True)
        if actual != expected:
            raise ValueError('selection')

    for label, start, end, expected in [
        ('leap', '2024-02-29', '2024-03-01', [1, 2]),
        ('year', '2026-12-31', '2027-01-01', [4]),
        ('dec29', '2026-12-29', '2026-12-30', [6]),
        ('dec30', '2026-12-30', '2026-12-31', [7]),
    ]:
        for offset in (3, 0, -5):
            zone = timezone(timedelta(hours=offset))

            def bound(day):
                return datetime.fromisoformat(day + 'T00:00:00+03:00').astimezone(zone).isoformat()

            probe(label + str(offset), {'>=' + when: bound(start), '<' + when: bound(end)}, expected)
        probe(label + 'date', {'>=begindate': start, '<begindate': end}, expected)
    probe('A', {'=' + choices: enum['A']}, [1, 2, 4, 6])
    probe('AorC', {'@' + choices: [enum['A'], enum['C']]}, [1, 2, 4, 5, 6, 7])
    probe('noTags', {'=' + choices: False}, [0])
    probe('tags', {'!' + choices: False}, list(range(1, 8)))
    probe('multiline', {'=' + notes: 'QA583 line one\nline two 2'}, [2])
    probe('substring', {'%' + notes: 'line two'}, list(range(1, 8)))
    probe('empty', {'=' + notes: False}, [0])
    probe('combined', {'@' + choices: [enum['A'], enum['C']],
                       '>=' + when: '2024-02-29T00:00:00+03:00',
                       '<' + when: '2024-03-01T00:00:00+03:00'}, [1, 2])
    departments = read('department.get')
    if len(departments) != 1:
        raise ValueError('department fixture')
    for label, dept, expected in [('positive', departments[0]['ID'], [owner]), ('negative', 98765432, [])]:
        rows = read('user.get', filter={'ID': owner, 'UF_DEPARTMENT': dept})
        if [int(row['ID']) for row in rows] != expected:
            raise ValueError('department')
        print('department', label, 'ok', len(rows))
    return 'e' + str(eid), sorted(ids)
