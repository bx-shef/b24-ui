#!/usr/bin/env bash
# Состояние стендов: ревизия демо против main шаблона, версия библиотеки, признаки настройки ИИ.
# Только чтение. Нужен gh (REST) и curl. Запуск: bash stand-status.sh
set -u
printf '%-14s %-9s %-9s %s\n' шаблон демо main итог
for id in starter starter-vue dashboard dashboard-vue docs landing saas chat chat-vue calendar editor; do
  demo=$(curl -s -m 10 "https://$id.templates.bx-shef.by/template-build.json" | python3 -c "import sys,json;print(json.load(sys.stdin).get('sourceSha','')[:7])" 2>/dev/null)
  main=$(gh api "repos/bx-shef/b24-ui-template-$id/commits/main" --jq '.sha[0:7]' 2>/dev/null)
  [ "$demo" = "$main" ] && r=совпадает || r=ОТСТАЁТ
  printf '%-14s %-9s %-9s %s\n' "$id" "${demo:-?}" "${main:-?}" "$r"
done
echo "npm @bxshefby/b24ui-nuxt: $(npm view @bxshefby/b24ui-nuxt version 2>/dev/null)"
echo "editor /api/provider: $(curl -s -m 10 https://editor.templates.bx-shef.by/api/provider | head -c 120)"
echo "chat /api/model: $(curl -s -m 10 https://chat.templates.bx-shef.by/api/model | python3 -c "import sys,json;d=json.load(sys.stdin);print('configured=',d.get('configured'))" 2>/dev/null)"
echo "chat-vue /api/provider: $(curl -s -m 10 https://chat-vue.templates.bx-shef.by/api/provider | python3 -c "import sys,json;d=json.load(sys.stdin);print('configured=',d.get('configured'))" 2>/dev/null)"
