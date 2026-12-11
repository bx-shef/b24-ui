import { afterEach, describe, it, expect, vi } from 'vitest'
import { createApp, h } from 'vue'
import head from '../../src/runtime/vue/plugins/head'

/**
 * The head plugin of the Vue build has to hand the renderer a server `unhead` instance during SSR:
 * the client one does not collect tags for `renderSSRHead`. `import.meta.env.SSR` is read at call
 * time, so `stubEnv` switches both paths in one process.
 */
describe('head plugin of the Vue build', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  function install() {
    const app = createApp({ render: () => h('div') })
    app.use(head)
    return app._context.provides.usehead as { ssr: boolean }
  }

  it('creates a client head in the browser', () => {
    expect(install().ssr).toBe(false)
  })

  it('creates a server head during SSR', () => {
    vi.stubEnv('SSR', true)
    expect(install().ssr).toBe(true)
  })
})
