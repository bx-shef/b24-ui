import { isChildSize } from './childSize'

/**
 * Blank every class string in a theme so components render without their
 * default styles, keeping only what the user supplies via `class`, `b24ui` or
 * `app.config.b24ui`. All keys are preserved (slots stay callable, `variants` and
 * `defaultVariants` keep their values) so variant props still type-check and
 * validate. Mirrors the variant engine shapes: a slot value is either a class
 * string/array or, inside `variants`/`compoundVariants`, an object mapping slot
 * names to classes.
 * @param result - The theme result object
 * @param unstyled - Whether to strip the theme classes
 * @returns The theme result with blanked class strings
 */
export function applyUnstyled(result: any, unstyled?: boolean): any {
  if (!result || !unstyled) {
    return result
  }

  // Air forwards these tokens as props to child components, not CSS.
  const blankSlots = (slots: Record<string, unknown>) => Object.fromEntries(
    Object.entries(slots).map(([key, value]) => [
      key,
      isChildSize(key) && typeof value === 'string' && /^(?:[23]?xs|xss|sm|md|lg|[23]?xl)$/.test(value) ? value : ''
    ])
  )
  const blank = (value: unknown): unknown => (value && typeof value === 'object' && !Array.isArray(value))
    ? blankSlots(value as Record<string, unknown>)
    : ''

  // Copy before reassigning: object-shaped themes are the shared module export
  // (function-shaped ones produce a fresh object per call), and blanking the
  // shared object in place would blank every later read — the Vue dev server
  // re-generates themes as component detection grows.
  result = { ...result }

  // Single-element components have no `slots`: their classes live in a
  // top-level `base` string (or array, when parts are conditional).
  if (result.base) {
    result.base = ''
  }

  if (result.slots) {
    result.slots = blankSlots(result.slots)
  }

  if (result.variants) {
    result.variants = Object.fromEntries(
      Object.entries(result.variants).map(([name, group]) => [
        name,
        Object.fromEntries(Object.entries(group as Record<string, unknown>).map(([key, value]) => [key, blank(value)]))
      ])
    )
  }

  if (result.compoundVariants) {
    result.compoundVariants = result.compoundVariants.map((entry: Record<string, unknown>) => {
      return {
        ...entry,
        ...('class' in entry && { class: blank(entry.class) }),
        ...('className' in entry && { className: blank(entry.className) })
      }
    })
  }

  return result
}

const stripped = new WeakMap<object, object>()

/** Reuse the blank theme for all instances while keeping the original Air theme intact. */
export function unstyledTheme<T extends object>(theme: T): T {
  if (!stripped.has(theme)) stripped.set(theme, applyUnstyled(theme, true))
  return stripped.get(theme) as T
}
