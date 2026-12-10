#!/usr/bin/env bash
# Локальный стенд: заглушка провайдера (4659) + Chat (4651) + Chat Vue (4652), сборка из исходников origin/main.
# Ненастроенные копии (как в публичном демо): Chat (4653), Chat Vue (4654). PID — в run/*.pid.
set -euo pipefail
W="$(cd "$(dirname "$0")/.." && pwd)"
export PATH="$W/tools/node_modules/.bin:$PATH"
mkdir -p "$W/run"
start() { name=$1; shift; ( "$@" > "$W/run/$name.log" 2>&1 & echo $! > "$W/run/$name.pid" ); }
start fake node "$W/scripts/fake-provider.mjs"
common=(CHAT_PROVIDER=compatible CHAT_MODEL=stub-model-a CHAT_MODELS=stub-model-b CHAT_API_KEY=stub-key CHAT_OPERATOR_TOKEN=local-operator HOST=127.0.0.1)
cd "$W/build/chat"
start chat env "${common[@]}" CHAT_BASE_URL=http://127.0.0.1:4659/chat/v1 CHAT_DATA_DIR="$W/run/chat-data" PORT=4651 node .output/server/index.mjs
start chat-bare env HOST=127.0.0.1 CHAT_DATA_DIR="$W/run/chat-bare-data" PORT=4653 node .output/server/index.mjs
cd "$W/build/chat-vue"
start chat-vue env "${common[@]}" CHAT_BASE_URL=http://127.0.0.1:4659/chat-vue/v1 CHAT_DATA_DIR="$W/run/chat-vue-data" PORT=4652 node .output/server/index.mjs
start chat-vue-bare env HOST=127.0.0.1 CHAT_DATA_DIR="$W/run/chat-vue-bare-data" PORT=4654 node .output/server/index.mjs
