import { defineComponent, h, markRaw } from 'vue'
import type { IconComponent } from '../types/icons'
// Vue mode resolves this to `vue/components/Icon.vue` (@iconify/vue), Nuxt to `@nuxt/icon`
import B24Icon from '../components/Icon.vue'

const cache = new Map<string, IconComponent>()

/**
 * A component rendering `<B24Icon :name>` for an Iconify name, so a string icon can go anywhere
 * a component icon goes (`<Component :is>`, `h()`) without the string itself reaching `:is`.
 * One component per name, so re-renders don't remount the icon. Only call it with a name that
 * passed `isIconName` (`safeIcon` and `useComponentProps` do).
 *
 * A stateful component, not a functional one: a functional wrapper made SSR hydration of the
 * nodes after it fail in a real page (smoke fixture), though not in isolation.
 */
export function iconComponent(name: string): IconComponent {
  let component = cache.get(name)
  if (!component) {
    component = markRaw(defineComponent({
      name: 'B24IconName',
      inheritAttrs: false,
      setup(_, { attrs }) {
        return () => h(B24Icon, { ...attrs, name })
      }
    })) as unknown as IconComponent
    cache.set(name, component)
  }
  return component
}
