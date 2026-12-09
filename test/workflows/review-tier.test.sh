#!/usr/bin/env bash
# Review-tier rules (tools/review-tier.rules) agree with their case table, and a
# case table with a wrong level goes red. Also `pnpm run test:workflows`.
set -uo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
RULES="$ROOT/tools/review-tier.rules"
pass=0
fail=0

ok() { echo "  ok   $1"; pass=$((pass + 1)); }
bad() { echo "  FAIL $1"; fail=$((fail + 1)); }

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

if out=$(bash "$ROOT/tools/review-tier.sh" --self-test 2>&1); then
  ok 'rules match the case table'
else
  bad "self-test: $out"
fi

# A case table with the first level-2 case flipped to 0 must be rejected.
awk '!done && /^case 2 / { sub(/^case 2 /, "case 0 "); done = 1 } { print }' "$RULES" > "$tmp/broken.rules"
if cmp -s "$RULES" "$tmp/broken.rules"; then
  bad 'no level-2 case to flip'
elif REVIEW_TIER_RULES="$tmp/broken.rules" bash "$ROOT/tools/review-tier.sh" --self-test >/dev/null 2>&1; then
  bad 'a wrong case level is accepted'
else
  ok 'a wrong case level is rejected'
fi

echo "$pass passed, $fail failed"
[ "$fail" -eq 0 ]
