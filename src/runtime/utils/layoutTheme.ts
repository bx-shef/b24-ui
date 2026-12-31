import type { LayoutKey } from '../types/tv'

const layouts = new Set<string>(['blogPosts', 'container', 'dashboardGroup', 'dashboardResizeHandle', 'fieldGroup', 'form', 'main', 'pageBody', 'pageColumns', 'pageGrid', 'pageList', 'pricingPlans'] satisfies LayoutKey[])

/** Resolve layout aliases at each scope before merging the defaults of its parent. */
export function layoutSlots(name: string, slots?: Record<string, any>) {
  return slots && typeof slots === 'object' && layouts.has(name) && 'base' in slots ? rootClasses(slots) : slots
}

// Only layout components have a legacy base that means root. Controls and
// prose still use base, and the root of EditorToolbar is its menu wrapper.
function rootClasses(value: any): any {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { root: value }
  if (!('base' in value)) return value
  const { base, ...rest } = value
  return { ...rest, root: rest.root ?? base }
}

/** Map v4 layout overrides to the v5 root slot without modifying app.config. */
export function layoutTheme(config?: Record<string, any>) {
  if (!config) return config
  const { base, slots, variants, compoundVariants, ...rest } = config
  const result: Record<string, any> = { ...rest }
  if (slots || base !== undefined) result.slots = rootClasses({ base, ...slots })
  if (variants) {
    result.variants = Object.fromEntries(Object.entries(variants).map(([key, group]) => [
      key, Object.fromEntries(Object.entries(group as object).map(([name, classes]) => [name, rootClasses(classes)]))
    ]))
  }
  if (compoundVariants) {
    result.compoundVariants = compoundVariants.map((item: Record<string, any>) => ({
      ...item,
      ...('class' in item && { class: rootClasses(item.class) }),
      ...('className' in item && { className: rootClasses(item.className) })
    }))
  }
  return result
}
