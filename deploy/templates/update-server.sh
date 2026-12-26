#!/usr/bin/env bash
# Run as bitrix on the proxy host with the staging image tag as argument.
set -Eeuo pipefail
revision=${1:-}
[[ $revision =~ ^([a-f0-9]{40}|run-[0-9]+)$ ]] || { echo 'Expected run-<runId> or a legacy build SHA' >&2; exit 2; }
cd /home/bitrix/b24-ui-templates
exec 9>.install.lock
flock -n 9 || { echo 'Another template deployment is running' >&2; exit 1; }
compose=(docker compose -p b24-ui-templates -f compose.yml)
sites=(starter starter-vue dashboard dashboard-vue docs landing saas chat calendar editor chat-vue)
declare -A expected
# Fetch and verify every target before recreating the first container.
for site in "${sites[@]}"; do
  image="ghcr.io/bx-shef/b24-ui-template-$site"
  [[ "$("${compose[@]}" config --images "$site")" == "$image:staging" ]] || {
    echo "Unexpected Compose image for $site" >&2; exit 1;
  }
  docker pull "$image:$revision" >/dev/null
  docker pull "$image:staging" >/dev/null
  expected[$site]=$(docker image inspect --format '{{.Id}}' "$image:$revision")
  [[ $(docker image inspect --format '{{.Id}}' "$image:staging") == "${expected[$site]}" ]] || {
    echo "$site: staging tag differs from $revision" >&2; exit 1;
  }
done
"${compose[@]}" up -d --pull never "${sites[@]}"
for site in "${sites[@]}"; do
  domain="$site.templates.bx-shef.by"
  container=$("${compose[@]}" ps -q "$site")
  [[ $(docker inspect --format '{{.State.Running}} {{.Image}}' "$container") == "true ${expected[$site]}" ]]
  curl -fsSL --max-time 10 --retry 10 --retry-all-errors --retry-delay 2 \
    --resolve "$domain:443:127.0.0.1" "https://$domain/" -o /dev/null
  if [[ $site == chat || $site == chat-vue ]]; then
    curl -fsSL --max-time 10 --resolve "$domain:443:127.0.0.1" \
      "https://$domain/api/chats" | jq -e 'type == "array"' >/dev/null
  fi
  echo "OK $site $revision"
done
domain=landing.templates.bx-shef.by
page=$(curl -fsSL --max-time 15 --resolve "$domain:443:127.0.0.1" "https://$domain/offers")
[[ "$page" == *'Монтаж кухни со скидкой до 20%'* ]] || { echo 'Landing /offers content mismatch' >&2; exit 1; }
echo 'OK /offers'
