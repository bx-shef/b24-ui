"""Read-only QA583 replay. Run from the private fixture registry directory."""
import csv
import getpass
import json
import re
import sys
import time
from collections import Counter
from pathlib import Path
from urllib.parse import urlencode

import requests

HOST = 'https://b24-78941z.bitrix24.ru/rest/'
OTHER = {
    'task': ('t', 'tasks.task.list', 'tasks.task.getFields'),
    'todo': ('a', 'crm.activity.list', 'crm.activity.fields'),
    'product': ('p', 'crm.product.list', 'crm.product.fields'),
    'requisite': ('r', 'crm.requisite.list', 'crm.requisite.fields'),
}


def params(key, value):
    if isinstance(value, (list, dict)):
        for name, item in (enumerate(value) if isinstance(value, list) else value.items()):
            yield from params(f'{key}[{name}]', item)
    else:
        yield key, value


def command(method, **data):
    return method + '?' + urlencode([pair for k, v in data.items() for pair in params(k, v)])


def rows(result):
    return result.get('items', result.get('tasks', [])) if isinstance(result, dict) else result


def ident(row):
    return int(row.get('id', row.get('ID'))) if isinstance(row, dict) else int(row)


def sample_value(row, field):
    key = re.sub('_([a-z])', lambda m: m[1].upper(), field.lower())
    return row.get(field, row.get(key))


def control(kind, value):
    if kind == 'date':
        return '2001-01-01'
    if kind == 'datetime':
        return '2001-01-01T12:00:00+03:00'
    if kind in ('boolean', 'char') or value in ('Y', 'N'):
        return 'N' if value == 'Y' else 'Y'
    if kind in ('integer', 'double', 'user', 'file', 'array', 'disk_file') or (
        kind.startswith('crm_') and kind not in ('crm_status', 'crm_currency')
    ):
        return 98765432
    return 'QA583-NOT-PRESENT'


def editor(kind):
    if kind in ('string', 'text', 'integer', 'boolean', 'date', 'datetime', 'enum', 'char'):
        return kind
    if kind == 'double':
        return 'number'
    if kind.startswith('crm_enum_') or kind in ('crm_status', 'crm_currency', 'crm_category'):
        return 'enum'
    if kind in ('user', 'crm_company', 'crm_contact', 'crm_lead', 'crm_deal', 'crm_quote', 'crm_entity'):
        return 'entity'
    return 'none'


def write_matrix(writer, k, name, kind, multiple, index, expected, actual, status, negative):
    reasons = {
        'pass': '',
        'paired': 'constant_sample_empty_control',
        'constant': 'control_not_verified',
        'mismatch': 'wrong_subset',
        'structured': 'requires_specialized_query',
        'no_sample': 'no_scalar_value',
        'rejected': 'request_failed',
        'format_or_scope': 'unexpected_response',
    }
    supported = status in ('pass', 'paired')
    writer.writerow([k, name, kind, editor(kind), 'eq' if supported else 'none', multiple,
                     '' if index is None else 'row' + str(index),
                     '' if index is None else expected, actual if status in ('pass', 'paired', 'constant', 'mismatch') else '',
                     status, negative, reasons[status]])


def run():
    registry = json.loads(Path('created.json').read_text('utf8'))
    extra = json.loads(Path('extra_ids.json').read_text('utf8'))
    scopes = {'e' + k: sorted(map(int, v.values())) for k, v in registry.items()}
    scopes.update({k: sorted(int(v) for name, v in extra.items() if name.startswith(spec[0]))
                   for k, spec in OTHER.items()})
    if len(scopes) != 12 or sum(map(len, scopes.values())) != 52:
        raise ValueError('registry')
    if not sys.stdin.isatty():
        raise ValueError('interactive input required')
    path = getpass.getpass('Test webhook URL: ').removeprefix(HOST).rstrip('/')
    if not re.fullmatch(r'[1-9]\d*/[a-zA-Z0-9]+', path):
        raise ValueError('portal')
    client = requests.Session()
    client.trust_env = False

    def call(method, **data):
        for attempt in range(4):
            reply = client.post(HOST + path + '/' + method + '.json', json=data,
                                timeout=50, allow_redirects=False)
            payload = reply.json()
            if payload.get('error') != 'QUERY_LIMIT_EXCEEDED':
                return payload
            time.sleep(2 ** attempt)
        raise RuntimeError('rate')

    def batch(commands):
        output = {}
        names = list(commands)
        for offset in range(0, len(names), 40):
            keys = names[offset:offset+40]
            part = {f'q{i}': commands[k] for i, k in enumerate(keys)}
            result = call('batch', halt=0, cmd=part)['result']
            for i, key in enumerate(keys):
                if f'q{i}' in result['result']:
                    output[key] = result['result'][f'q{i}']
            time.sleep(.6)
        return output

    def listing(k, filters=None, full=False):
        scope = {'@id' if k.startswith('e') else 'ID': scopes[k]}
        filters = filters or {}
        if k.startswith('e'):
            return command('crm.item.list', entityTypeId=int(k[1:]), useOriginalUfNames='Y',
                           filter=scope | filters, select=['*'])
        return command(OTHER[k][1], filter=scope | filters, select=['*'] if full else ['ID'])

    def report_read(method, **data):
        status = call(method, **data)
        result = status.get('result')
        error = status.get('error') or (result.get('error') if isinstance(result, dict) else None)
        if error or result is None:
            code = str(error.get('error') if isinstance(error, dict) else error)
            print(method, 'denied or unavailable', code if re.fullmatch('[a-zA-Z0-9_.-]{1,64}', code) else 'unknown')
            return
        print(method, 'read ok, top-level size', len(result) if isinstance(result, (list, dict)) else 0)

    extended = '--boundaries' in sys.argv
    if extended:
        from filter_portal_boundaries import check_boundaries
        reg = json.loads(Path('edge583-registry.json').read_text('utf8'))
        key, ids = check_boundaries(call, reg, int(path.split('/')[0]))
        if key in scopes:
            raise ValueError('duplicate scope')
        scopes[key] = ids

    methods = call('methods')['result']
    for method in ('user.option.get', 'user.option.set', 'biconnector.dataset.list',
                   'biconnector.dataset.fields', 'biconnector.table.list', 'biconnector.source.list'):
        print(method, 'advertised' if method in methods else 'absent')
        if not method.endswith('.set'):
            report_read(method, **({'option': 'qa583_probe'} if method.endswith('.get') else {}))
    fields = batch({k: command('crm.item.fields', entityTypeId=int(k[1:]), useOriginalUfNames='Y')
                    if k.startswith('e') else OTHER[k][2] for k in scopes})
    data = batch({k: listing(k, full=True) for k in scopes})
    if '--extra' in sys.argv:
        from filter_portal_regression import check_portal_filters
        print(check_portal_filters(lambda m, p: call(m, **p), scopes['task'], scopes['product']))
        deals = sorted(rows(data['e2']), key=ident)
        stages = [row['stageId'] for row in deals[:4]]
        cases = {
            'stages': ({'@stageId': stages}, [0, 1, 2, 3]),
            'nested': ({'@stageId': stages, '>=opportunity': 100}, [2, 3]),
            'range': ({'>=opportunity': 99, '<=opportunity': 100}, [1, 2]),
            'negate': ({'!stageId': stages[0]}, [1, 2, 3, 4]),
            'filled': ({'!companyId': 0}, [1, 2, 3, 4]),
            'empty': ({'=companyId': 0}, [0]),
            'zero': ({'=opportunity': 0}, [0]),
            'false': ({'=opened': 'N'}, [0, 2, 4]),
            'week': ({'>=begindate': '2026-12-01', '<begindate': '2026-12-04'}, [0, 1, 2]),
            'year': ({'>=begindate': '2026-12-01', '<begindate': '2027-01-01'}, list(range(5))),
            'leap': ({'>=begindate': '2024-02-29', '<begindate': '2024-03-01'}, []),
        }
        results = batch({k: listing('e2', f) for k, (f, _) in cases.items()})
        for key, (_, expected) in cases.items():
            actual = sorted(scopes['e2'].index(ident(r)) for r in rows(results[key])) if key in results else None
            print(key, expected, actual)
        for key, test in [('null', None), ('empty_string', ''), ('false', False), ('zero', 0), ('omitted', [])]:
            filters = {'@id': scopes['e2']}
            if test != []:
                filters['=companyId'] = test
            response = call('crm.item.list', entityTypeId=2, filter=filters, select=['*'])
            print('company', key, sorted(scopes['e2'].index(ident(r)) for r in rows(response['result']))
                  if 'result' in response else 'rejected')
        return

    tasks = call('tasks.task.list', filter={'ID': scopes['task']},
                 select=['ID', 'UF_CRM_TASK', 'UF_TASK_WEBDAV_FILES', 'UF_MAIL_MESSAGE'])
    task_values = {ident(x): x for x in rows(tasks['result'])}
    tests = []
    commands = {}
    for k, ids in scopes.items():
        records = sorted(rows(data[k]), key=ident)
        if list(map(ident, records)) != ids:
            raise ValueError('scope')
        if k == 'task':
            for row in records:
                row.update(task_values[ident(row)])
        if k == 'todo':
            for row in records:
                row['BINDINGS'] = call('crm.activity.binding.list', activityId=ident(row))['result']
        for name, desc in fields[k].get('fields', fields[k]).items():
            if not re.fullmatch(r'[A-Za-z0-9_]+', name):
                raise ValueError('field')
            kind = desc.get('type') or 'unknown'
            if not re.fullmatch(r'[\w.-]+', kind):
                kind = 'unknown'
            values = [sample_value(row, name) for row in records]
            usable = [i for i, v in enumerate(values) if isinstance(v, (str, int, float)) and v != '']
            index = next((i for i in usable if values[i] not in (0, '0')), usable[0] if usable else None)
            expected = [] if index is None else [i for i, v in enumerate(values) if str(v) == str(values[index])]
            key = len(tests)
            operator = '=' if k.startswith('e') else ''
            if index is not None:
                commands[key] = listing(k, {operator + name: values[index]})
                if len(expected) == len(ids):
                    commands[~key] = listing(k, {operator + name: control(kind, values[index])})
            multiple = desc.get('isMultiple')
            if multiple is None:
                multiple = 'array' if any(isinstance(v, list) for v in values) else 'unknown'
            tests.append((k, name, kind, multiple, index, expected, any(isinstance(v, (dict, list)) for v in values)))
    print('fields', len(tests), 'probes', len(commands), flush=True)
    replies = batch(commands)
    summary = Counter()
    with Path('qa583-extended.csv' if extended else 'qa583-matrix.csv').open('w', encoding='utf8', newline='') as out:
        writer = csv.writer(out)
        writer.writerow('entity field type editor operators multiple sample expected actual status control reason'.split())
        for key, (k, name, kind, multiple, index, expected, structured) in enumerate(tests):
            actual, negative = [], ''
            if index is None:
                status = 'structured' if structured else 'no_sample'
            elif key not in replies:
                status = 'rejected'
            else:
                try:
                    actual = sorted(scopes[k].index(ident(row)) for row in rows(replies[key]))
                except (TypeError, ValueError, KeyError):
                    summary['format_or_scope'] += 1
                    write_matrix(writer, k, name, kind, multiple, index, expected, [], 'format_or_scope', '')
                    continue
                status = 'pass' if actual == expected else 'mismatch'
                if ~key in commands:
                    negative = 'rejected' if ~key not in replies else 'nonempty' if rows(replies[~key]) else 'empty'
                    if status == 'pass':
                        status = 'paired' if negative == 'empty' else 'constant'
            summary[status] += 1
            write_matrix(writer, k, name, kind, multiple, index, expected, actual, status, negative)
    print(summary)


if __name__ == '__main__':
    try:
        run()
    except Exception as error:
        import traceback
        print('Stopped', type(error).__name__, 'lines',
              [frame.lineno for frame in traceback.extract_tb(error.__traceback__) if Path(frame.filename).name in ('filter_portal_matrix.py', 'filter_portal_boundaries.py')])
        sys.exit(1)
