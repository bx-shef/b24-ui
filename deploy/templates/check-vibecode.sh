#!/usr/bin/env bash
# Node 24, jq, curl, tar, git. Never send credentials or invoke deploy().
set -euo pipefail
site=${1:?template id}
work=$(mktemp -d)
pid=''
cleanup() {
  if [[ -n $pid ]]; then kill "$pid" 2>/dev/null || true; fi
  rm -rf "$work"
}
trap cleanup EXIT

scripts="$PWD/deploy/templates"
cd "$scripts"
node --input-type=module - "$site" > "$work/item.json" <<'NODE'
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
const text = readFileSync('../../docs/content/templates.yml', 'utf8')
const item = parse(text).items.find(entry => entry.id === process.argv[2])
if (!item || item.repository !== 'bx-shef/b24-ui-template-' + item.id) throw new Error('Unknown template')
console.log(JSON.stringify(item))
NODE

profile() { jq -er ".deploy.vibecode.$1" "$work/item.json"; }
sha=$(profile sha)
action=$(profile action)
[[ $action =~ ^bx-shef/b24-ui-template-starter@([a-f0-9]{40})$ ]]
pin=${BASH_REMATCH[1]}
[[ $sha =~ ^[a-f0-9]{40}$ && $(profile install) == 'npm ci' && $(profile build) == 'npm run build' ]]
[[ $(profile port) == 3000 && $(profile archiveRoot) == . ]]
cd "$work"
git clone -q --depth 1 --branch main "https://github.com/$(jq -r .repository item.json).git" app
actual=$(git -C app rev-parse HEAD)
if [[ $actual != "$sha" ]]; then
  echo "$site main@$actual differs from profile @$sha. Refresh the profile." >&2
  exit 1
fi
git init -q action
git -C action fetch -q --depth 1 "https://github.com/${action%@*}.git" "$pin"
git -C action checkout -q FETCH_HEAD
mkdir bundle
cd app
if [[ ! -e vibecode.json ]]; then echo '{}' > vibecode.json; fi
jq --argjson catalog "$(profile catalog)" '.catalog = $catalog' vibecode.json > ../config.json
mv ../config.json vibecode.json
git add -f vibecode.json
git -c user.name=CI -c user.email=ci@example.invalid commit -qm 'test: local catalog profile' --allow-empty
npm ci
npm run build
if [[ $(profile catalog.directory) == vibe-dist ]]; then
  bash "$scripts/prepare-vibecode.sh"
fi
node --input-type=module <<'NODE'
import { writeFileSync } from 'node:fs'
import { pack } from '../action/scripts/vibecode.mjs'
const { archive } = pack(process.cwd(), 'catalog')
writeFileSync('../bundle.tgz', archive)
NODE
cd ../bundle
tar -xzf ../bundle.tgz
export PORT=3000 HOST=127.0.0.1 CHAT_DATA_DIR="$work/data"
if [[ $(profile catalog.runtime) == static ]]; then
  test -s index.html
  node ../app/node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 3000 --strictPort --outDir . &
else
  [[ $(profile catalog.start) == 'node server/index.mjs' ]]
  node server/index.mjs &
fi
pid=$!
mapfile -t paths < <(jq -r '.deploy.vibecode | .catalog.healthPath, .checks[]' "$work/item.json")
for path in "${paths[@]}"; do
  curl -fsS --retry 10 --retry-connrefused --retry-delay 1 --max-time 15 "http://127.0.0.1:3000$path" > "$work/body"
  kill -0 "$pid"
  if [[ $path == /api/* ]]; then
    jq -e 'type == "object"' "$work/body" >/dev/null
  else
    grep -qi '<html' "$work/body"
  fi
  if [[ $(profile catalog.runtime) == static && $path != / ]]; then
    timeout 45 google-chrome --headless --no-sandbox --disable-gpu --user-data-dir="$work/chrome" \
      --virtual-time-budget=8000 --dump-dom "http://127.0.0.1:3000$path" > "$work/dom"
    grep -Fq "$(profile routeText)" "$work/dom"
  fi
done
echo "| $site | $sha | $(profile catalog.runtime) | OK | — |" >> "${GITHUB_STEP_SUMMARY:-/dev/stdout}"
