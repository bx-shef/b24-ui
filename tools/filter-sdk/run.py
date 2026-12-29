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
result = subprocess.run(
    ['node', '--import', 'tsx', 'smoke.mjs'],
    cwd=Path(__file__).resolve().parent,
    input=json.dumps(dict(url=url, ids=ids)).encode(),
    stdout=subprocess.DEVNULL,
    stderr=subprocess.DEVNULL,
    timeout=120,
)
labels = ['pass', 'unknown', 'invalid', 'unavailable', 'network', 'forbidden', 'rateLimit', 'server', 'result', 'input']
print('SDK', labels[result.returncode] if 0 <= result.returncode < len(labels) else 'failed')
sys.exit(result.returncode)
