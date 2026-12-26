#!/usr/bin/env bash
set -euo pipefail
revision=$1

check_chat() {
  local site=$1 endpoint=$2 url config deadline
  url="https://$site.templates.bx-shef.by"
  deadline=$((SECONDS + 540))
  while ((SECONDS < deadline)); do
    if curl -fsS --max-time 8 "$url/template-build.json" | jq -e --arg sha "$revision" --arg site "$site" --arg run "$GITHUB_RUN_ID" '.runId == $run and .sha == $sha and .template == $site' >/dev/null \
      && config=$(curl -fsS --max-time 8 "$url/$endpoint" | jq -er 'if (.configured | type) == "boolean" then (.configured | tostring) else empty end'); then
      if [[ $config == false ]]; then
        echo "$site: AI provider is not configured on the deployed image" >&2
        return 1
      fi
      echo "$site: deployed revision and AI provider verified"
      return 0
    fi
    if ((SECONDS + 15 < deadline)); then sleep 15; else break; fi
  done
  echo "$site: timed out verifying the deployed revision or reading provider status" >&2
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
