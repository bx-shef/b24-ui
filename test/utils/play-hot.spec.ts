import { expect, it } from 'vitest'
import * as compiler from 'vue/compiler-sfc'
import { hotPreview, shell } from '../../playgrounds/repl/src/playHot'

it('only considers the markup inside the same template for Vue HMR', () => {
  const code = '<script setup lang="ts">const n = 5</script><template><B24Button /></template><style>p{color:red}</style>'
  const key = shell(compiler, code)
  expect(key).toBeTruthy()
  expect(shell(compiler, code.replace('B24Button', 'B24Input'))).toBe(key)
  for (const other of [code.replace('5', '7'), code.replace('red', 'blue'), code.replace(' setup', ''), '<template><div>', '<template src="./other.html" />']) {
    expect(shell(compiler, other)).not.toBe(key)
  }
})

it('requires a dev runtime and stops before unmount if preview identity changes', () => {
  const before = '<template>До</template>'
  const after = '<template>После</template>'
  let vue = '/vue.esm-browser.prod.js'
  const file = { code: before, compiled: { js: 'old', css: '' } }
  const hot = hotPreview({ compiler, getImportMap: () => ({ imports: { vue } }), activeFile: file, mainFile: 'App.vue', files: { 'App.vue': file } } as unknown as Parameters<typeof hotPreview>[0])
  const mount = () => ['window.__app__.unmount()', 'AppComponent.name = \'Repl\'']
  const modules = ['const __module__ = __modules__["App.vue"]']
  hot.prepareUpdate({}, mount(), modules, false)
  expect(hot.compatible(before, after)).toBe(false)
  vue = '/vue.esm-browser.js'
  expect(hot.compatible(before, after)).toBe(true)
  hot.arm(before, after)
  file.code = after
  file.compiled.js = '__sfc__.render = render'
  const replaced = {}
  for (let i = 0; i < 2; i++) {
    expect(() => hot.prepareUpdate(replaced, mount(), modules, false)).toThrow('предпросмотр сохранён')
  }
})
