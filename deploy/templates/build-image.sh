#!/usr/bin/env bash
set -euo pipefail

# Собирает и проверяет образ демо одного шаблона из его репозитория на проверенном коммите main.
# SITE, SOURCE_REPOSITORY, SOURCE_SHA — строка матрицы из docs/content/templates.yml
# (deploy/templates/sources.mjs). Образ остаётся локальным: публикует только workflow из main.
source_dir=${1:?Expected the canonical checkout directory}
site=${SITE:?Expected a template ID}
source_sha=${SOURCE_SHA:?Expected a template commit}
source_repository=${SOURCE_REPOSITORY:-bx-shef/b24-ui-template-$site}
[[ $source_repository == "bx-shef/b24-ui-template-$site" ]] || { echo "Unexpected repository $source_repository" >&2; exit 1; }
image="ghcr.io/$source_repository:run-$GITHUB_RUN_ID"
target=nuxt
case "$site" in
  chat|chat-vue|editor) target=chat ;;
  starter-vue|dashboard-vue) target=$site ;;
  *-vue) target=vue ;;
esac

if [[ $(git -C "$source_dir" rev-parse HEAD) != "$source_sha" ]]; then
  echo "Canonical checkout does not match $source_repository@$source_sha" >&2
  exit 1
fi

context=$(mktemp -d)
container=
cleanup() {
  if [[ -n $container ]]; then docker rm -fv "$container" >/dev/null || true; fi
  rm -rf "$context"
}
trap cleanup EXIT
git -C "$source_dir" archive "$source_sha" | tar -x -C "$context"
mkdir -p "$context/public"
jq -n --arg sourceRepository "$source_repository" '{
  template: env.SITE,
  repository: env.GITHUB_REPOSITORY,
  sha: env.GITHUB_SHA,
  sourceRepository: $sourceRepository,
  sourceSha: env.SOURCE_SHA,
  runId: env.GITHUB_RUN_ID,
  inputs: env.TEMPLATE_INPUTS,
  number: env.GITHUB_RUN_NUMBER,
  attempt: env.GITHUB_RUN_ATTEMPT,
  ga4: (env.TEMPLATES_GA4_ID // ""),
  metrika: (env.TEMPLATES_METRIKA_ID // "")
}' > "$context/template-build.json"
cp "$context/template-build.json" "$context/public/template-build.json"
cp -T --remove-destination -- deploy/templates/demo-notice.mjs "$context/.docker-demo-notice.mjs"

if [[ $target == chat ]]; then
  cp deploy/templates/chat-entry.mjs "$context/.docker-chat-entry.mjs"
fi

docker build --target "$target" --tag "$image" --file deploy/templates/Dockerfile \
  --label "org.opencontainers.image.source=https://github.com/$source_repository" \
  --label "org.opencontainers.image.revision=$source_sha" "$context"
# Older Compose installations keep the original command during image updates.
command=()
if [[ $site == chat ]]; then command=(node server/index.mjs); fi
container=$(docker run -d -p 127.0.0.1::3000 "$image" "${command[@]}")
address=$(docker port "$container" 3000/tcp)
url="http://$address"
curl -fsSL --retry 20 --retry-all-errors --retry-delay 1 "$url/" -o "$context/page.html"
grep -qi '<html' "$context/page.html"
check_notice() {
  grep -Fq 'не являются офертой' "$1" && grep -Fq "https://b24-ui.bx-shef.by/templates/#template-$site" "$1" || {
    echo "$site: missing demo notice or catalog link in ${1##*/}" >&2
    exit 1
  }
}
check_notice "$context/page.html"
# Nitro negotiates JSON for curl unless the client explicitly asks for HTML.
missing_status=$(curl -sS -H 'Accept: text/html' -w '%{http_code}' "$url/audit-missing-page" -o "$context/missing.html")
[[ $missing_status == 404 ]] || { echo "$site: expected HTML 404, got $missing_status" >&2; exit 1; }
check_notice "$context/missing.html"
curl -fsS "$url/template-build.json" -o "$context/served-build.json"
jq -e --arg sourceRepository "$source_repository" '
  .template == env.SITE and .repository == env.GITHUB_REPOSITORY and .sha == env.GITHUB_SHA
  and .sourceRepository == $sourceRepository and .sourceSha == env.SOURCE_SHA
  and .runId == env.GITHUB_RUN_ID
' "$context/served-build.json" >/dev/null || { echo 'template-build.json mismatch:' >&2; cat "$context/served-build.json" >&2; exit 1; }
if [[ $site == starter-vue || $site == dashboard-vue || $site == chat-vue ]]; then
  test "$(curl -sS -o /dev/null -w '%{http_code}' "$url/audit-missing-page")" = 404
  curl -fsSI "$url/favicon.ico" | grep -qi '^content-type: image/'
fi

if [[ $site == starter-vue || $site == dashboard-vue ]]; then
  curl -fsS "$url/mock-first" | grep -qi '<html'
  curl -fsSI "$url/llms.txt" | grep -qi '^content-type: text/plain; charset=utf-8'
fi

if [[ $site == starter-vue ]]; then
  for path in /mock-first /mock-first/; do
    test "$(curl -sS -o "$context/intake.html" -w '%{http_code}' "$url$path")" = 200
    check_notice "$context/intake.html"
    for tag in '<title>[^<]+' 'name="description" content="[^"]+'; do
      value=$(grep -Eo "$tag" "$context/intake.html")
      home_value=$(grep -Eo "$tag" "$context/page.html")
      test "$value" != "$home_value"
    done
    grep -Fq 'rel="canonical" href="https://starter-vue.templates.bx-shef.by/mock-first"' "$context/intake.html"
    grep -Fq 'property="og:url" content="https://starter-vue.templates.bx-shef.by/mock-first"' "$context/intake.html"
  done
  test "$(curl -sS -o /dev/null -w '%{http_code}' "$url/mock-first/index.html")" = 404
  curl -fsS "$url/llms-full.txt" -o "$context/served-llms.txt"
  cmp "$context/public/llms-full.txt" "$context/served-llms.txt"
  curl -fsSI "$url/llms-full.txt" | grep -qi '^content-type: text/plain; charset=utf-8'
fi

if [[ $site == dashboard-vue ]]; then
  test "$(curl -sS -o /dev/null -w '%{http_code}' "$url/Inbox")" = 200
  test "$(curl -sS -o /dev/null -w '%{http_code}' "$url/settings/audit-missing-page")" = 404
fi

if [[ $site == chat-vue ]]; then
  test "$(curl -sS -o /dev/null -w '%{http_code}' "$url/CHAT/audit-dialog")" = 200
fi

if [[ $site == landing ]]; then
  curl -fsSL "$url/offers?segment=existing" -o "$context/offers.html"
  grep -Fq 'Монтаж кухни со скидкой до 20%' "$context/offers.html"
  grep -Fq '320 BYN' "$context/offers.html"
fi

if [[ $site == chat || $site == chat-vue ]]; then
  # Exercise the guest session and database inside the image.
  curl -fsS "$url/api/chats" | jq -e 'type == "array" and length == 0' >/dev/null
fi

timeout 180s python3 deploy/templates/check-seo.py "$url" "$site"

image_id=$(docker image inspect --format '{{.Id}}' "$image")
build=$(jq -c '{template, repository, sha, sourceRepository, sourceSha, runId}' "$context/served-build.json")
echo "IMAGE $site $image_id $build"
if [[ -n ${GITHUB_STEP_SUMMARY:-} ]]; then
  printf '| %s | `%s` | `%s` | `%s` | ok |\n' "$site" "$source_sha" "$GITHUB_SHA" "$image_id" >> "$GITHUB_STEP_SUMMARY"
fi
