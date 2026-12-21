import icons from '../runtime/dictionary/icons'
import { builtInIcons } from '../runtime/dictionary/built-in-icons'
import { fileTypeIcons } from '../runtime/dictionary/file-type-icons'

/**
 * Names (without the `i-` prefix) of the `bx24` icons the default dictionary uses, e.g.
 * `bx24-outline-check-l`. The dictionary also holds a few inline components, they are skipped.
 *
 * The module adds them to the `@nuxt/icon` client bundle and the Vue plugin registers just
 * these from the collection, so a component gets its own icons without a request.
 */
export function getDictionaryIcons(dictionary: Record<string, unknown> = icons): string[] {
  const names = new Set<string>()
  for (const value of Object.values(dictionary)) {
    if (typeof value === 'string' && value.startsWith('i-bx24-')) {
      names.add(value.slice(2))
    }
  }
  return [...names].sort()
}

export function getBundledIcons(): string[] {
  return [...new Set([
    ...getDictionaryIcons(),
    ...getDictionaryIcons(builtInIcons),
    ...getDictionaryIcons(fileTypeIcons)
  ])].sort()
}
