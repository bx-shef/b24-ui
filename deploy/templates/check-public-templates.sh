#!/usr/bin/env bash
set -euo pipefail
revision=$1
checks=${PUBLIC_CHECKS:?Expected the checks from the template manifest}

check_site() {
  local entry=$1 site source url deadline response ready
  site=$(jq -er '.site' <<< "$entry")
  source=$(jq -er '.sha' <<< "$entry")
  deadline=$((SECONDS + 540))
  while ((SECONDS < deadline)); do
    if curl -fsS --max-time 8 "https://$site.templates.bx-shef.by/template-build.json" |
      jq -e --arg sha "$revision" --arg site "$site" --arg source "$source"         '.sha == $sha and .template == $site and .sourceSha == $source' >/dev/null; then
      ready=true
      while IFS= read -r url; do
        if ! response=$(curl --globoff --proto "=https" -sS --max-time 12 -o /dev/null -w '%{http_code}' -- "$url") ||
          [[ "$response" == 5?? || "$response" == 429 ]]; then
          ready=false
          break
        fi
        if [[ "$response" != 200 ]]; then
          echo "$site: $url returned HTTP $response" >&2
          return 1
        fi
      done < <(jq -r '.urls[]' <<< "$entry")
      if [[ "$ready" == true ]]; then
        echo "$site: expected revision and demo links verified"
        return 0
      fi
    fi
    if ((SECONDS + 15 < deadline)); then sleep 15; else break; fi
  done
  echo "$site: timed out waiting for expected build and source SHA" >&2
  return 1
}

jq -e 'type == "array" and length > 0' <<< "$checks" >/dev/null
pids=()
while IFS= read -r entry; do
  check_site "$entry" &
  pids+=("$!")
done < <(jq -c '.[]' <<< "$checks")
status=0
for pid in "${pids[@]}"; do
  wait "$pid" || status=1
done
exit "$status"
