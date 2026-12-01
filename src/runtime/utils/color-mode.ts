/**
 * Whether `el` already carries the classes of a color mode (bx-shef/b24-ui#193).
 *
 * VueUse `useColorMode` rewrites the class list on every call of its handler — on creation
 * (immediate watcher) and once more on mount, for each `useColorMode()` instance — and with
 * `disableTransition` (the default) each rewrite injects a style and reads `getComputedStyle`,
 * forcing a style recalculation of the whole document. On a large page (≈38k elements) that was
 * seconds of main-thread time on a mobile CPU, although the class was already set by SSR and
 * nothing changed. The handler is skipped exactly when VueUse itself would change nothing: every
 * class of `value` is present and no class of the other modes is.
 *
 * @param el - element the color mode is written to (`<html>`)
 * @param value - classes of the target mode, space separated (`modes[mode] ?? mode`)
 * @param modeValues - classes of all modes (`Object.values(modes)`)
 */
export function isColorModeApplied(el: Element | null | undefined, value: string, modeValues: readonly string[]): boolean {
  if (!el) {
    return false
  }
  const wanted = value.split(/\s+/).filter(Boolean)
  const all = modeValues.flatMap(v => (v || '').split(/\s+/)).filter(Boolean)
  return all.every(cls => wanted.includes(cls) === el.classList.contains(cls))
    && wanted.every(cls => el.classList.contains(cls))
}
