import { expect, it } from 'vitest'
import * as compiler from 'vue/compiler-sfc'
import { shell } from '../../playgrounds/repl/src/playHot'

it('only considers the markup inside the same template for Vue HMR', () => {
  const code = '<script setup lang="ts">const n = 5</script><template><B24Button /></template><style>p{color:red}</style>'
  const key = shell(compiler, code)
  expect(key).toBeTruthy()
  expect(shell(compiler, code.replace('B24Button', 'B24Input'))).toBe(key)
  for (const other of [code.replace('5', '7'), code.replace('red', 'blue'), code.replace(' setup', ''), '<template><div>', '<template src="./other.html" />']) {
    expect(shell(compiler, other)).not.toBe(key)
  }
})
