import './main.css'
import type { App } from 'vue'
import { defineComponent, h } from 'vue'
import basePlugin from '@bxshefby/b24ui-nuxt/vue-plugin'
import { createMemoryHistory, createRouter } from 'vue-router'
import { addCollection, _api } from '@iconify/vue'
import { icons as bx24 } from '@bxshefby/icons-json'

const NuxtLink = defineComponent({
  name: 'NuxtLink',
  props: {
    to: [String, Object],
    href: String,
    target: String,
    rel: String,
    custom: Boolean
  },
  setup(props, { slots }) {
    const href = typeof props.to === 'string' ? props.to : (props.href ?? '#')
    return () => props.custom
      ? slots.default?.({ href, navigate: () => {}, isActive: false, isExactActive: false, route: {} })
      : h('a', { href, target: props.target, rel: props.rel }, slots.default?.())
  }
})

const componentModules = import.meta.glob('../../../src/runtime/components/**/*.vue', { eager: true }) as Record<string, { default: any }>

const components: Record<string, any> = {}
for (const [path, mod] of Object.entries(componentModules)) {
  const prefix = path.includes('/prose/') ? 'Prose' : 'B24'
  const name = `${prefix}${path.match(/([^/]+)\.vue$/)?.[1]}`
  components[name] = mod.default
}

// Иконки `i-bx24-…` рисует @iconify/vue: коллекция регистрируется один раз при установке плагина
let iconsReady = false

export function install(app: App) {
  if (!iconsReady) {
    // Unknown icon names must never be forwarded to the public Iconify API.
    _api.setFetch(async () => new Response(null, { status: 404 }))
    addCollection(bx24)
    iconsReady = true
  }
  app.use(createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: { render: () => null } }]
  }))
  app.component('NuxtLink', NuxtLink)
  app.use(basePlugin)
  for (const [name, component] of Object.entries(components)) {
    if (!app.component(name)) app.component(name, component)
  }
}

export default { install }

export * from '../../../src/runtime/composables'

export { useRoute, useRouter } from 'vue-router'
export * from '../../../src/runtime/utils/ai'
export * from '../../../src/runtime/utils/editor'
