import { computed } from 'vue'
// import colors from 'tailwindcss/colors'
// import { defineNuxtPlugin, useAppConfig, useNuxtApp, useHead } from '#imports'
import { defineNuxtPlugin, injectHead, useNuxtApp, useHead } from '#imports'
import type { ObjectPlugin } from 'nuxt/app'

/**
 * @see src/templates.ts -> getTemplates
 */
/*
const shades = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const

function getColor(color: keyof typeof colors, shade: typeof shades[number]): string {
  if (color in colors && typeof colors[color] === 'object' && shade in colors[color]) {
    return colors[color][shade] as string
  }
  return ''
}

function generateShades(key: string, value: string, prefix?: string) {
  const prefixStr = prefix ? `${prefix}-` : ''
  return `${shades.map(shade => `--ui-color-${key}-${shade}: var(--${prefixStr}color-${value === 'neutral' ? 'old-neutral' : value}-${shade}, ${getColor(value as keyof typeof colors, shade)});`).join('\n  ')}`
}
function generateColor(key: string, shade: number) {
  return `--ui-${key}: var(--ui-color-${key}-${shade});`
}
*/

/**
 * Annotated rather than inferred: `nuxt-module-build`'s declaration emit cannot
 * name `ObjectPlugin` through pnpm's hashed `nuxt@x.y.z_<peers>` path, and fails
 * the build with TS2883. The annotation makes the emitted `.d.ts` independent of
 * how the peer graph happens to resolve.
 */
const plugin: ObjectPlugin = defineNuxtPlugin(() => {
  // const appConfig = useAppConfig()
  const nuxtApp = useNuxtApp()

  const root = computed(() => {
    // const { base, ...colors } = appConfig.b24ui.colors
    // const prefix = (appConfig.b24ui as { prefix?: string }).prefix

    return `@layer theme {
  :root, :host {
    ${[].join('\n  ')}
  }
  :root, :host, .light {
    ${[].join('\n  ')}
  }
  .dark {
    ${[].join('\n  ')}
  }
}`
  })

  const meta = import.meta.client && !nuxtApp.payload.serverRendered
    ? document.querySelector<HTMLMetaElement>('meta[property="csp-nonce"]')
    : undefined
  const nonce = meta?.nonce || meta?.getAttribute('nonce')

  // NOTE: unhead v3 renamed the input type; `Parameters<typeof useHead>[0]` keeps this
  // assignable across the v2 (`UseHeadInput<Deprecated>`) and v3 (`ReactiveHead`) shapes.
  const headData: Parameters<typeof useHead>[0] = {
    style: [{
      textContent: root,
      tagPriority: 'critical',
      id: 'bitrix24-ui-colors',
      ...(nonce && { nonce })
    }]
  }

  // SPA mode
  if (import.meta.client && nuxtApp.isHydrating && !nuxtApp.payload.serverRendered) {
    if (typeof document !== 'undefined') {
      const style = document.createElement('style')
      if (nonce) style.setAttribute('nonce', nonce)
      style.textContent = root.value
      style.setAttribute('data-bitrix24-ui-colors', '')
      document.head.appendChild(style)

      // `hookOnce` is only available on unhead v2's `Hookable`. In v3 `hooks` is a `HookableCore`
      // that exposes `hook` only, so self-unhook to keep the once semantics across both versions.
      const head = injectHead()
      const unhook = head.hooks?.hook('dom:rendered', () => {
        style.remove()
        unhook?.()
      })
    }
  }

  useHead(headData)
})

export default plugin
