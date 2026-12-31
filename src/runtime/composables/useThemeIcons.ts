import { getCurrentInstance } from 'vue'
import dictionary from '../dictionary/components'
import { safeIcon } from '../utils'
import { useThemeConfig } from './useComponentProps'

/** Resolve scoped dictionary entries without ever passing a string to :is. */
export function useThemeIcons(): typeof dictionary {
  if (!getCurrentInstance()) return dictionary
  const config = useThemeConfig()
  return new Proxy(dictionary, {
    get(target, key) {
      const overrides = config.b24ui.icons
      if (Object.hasOwn(target, key) && overrides && Object.hasOwn(overrides, key)) {
        const icon = overrides[key]
        if (typeof icon === 'string' || typeof icon === 'function' || (icon && typeof icon === 'object')) {
          const resolved = safeIcon(icon)
          if (resolved) return resolved
        }
      }
      return Reflect.get(target, key)
    }
  })
}
