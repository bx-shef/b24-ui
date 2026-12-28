#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { contrastResult } from './test/smoke/playground-air.mjs'
for (const [theme, success, alert] of [
  ['light', 2.066697833346955, 3.1170601926617874],
  ['dark', 2.872023640052666, 3.6559068963660084]
]) {
  for (const [id, ratio] of Object.entries({ success, alert })) {
    const sample = { id, white: true, hasFill: true, ratio }
    assert.match(contrastResult(theme, sample), /below 4\.5:1/)
    assert.doesNotMatch(contrastResult(theme, { ...sample, ratio: 4.6 }), /below/)
    for (const change of [{ ratio: ratio - 0.0001 }, { ratio: NaN }, { white: false }, { hasFill: false }]) {
      assert.throws(() => contrastResult(theme, { ...sample, ...change }))
    }
  }
  assert.throws(() => contrastResult(theme, { id: 'secondary', ratio: 4.49 }))
  assert.doesNotThrow(() => contrastResult(theme, { id: 'secondary', ratio: 4.5 }))
}
JS
