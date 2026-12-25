import { icons as bx24 } from '@bxshefby/icons-json'
import { getIcons } from '@iconify/utils'
import { addCollection } from '@iconify/vue'
import { builtInIcons } from '../../src/runtime/dictionary/built-in-icons'

export function registerBuiltInIcons(...extra: string[]) {
  const names = [...Object.values(builtInIcons), ...extra].map(name => name.slice('i-bx24-'.length))
  addCollection(getIcons(bx24, names)!)
}
