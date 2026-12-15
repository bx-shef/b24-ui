#!/usr/bin/env bash
# Keep the project map usable from a fresh checkout without running the site.
set -euo pipefail
root=$(cd "$(dirname "$0")/../.." && pwd)

python3 - "$root" <<'PY'
import json
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlsplit

root = Path(sys.argv[1])
map_path = root / 'docs/project-map.md'
overview = map_path.read_text(encoding='utf-8')
scripts = json.loads((root / 'package.json').read_text(encoding='utf-8'))['scripts']
link_pattern = r'\[[^\]\n]+\]\(([^)\s]+)\)'
errors = []

for index in ('AGENTS.md', 'README.md'):
    source = root / index
    text = source.read_text(encoding='utf-8')
    if 'docs/project-map.md' not in re.findall(link_pattern, text):
        errors.append(f'{index}: missing link to docs/project-map.md')

for link in set(re.findall(link_pattern, overview)):
    target = urlsplit(link)
    if target.scheme or not target.path or target.path.startswith('/'):
        continue
    path = (map_path.parent / unquote(target.path)).resolve()
    if not path.is_relative_to(root) or not path.exists():
        errors.append(f'docs/project-map.md: invalid repository link {link}')

# The structure table lists local paths alongside public routes in code spans.
# Public routes are checked by the site smoke suite.
for row in (line for line in overview.splitlines() if line.startswith('|')):
    for entry in re.findall(r'`([\w./-]+)`', row):
        if entry.startswith('/') or '/' not in entry:
            continue
        path = (root / entry).resolve()
        if not path.is_relative_to(root) or not path.exists():
            errors.append(f'docs/project-map.md: missing project path {entry}')

for script in set(re.findall(r'\bpnpm run ([\w:-]+)', overview)):
    if script not in scripts:
        errors.append(f'docs/project-map.md: unknown package script {script}')

if errors:
    sys.exit('\n'.join(sorted(errors)))
print('Project map links, paths and package scripts are valid')
PY
