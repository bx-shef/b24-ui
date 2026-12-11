import { afterEach, describe, it, expect, vi } from 'vitest'
import { createApp, h } from 'vue'
import { useNuxtApp, useRuntimeHook } from '../../src/runtime/vue/stubs/base'

/**
 * `useRuntimeHook` of the Vue build registers on a hook table shared by every app, and an SSR request has no
 * scope to dispose it, so each render would leave a callback behind.
 *
 * `import.meta.env.SSR` is read at call time, so `stubEnv` switches both paths in one process.
 */
describe('useRuntimeHook in the Vue build', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('registers the hook in the browser', async () => {
    const fn = vi.fn()
    const app = createApp({ setup() {
      useRuntimeHook('test:browser', fn)
      return () => h('div')
    } })
    app.mount(document.createElement('div'))

    await useNuxtApp().hooks.callHook('test:browser')
    expect(fn).toHaveBeenCalledTimes(1)
    app.unmount()
  })

  it('does not register the hook during SSR', async () => {
    vi.stubEnv('SSR', true)
    const fn = vi.fn()
    const app = createApp({ setup() {
      useRuntimeHook('test:server', fn)
      return () => h('div')
    } })
    app.mount(document.createElement('div'))

    await useNuxtApp().hooks.callHook('test:server')
    expect(fn).not.toHaveBeenCalled()
    app.unmount()
  })
})
