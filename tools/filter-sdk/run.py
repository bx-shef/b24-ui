"""Run smoke.mjs without putting credentials in process arguments or logs."""
import getpass
import json
import subprocess
import sys
from pathlib import Path

if not sys.stdin.isatty():
    sys.exit('Interactive terminal required')
ids = sorted(map(int, json.loads(Path('created.json').read_text('utf8'))['2'].values()))
url = getpass.getpass('Test webhook URL: ')
script = 'smoke.mjs'
data = dict(url=url, ids=ids)
if '--editors' in sys.argv:
    from editors import editor_cases
    script = 'editors.mjs'
    try:
        data['cases'] = editor_cases(url, ids)
    except Exception:
        sys.exit('SDK fixture unavailable')
result = subprocess.run(
    ['node', '--import', 'tsx', script],
    cwd=Path(__file__).resolve().parent,
    input=json.dumps(data).encode(),
    stdout=subprocess.DEVNULL,
    stderr=subprocess.DEVNULL,
    timeout=120,
)
labels = ['pass', 'unknown', 'invalid', 'unavailable', 'network', 'forbidden', 'rateLimit', 'server', 'result', 'input']
print('SDK', labels[result.returncode] if 0 <= result.returncode < len(labels) else 'failed')
sys.exit(result.returncode)
