#!/usr/bin/env bash
# Run as bitrix on the proxy host. Writes the DeepSeek settings of the demo into the env files of
# Chat, Chat Vue and Editor and recreates their containers. The key is typed hidden on the terminal:
# it is never an argument, never printed and never leaves the env files (mode 600).
#   configure-ai.sh [--model deepseek-flash] [--public | --no-public] [--partykit-host rooms.example.org] [--key-stdin]
# --public       CHAT_PUBLIC_ACCESS=1: visitors get answers without an access code, within the limits.
# --no-public    CHAT_PUBLIC_ACCESS=0: the access code is required again.
#                Without either flag the current CHAT_PUBLIC_ACCESS and CHAT_MODEL of chat.env are kept,
#                so rotating the key with a plain rerun does not close or reset the demo.
# --key-stdin    read the key from standard input instead of the terminal (tests and automation only).
# --partykit-host  NUXT_PUBLIC_PARTYKIT_HOST for Editor (a host without scheme and path, with WSS).
set +x
set -Eeuo pipefail
umask 077
dir=${B24_TEMPLATES_DIR:-/home/bitrix/b24-ui-templates}
proxy_conf=${B24_PROXY_CONF:-/home/bitrix/b24-proxy/conf.d/b24-ui-templates.conf}
base=https://api.deepseek.com
model= public= party= key_stdin=
while (($#)); do
  case $1 in
    --model) model=${2:?--model needs a name}; shift 2 ;;
    --public) public=1; shift ;;
    --no-public) public=0; shift ;;
    --key-stdin) key_stdin=1; shift ;;
    --partykit-host) party=${2:?--partykit-host needs a host}; shift 2 ;;
    *) echo "Unknown argument: $1" >&2; exit 2 ;;
  esac
done
[[ -z $model || $model =~ ^[A-Za-z0-9._-]+$ ]] || { echo 'Bad model name' >&2; exit 2; }
[[ -z $party || $party =~ ^[a-z0-9.-]+(:[0-9]+)?$ ]] || { echo 'PartyKit host: no scheme, no path' >&2; exit 2; }
cd "$dir"
exec 9>.install.lock
flock -n 9 || { echo 'Another template deployment is running' >&2; exit 1; }
for site in chat chat-vue editor; do test -f "$site.env" || { echo "Missing $dir/$site.env: run install-server.sh first" >&2; exit 1; }; done

# Let Compose handle quoting, comments and interpolation for its own env_file format.
# Only nonsecret settings and a boolean per service leave jq.
settings=$(docker compose -p b24-ui-templates -f compose.yml config --format json 2>/dev/null | jq -ce '
  .services | {
    public: .chat.environment.CHAT_PUBLIC_ACCESS,
    provider: .chat.environment.CHAT_PROVIDER,
    model: .chat.environment.CHAT_MODEL,
    privateReady: all(.chat, ."chat-vue", .editor;
      ((.environment.CHAT_OPERATOR_TOKEN // "") | test("[^[:space:]]")))
  }') || { echo 'Cannot read effective demo settings' >&2; exit 1; }
if [[ -z $public ]]; then
  [[ $(jq -r '.public' <<< "$settings") =~ ^(1|true|yes)$ ]] && public=1 || public=0
fi
if [[ -z $model ]]; then
  model=deepseek-flash
  current_model=$(jq -r '.model // ""' <<< "$settings")
  [[ $(jq -r '.provider' <<< "$settings") == deepseek && $current_model =~ ^[A-Za-z0-9._-]+$ ]] && model=$current_model
fi
echo "Model: $model; public access: $([[ $public == 1 ]] && echo on || echo off)" >&2

# Лимит на посетителя считается по X-Forwarded-For: без перезаписи заголовка прокси клиент подставит любой адрес.
if [[ $public == 1 ]]; then
  # install-server.sh writes one HTTPS server per demo in this format.
  for site in chat chat-vue editor; do
    awk -v host="$site.templates.bx-shef.by;" '
      /^server \{/ { tls = target = location = header = 0 }
      $1 == "listen" && $2 == "443" && $3 == "ssl;" { tls = 1 }
      $1 == "server_name" && $2 == host { target = 1 }
      /^  location \/ \{/ { location = 1 }
      location && $1 == "proxy_set_header" && $2 == "X-Forwarded-For" && $3 == "$remote_addr;" { header = 1 }
      /^  }/ { location = 0 }
      /^}/ && tls && target && header { found++ }
      END { exit found != 1 }
    ' "$proxy_conf" || { echo "Check active X-Forwarded-For configuration for $site before opening the demo" >&2; exit 1; }
  done
elif ! jq -e '.privateReady' <<< "$settings" >/dev/null; then
  echo 'Set CHAT_OPERATOR_TOKEN for each demo before selecting private mode' >&2
  exit 1
fi

if [[ -n $key_stdin ]]; then read -r key || true; else read -rsp 'DeepSeek API key (hidden): ' key </dev/tty; echo >&2; fi
[[ $key =~ ^[A-Za-z0-9._-]{16,256}$ ]] || { echo 'The key does not look like an API key' >&2; exit 2; }

# The key goes to curl through stdin config, not through the argument list.
models=$(printf 'header = "Authorization: Bearer %s"\n' "$key" | curl -q -fsS --max-time 20 -K - "$base/models") ||
  { echo 'DeepSeek rejected the key or the models list is unreachable (HTTP error above)' >&2; exit 1; }
printf '%s' "$models" | jq -e --arg m "$model" '.data | map(.id) | index($m) != null' >/dev/null || {
  echo "Model $model is not in the account list. Available:" >&2
  printf '%s' "$models" | jq -r '.data[].id' >&2
  exit 1
}

tmps=()
trap 'rm -f ${tmps[@]+"${tmps[@]}"}' EXIT
set_env() { # file KEY=value ...: replace the listed keys (and the old endpoint/model list), keep every other line
  local file=$1 tmp pattern=; shift
  # An old CHAT_BASE_URL would win over the DeepSeek address and receive the new key.
  for name in CHAT_BASE_URL CHAT_MODELS "${@%%=*}"; do pattern+="${pattern:+|}$name"; done
  tmp=$(mktemp "$file.XXXXXX")
  tmps+=("$tmp")
  { grep -Ev "^[[:space:]]*(export[[:space:]]+)?(${pattern})[[:space:]]*([=:]|#|$)" "$file" || true; printf '%s\n' "$@"; } > "$tmp"
  chmod 600 "$tmp"
  mv "$tmp" "$file"
}
for site in chat chat-vue editor; do
  pairs=("CHAT_PROVIDER=deepseek" "CHAT_MODEL=$model" "CHAT_API_KEY=$key" "CHAT_PUBLIC_ACCESS=$public")
  [[ $site == editor && -n $party ]] && pairs+=("NUXT_PUBLIC_PARTYKIT_HOST=$party")
  set_env "$site.env" "${pairs[@]}"
done
unset key models
docker compose -p b24-ui-templates -f compose.yml up -d --force-recreate chat chat-vue editor

failed=0
check() { # site path jq-filter: wait up to a minute for the answer to satisfy the filter
  local domain=$1.templates.bx-shef.by
  for ((attempt = 0; attempt < ${B24_CHECK_TRIES:-30}; attempt++)); do
    curl -fsS --max-time 10 --resolve "$domain:443:127.0.0.1" "https://$domain$2" 2>/dev/null | jq -e "$3" >/dev/null && { echo "OK $domain$2"; return; }
    sleep "${B24_CHECK_DELAY:-2}"
  done
  echo "FAIL $domain$2 (expected $3). The stand may still run an older image revision: pull the revision with the open-access code first." >&2
  failed=1
}
if [[ $public == 1 ]]; then
  check chat /api/model '.configured == true and .requiresToken == false'
  check chat-vue /api/provider '.configured == true and .publicAccess == true'
  check editor /api/provider '.enabled == true and .requiresToken == false'
else
  check chat /api/model '.configured == true and .requiresToken == true'
  check chat-vue /api/provider '.configured == true and .publicAccess == false'
  check editor /api/provider '.enabled == true and .requiresToken == true'
fi
((failed == 0)) || { echo 'Some checks failed; env files are already updated, rerun after fixing.' >&2; exit 1; }
echo 'Settings applied. Ask for a real answer in each demo to finish the check (the key is only in the env files).'
