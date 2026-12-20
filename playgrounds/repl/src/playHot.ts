import type { Store } from '@vue/repl'
import { toRaw } from 'vue'

// Compare the SFC outside the template. A classic script may run module-level
// side effects, so it must keep the REPL's normal teardown and mount cycle.
export function shell(compiler: Pick<Store['compiler'], 'parse'>, code: string) {
  const { descriptor, errors } = compiler.parse(code)
  const block = descriptor.template
  if (errors.length || !block || block.src || block.lang || descriptor.script || descriptor.scriptSetup?.src || ('vapor' in descriptor && descriptor.vapor)) return
  return JSON.stringify([code.slice(0, block.loc.start.offset), code.slice(block.loc.end.offset)])
}

const refresh = `
  if (window.__playHot) {
    const runtime = window.__VUE_HMR_RUNTIME__
    const update = () => runtime.rerender('play-root', AppComponent.render)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      update()
      return
    }
    const changes = new MutationObserver(() => {})
    changes.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true })
    try {
      update()
      const seen = new Set()
      for (const record of changes.takeRecords()) {
        if (record.attributeName === 'data-play-node') continue
        const node = record.addedNodes[0] || record.target
        const el = node instanceof Element ? node : node.parentElement
        if (!el || el === document.body || !el.isConnected || seen.has(el)) continue
        seen.add(el)
        el.animate([{ outline: '2px solid var(--ui-color-accent-main-primary, #0075ed)', outlineOffset: '2px' },
          { outline: '2px solid transparent', outlineOffset: '4px' }], { duration: 540, delay: (seen.size - 1) * 80 })
        if (seen.size >= 6) break
      }
    } finally {
      changes.disconnect()
    }
    return
  }
  AppComponent.__hmrId = 'play-root'
`

// The iframe alone runs the module and owns its state. No postMessage channel
// for reading inputs or accepting a success signal from arbitrary preview code.
export function hotPreview(store: Store) {
  let previous: { proxy: object, key: string, js: string } | undefined
  let guarded: { proxy: object, code: string, key: string } | undefined
  let edit: { before: string, after: string } | undefined
  function compatible(before: string, after: string) {
    const key = shell(store.compiler, before)
    const runtime = store.getImportMap().imports?.vue
    return !!key && key === shell(store.compiler, after)
      && !!runtime && /\/vue(?:\.runtime)?\.esm-browser\.js$/.test(runtime)
      && !!previous && previous.js === store.activeFile.compiled.js
  }
  function arm(before: string, after: string) {
    edit = compatible(before, after) ? { before: store.activeFile.compiled.js, after } : undefined
  }
  function prepareUpdate(proxy: object, scripts: string[], modules: string[], ssr: boolean) {
    const file = store.files[store.mainFile]!
    const last = scripts.length - 1
    const marker = 'AppComponent.name = \'Repl\''
    // A second reactive evaluation of the same edit must not fall back to
    // a full mount, including after an iframe-side runtime error.
    const code = toRaw(file).code
    // Standalone styles can follow the entry module.
    const entry = modules.findIndex(mod => mod.startsWith('const __module__ = __modules__[' + JSON.stringify(store.mainFile) + ']'))
    const key = JSON.stringify([store.mainFile, entry, modules.filter((_, i) => i !== entry), file.compiled.css])
    const stale = 'Код изменён, предпросмотр сохранён. Обновите страницу для перезапуска с потерей ввода.'
    if (!edit && guarded?.proxy === proxy && guarded.code === code && guarded.key === key) {
      if (!previous || previous.js !== file.compiled.js) throw new Error(stale)
      scripts.splice(0, scripts.length, 'void 0')
      return
    }
    guarded = edit?.after === code ? { proxy, code, key } : undefined
    if (ssr || !scripts[last]?.includes(marker)) {
      const armed = edit
      previous = edit = undefined
      if (armed) throw new Error(stale)
      return
    }
    const js = file.compiled.js
    const armed = edit?.after === code
    const hot = entry >= 0 && edit && armed && previous?.proxy === proxy && previous.key === key
      && previous.js === edit.before && js !== previous.js && js.includes('__sfc__.render = render')
    edit = undefined
    if (armed && !hot) {
      previous = undefined
      throw new Error(stale)
    }
    previous = { proxy, key, js }
    scripts[last] = scripts[last]!.replace(marker, marker + refresh)
    if (!hot) {
      scripts[0] = 'window.__playHot = false;' + scripts[0]
      return
    }
    // Never silently unmount on an optimistic update. An unexpected runtime
    // failure leaves the mounted example intact until an explicit page reload.
    const bootstrap = `
      if (!window.__app__ || !window.__VUE_HMR_RUNTIME__?.rerender) {
        throw new Error('Нет горячего обновления. Для перезапуска с потерей ввода обновите страницу.')
      }
      window.__playHot = true
      window.__css__ = []
    `
    scripts.splice(0, last, bootstrap, modules[entry]!)
  }
  return { compatible, arm, prepareUpdate }
}
