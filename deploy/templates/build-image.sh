#!/usr/bin/env bash
set -euo pipefail

source_dir=${1:?Expected the canonical checkout directory}
site=${SITE:?Expected a template ID}
source_sha=${SOURCE_SHA:?Expected a template commit}
source_repository="bx-shef/b24-ui-template-$site"
image="ghcr.io/$source_repository:$GITHUB_SHA"
target=nuxt
case "$site" in
  chat|chat-vue|editor) target=chat ;;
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
  number: env.GITHUB_RUN_NUMBER,
  attempt: env.GITHUB_RUN_ATTEMPT,
  ga4: (env.TEMPLATES_GA4_ID // ""),
  metrika: (env.TEMPLATES_METRIKA_ID // "")
}' > "$context/template-build.json"
cp "$context/template-build.json" "$context/public/template-build.json"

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
curl -fsS "$url/template-build.json" | jq -e --arg sourceRepository "$source_repository" '
  .template == env.SITE and .repository == env.GITHUB_REPOSITORY and .sha == env.GITHUB_SHA
  and .sourceRepository == $sourceRepository and .sourceSha == env.SOURCE_SHA
' >/dev/null
if [[ $site == landing ]]; then
  curl -fsSL "$url/offers?segment=existing" -o "$context/offers.html"
  grep -Fq 'Монтаж кухни со скидкой до 20%' "$context/offers.html"
  grep -Fq '320 BYN' "$context/offers.html"
fi

if [[ $site == chat || $site == chat-vue ]]; then
  # Exercise the guest session and database inside the image.
  curl -fsS "$url/api/chats" | jq -e 'type == "array" and length == 0' >/dev/null
fi
