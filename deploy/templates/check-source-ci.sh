#!/usr/bin/env bash
# Закреплённая ревизия шаблона (revision в docs/content/templates.yml) должна иметь зелёный CI
# в его репозитории: хотя бы одна проверка, все завершены, ни одной красной.
set -euo pipefail
repository=${REPOSITORY:?Expected owner/repo of the template}
sha=${SOURCE_SHA:?Expected the pinned template commit}
[[ $sha =~ ^[0-9a-f]{40}$ ]] || { echo "Not a full SHA: $sha" >&2; exit 1; }
runs=$(gh api -H 'Accept: application/vnd.github+json' "repos/$repository/commits/$sha/check-runs?per_page=100" \
  --jq '[.check_runs[] | {name, status, conclusion, url: .html_url}]')
echo "$runs" | jq -r '.[] | "\(.name): \(.status)/\(.conclusion // "-") \(.url)"'
echo "$runs" | jq -e '
  length > 0
  and all(.[]; .status == "completed" and (.conclusion | IN("success", "neutral", "skipped")))
' >/dev/null || { echo "CI of $repository@$sha is not green" >&2; exit 1; }
