#!/usr/bin/env bash
# Run as bitrix on the proxy host. Writes the DeepSeek settings of the demo into the env files of
# Chat, Chat Vue and Editor and recreates their containers. The key is typed hidden on the terminal:
# it is never an argument, never printed and never leaves the env files (mode 600).
#   configure-ai.sh [--model deepseek-flash] [--public] [--partykit-host rooms.example.org]
# --public       CHAT_PUBLIC_ACCESS=1: visitors get answers without an access code, within the limits.
# --partykit-host  NUXT_PUBLIC_PARTYKIT_HOST for Editor (a host without scheme and path, with WSS).
set -Eeuo pipefail
umask 077
dir=${B24_TEMPLATES_DIR:-/home/bitrix/b24-ui-templates}
proxy_conf=${B24_PROXY_CONF:-/home/bitrix/b24-proxy/conf.d/b24-ui-templates.conf}
base=https://api.deepseek.com
model=deepseek-flash public= party=
while (($#)); do
  case $1 in
    --model) model=${2:?--model needs a name}; shift 2 ;;
    --public) public=1; shift ;;
    --partykit-host) party=${2:?--partykit-host needs a host}; shift 2 ;;
    *) echo "Unknown argument: $1" >&2; exit 2 ;;
  esac
done
[[ $model =~ ^[A-Za-z0-9._-]+$ ]] || { echo 'Bad model name' >&2; exit 2; }
[[ -z $party || $party =~ ^[a-z0-9.-]+(:[0-9]+)?$ ]] || { echo 'PartyKit host: no scheme, no path' >&2; exit 2; }
# Лимит на посетителя считается по X-Forwarded-For: без перезаписи заголовка прокси клиент подставит любой адрес.
if [[ -n $public ]]; then
  grep -Fq 'proxy_set_header X-Forwarded-For $remote_addr;' "$proxy_conf" 2>/dev/null || {
    echo "$proxy_conf does not overwrite X-Forwarded-For. Rerun install-server.sh (with the owner's go-ahead), then --public." >&2
    exit 1
  }
fi
cd "$dir"
exec 9>.install.lock
flock -n 9 || { echo 'Another template deployment is running' >&2; exit 1; }
for site in chat chat-vue editor; do test -f "$site.env" || { echo "Missing $dir/$site.env: run install-server.sh first" >&2; exit 1; }; done

read -rsp 'DeepSeek API key (hidden): ' key </dev/tty; echo >&2
[[ $key =~ ^[A-Za-z0-9._-]{16,256}$ ]] || { echo 'The key does not look like an API key' >&2; exit 2; }

# The key goes to curl through stdin config, not through the argument list.
models=$(printf 'header = "Authorization: Bearer %s"\n' "$key" | curl -fsS --max-time 20 -K - "$base/models") ||
  { echo 'DeepSeek rejected the key or the models list is unreachable (HTTP error above)' >&2; exit 1; }
printf '%s' "$models" | jq -e --arg m "$model" '.data | map(.id) | index($m) != null' >/dev/null || {
  echo "Model $model is not in the account list. Available:" >&2
  printf '%s' "$models" | jq -r '.data[].id' >&2
  exit 1
}

set_env() { # file KEY=value ...: replace the listed keys (and the old endpoint/model list), keep every other line
  local file=$1 tmp pattern=; shift
  # An old CHAT_BASE_URL would win over the DeepSeek address and receive the new key.
  for name in CHAT_BASE_URL CHAT_MODELS "${@%%=*}"; do pattern+="${pattern:+|}$name"; done
  tmp=$(mktemp "$file.XXXXXX")
  { grep -Ev "^[[:space:]]*(export[[:space:]]+)?(${pattern})=" "$file" || true; printf '%s\n' "$@"; } > "$tmp"
  chmod 600 "$tmp"
  mv "$tmp" "$file"
}
for site in chat chat-vue editor; do
  pairs=("CHAT_PROVIDER=deepseek" "CHAT_MODEL=$model" "CHAT_API_KEY=$key" "CHAT_PUBLIC_ACCESS=${public:-0}")
  [[ $site == editor && -n $party ]] && pairs+=("NUXT_PUBLIC_PARTYKIT_HOST=$party")
  set_env "$site.env" "${pairs[@]}"
done
unset key models
docker compose -p b24-ui-templates -f compose.yml up -d --force-recreate chat chat-vue editor

check() { # site path jq-filter
  local domain=$1.templates.bx-shef.by
  for _ in {1..30}; do
    curl -fsS --max-time 10 --resolve "$domain:443:127.0.0.1" "https://$domain$2" 2>/dev/null | jq -e "$3" >/dev/null && { echo "OK $domain$2"; return; }
    sleep 2
  done
  echo "FAIL $domain$2" >&2; return 1
}
check chat /api/model '.configured == true and .requiresToken == '"$([[ -n $public ]] && echo false || echo true)"
check chat-vue /api/provider '.configured == true'
check editor /api/provider '.enabled == true'
echo 'Settings applied. Ask for a real answer in each demo to finish the check (the key is only in the env files).'
