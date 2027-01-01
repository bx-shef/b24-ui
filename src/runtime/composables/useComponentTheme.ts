import type { ComputedRef } from 'vue'
import { computed } from 'vue'
import type { SlotClassValue, TVProps, TVSlots, TVVariantProps } from '../types/tv'
import { get } from '../utils'
import { tv } from '../utils/tv'
import { themeLevels } from '../utils/themeLevels'
import { useComponentProps, useComponentTheme as selectTheme, useThemeConfig } from './useComponentProps'

type Theme = { slots: NonNullable<TVSlots>, variants?: Record<string, any> }
type SlotProps<T extends Theme> = TVProps<NonNullable<T['variants']>>
/** Typed class functions keyed by the slots declared in the component theme. */
export type ComponentThemeSlots<T extends Theme> = {
  [K in keyof T['slots']]: (props?: SlotProps<T>) => string
}

/** Select the current theme and honor unstyled settings in the enclosing B24Theme. */
export function useComponentTheme<T extends object>(source: () => T): ComputedRef<T>
/** Resolve props and reactive slot classes, including variants derived from the resolved props. */
export function useComponentTheme<P extends object, T extends Theme>(
  name: string,
  props: P,
  theme: T,
  variants?: (props: P) => TVVariantProps<NonNullable<T['variants']>> & Record<string, unknown>
): { props: P, b24ui: ComputedRef<ComponentThemeSlots<T>> }
/** Resolve a theme selector or bind a named component to the Air variant engine. */
export function useComponentTheme<P extends object, T extends Theme>(
  name: string | (() => object),
  props?: P,
  theme?: T,
  variants?: (props: P) => Record<string, unknown>
) {
  if (typeof name === 'function') return selectTheme(name)
  if (!props || !theme) throw new TypeError('Expected component props and theme')
  const proxy = useComponentProps(name, props, theme)
  const selected = selectTheme(() => theme)
  const config = useThemeConfig()
  const keys = Object.keys(theme.slots)
  const root = keys.includes('root') ? 'root' : keys.includes('base') ? 'base' : keys[0]

  const b24ui = computed(() => {
    const own = proxy as Record<string, any>
    const overrides = get(config.b24ui, name)
    const values: Record<string, unknown> = {}
    for (const source of [theme, overrides, ...(overrides?.[themeLevels] ?? [])]) {
      for (const key of Object.keys(source?.variants ?? {})) values[key] = own[key]
    }
    Object.assign(values, variants?.(proxy))
    const resolve = tv(selected.value, overrides) as (input: Record<string, unknown>) => Record<string, (args: Record<string, unknown>) => string>
    const slots = resolve(values)
    const local = own.b24ui as Record<string, SlotClassValue> | undefined
    const rootClass = own.class
    return Object.fromEntries(keys.map((key) => {
      const classes = key === root ? [local?.[key], rootClass] : local?.[key]
      return [key, (args?: SlotProps<T>) => slots[key]!({ ...args, class: [args?.class, classes] }) ?? '']
    })) as ComponentThemeSlots<T>
  })

  return { props: proxy, b24ui }
}
