import { kebabCase } from 'scule'
import { normalizeComponentName } from './normalizeComponentName'

export function themeKey(themes: object, componentName: string) {
  const slug = kebabCase(normalizeComponentName(componentName))
  return Object.keys(themes).find(key => kebabCase(key) === slug)
}

type MapValue = Record<string, unknown>
const record = (value: unknown): value is MapValue => !!value && typeof value === 'object' && !Array.isArray(value)

function classes(value: unknown): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(classes).filter(Boolean).join(' ')
  if (record(value)) return Object.keys(value).filter(key => value[key]).join(' ')
  return ''
}

// Describe the generated Air theme, without evaluating user overrides or exposing the runtime config.
export function describeComponentTheme(theme: unknown, dataSlots: readonly string[], full = false) {
  if (!record(theme) || (!record(theme.slots) && !theme.base)) return
  const reads = new Set<string>()
  const sets = new Set<string>()
  const inspect = (value: unknown) => {
    const text = classes(value)
    for (const [, token, delimiter] of text.matchAll(/[[(:,]\s*(--[\w-]+)(?=([:),\]]))/g)) {
      if (token) (delimiter === ':' ? sets : reads).add(token)
    }
    return text
  }

  // tv assigns bare class strings and arrays to the base slot.
  function perSlot(value: unknown) {
    return Object.fromEntries(Object.entries(record(value) ? value : { base: value })
      .map(([key, cls]) => [key, inspect(cls)] as const).filter(([, cls]) => cls))
  }

  const raw = { ...(theme.base ? { base: theme.base } : {}), ...(record(theme.slots) ? theme.slots : {}) }
  const slots = Object.fromEntries(Object.entries(raw).map(([slot, value]) => [
    slot, { class: inspect(value), ...(dataSlots.includes(slot) ? { dataSlot: slot } : {}) }
  ]))
  const variants = Object.fromEntries(Object.entries(record(theme.variants) ? theme.variants : {}).map(([name, values]) => {
    const entries = Object.entries(record(values) ? values : {}).map(([key, value]) => [key, perSlot(value)] as const)
    return [name, full ? Object.fromEntries(entries) : entries.map(([key]) => key === 'true' || key === 'false' ? key === 'true' : key)]
  }))
  const compounds: unknown[] = Array.isArray(theme.compoundVariants) ? theme.compoundVariants.flat(Infinity) : []
  const compoundVariants = compounds.filter(record).map(({ class: cls, className, ...conditions }) => ({
    ...conditions, class: perSlot(cls), ...(className ? { className: perSlot(className) } : {})
  }))
  return {
    slots, variants, defaultVariants: theme.defaultVariants ?? {}, compoundVariants,
    cssVariables: { reads: [...reads].sort(), sets: [...sets].sort() }
  }
}
