import { icons as bx24 } from '@bxshefby/icons-json'
import { getIcons } from '@iconify/utils'
import { addCollection } from '@iconify/vue'
import { builtInIcons } from '../../src/runtime/dictionary/built-in-icons'

export function registerBuiltInIcons() {
  const names = Object.values(builtInIcons).map(name => name.slice('i-bx24-'.length))
  addCollection(getIcons(bx24, names)!)
}
