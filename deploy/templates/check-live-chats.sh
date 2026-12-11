#!/usr/bin/env bash
set -euo pipefail
revision=$1

check_chat() {
  local site=$1 endpoint=$2 url
  url="https://$site.templates.bx-shef.by"
  for ((attempt = 1; attempt <= 32; attempt++)); do
    if curl -fsS --max-time 8 "$url/template-build.json" | jq -e --arg sha "$revision" '.sha == $sha' >/dev/null; then
      curl -fsS --max-time 8 "$url/$endpoint" | jq -e '.configured == true' >/dev/null || {
        echo "$site: AI provider is not configured on the deployed image" >&2
        return 1
      }
      echo "$site: deployed revision and AI provider verified"
      return 0
    fi
    sleep 15
  done
  echo "$site: deployed revision did not become public" >&2
  return 1
}

check_chat chat api/model &
chat_pid=$!
check_chat chat-vue api/provider &
vue_pid=$!
status=0
wait "$chat_pid" || status=1
wait "$vue_pid" || status=1
exit "$status"
