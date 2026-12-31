import { applyPrefixToObject } from '../runtime/utils/prefix'

/**
 * Every class the themes resolve to, prefixed the way the engine prefixes them
 * at runtime when the app sets Tailwind's `prefix(...)`, for an
 * `@source inline(...)` list.
 * @param themes - The theme objects
 * @param prefix - The Tailwind prefix (e.g. `tw`)
 * @returns The sorted, deduplicated class list
 */
export function getThemeClasses(themes: Record<string, any>[], prefix?: string): string[] {
  const classes = new Set<string>()

  const collect = (value: unknown): void => {
    if (typeof value === 'string') {
      for (const cls of value.split(/\s+/)) {
        if (cls) {
          classes.add(cls)
        }
      }
    } else if (Array.isArray(value)) {
      value.forEach(collect)
    } else if (value && typeof value === 'object') {
      Object.values(value).forEach(collect)
    }
  }

  for (const theme of themes) {
    const prefixed = applyPrefixToObject(theme, prefix)

    collect(prefixed?.base)
    collect(prefixed?.slots)
    Object.values(prefixed?.variants ?? {}).forEach(collect)
    prefixed?.compoundVariants?.forEach((entry: Record<string, unknown>) => collect([entry.class, entry.className]))
  }

  return [...classes].sort()
}

export { applyUnstyled } from '../runtime/utils/unstyled'

export { applyPrefixToObject } from '../runtime/utils/prefix'

/**
 * Override default variants from module options
 * @param result - The theme result object
 * @param defaultVariants - The default variants from module options
 * @param defaultVariants.color - The default color variant
 * @param defaultVariants.size - The default size variant
 * @returns The theme result with overridden default variants
 */
export function applyDefaultVariants(result: any, defaultVariants?: { color?: string, size?: string }): any {
  if (!result?.defaultVariants || !defaultVariants) {
    return result
  }

  // Theme objects can be shared between components and sequential builds.
  result = { ...result, defaultVariants: { ...result.defaultVariants } }
  if (defaultVariants.color && result.defaultVariants?.color && result.defaultVariants.color === 'air-primary' && (!result.variants?.color || Object.hasOwn(result.variants.color, defaultVariants.color))) {
    result.defaultVariants.color = defaultVariants.color
  }
  if (defaultVariants.size && result.defaultVariants?.size && result.defaultVariants.size === 'md' && (!result.variants?.size || Object.hasOwn(result.variants.size, defaultVariants.size))) {
    result.defaultVariants.size = defaultVariants.size
  }

  return result
}
