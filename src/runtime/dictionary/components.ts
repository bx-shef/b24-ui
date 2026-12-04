import type { IconComponent } from '../types/icons'
import dictionary from './icons'
import { iconComponent } from '../utils/icon'

type Components = { [K in keyof typeof dictionary]: IconComponent }

/**
 * The default icons (`icons.ts`) as components, for `<Component :is>` and `h()`: a name becomes a
 * component rendering `B24Icon`, an inline icon stays as it is. The string itself never reaches `:is`.
 * Resolved on first read, so this module and `utils/icon.ts` can import each other.
 */
const icons = {} as Components

for (const key of Object.keys(dictionary) as (keyof typeof dictionary)[]) {
  Object.defineProperty(icons, key, {
    enumerable: true,
    get: () => {
      const value = dictionary[key]
      return typeof value === 'string' ? iconComponent(value) : value
    }
  })
}

export default icons
