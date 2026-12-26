#!/usr/bin/env bash
# Вершина main шаблона должна иметь зелёный CI
# в его репозитории: хотя бы одна проверка, все завершены, ни одной красной.
set -euo pipefail
repository=${REPOSITORY:?Expected owner/repo of the template}
sha=${SOURCE_SHA:?Expected the resolved main commit}
[[ $sha =~ ^[0-9a-f]{40}$ ]] || { echo "Not a full SHA: $sha" >&2; exit 1; }
[[ $repository =~ ^bx-shef/b24-ui-template-[a-z0-9-]+$ ]] || exit 1
# Require the actual push workflow, even when unrelated checks are green.
run=$(gh api "repos/$repository/actions/workflows/verify.yml/runs?branch=main&event=push&head_sha=$sha&per_page=1" |
  jq -er --arg sha "$sha" --arg repo "$repository" '.workflow_runs[0] |
    select(.head_sha == $sha and .head_branch == "main" and .event == "push" and .head_repository.full_name == $repo
      and .status == "completed" and .conclusion == "success") | .id') || {
  echo "Waiting for a successful main push verification of $repository@$sha" >&2
  exit 1
}
gh api "repos/$repository/actions/runs/$run/jobs?filter=latest&per_page=100" |
  jq -e --arg sha "$sha" 'any(.jobs[]; .name == "verify" and .head_sha == $sha and .conclusion == "success")' >/dev/null
runs=$(gh api --paginate -H 'Accept: application/vnd.github+json' "repos/$repository/commits/$sha/check-runs?per_page=100" \
  --jq '[.check_runs[] | {name, status, conclusion, url: .html_url}]')
echo "$runs" | jq -r '.[] | "\(.name): \(.status)/\(.conclusion // "-") \(.url)"'
echo "$runs" | jq -se 'add |
  any(.[]; .conclusion == "success")
  and all(.[]; .status == "completed" and (.conclusion | IN("success", "neutral", "skipped")))
' >/dev/null || { echo "CI of $repository@$sha is not green" >&2; exit 1; }
