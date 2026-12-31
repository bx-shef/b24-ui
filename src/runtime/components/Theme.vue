<script lang="ts">
import type { VNode } from 'vue'
import type { ThemeContextDefaults, ThemeDefaults, ThemeUI, ThemeVariants, ThemeIcons } from '../types/theme'

export interface ThemeProps {
  /**
   * Per-component prop defaults that flow through `useComponentProps` to
   * every descendant. Each key maps to a partial of that component's props.
   * @example `{ button: { color: 'air-primary-alert' }, tooltip: { delayDuration: 0 } }`
   */
  props?: ThemeDefaults
  /** Classes for component variants in this scope. */
  variants?: ThemeVariants
  /** Air icon dictionary overrides for descendants. */
  icons?: ThemeIcons
  /** Omit built-in theme classes for descendants. False restores the generated theme. */
  unstyled?: boolean
  /**
   * Per-component slot class overrides (flat shorthand for `:props.<name>.b24ui`).
   * @example `{ button: { base: 'rounded-full' } }`
   */
  b24ui?: ThemeUI
}

export interface ThemeSlots {
  default?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { createDefu } from 'defu'
import { layoutSlots, mergeThemeDefaults } from '../utils/layoutTheme'
import { injectThemeContext, provideThemeContext, useThemeConfig } from '../composables/useComponentProps'

const _props = withDefaults(defineProps<ThemeProps>(), { unstyled: undefined })
defineSlots<ThemeSlots>()

const parent = injectThemeContext()

const NAMESPACES = new Set(['prose'])

/**
 * Lift the flat `ThemeUI` shape (`{ button: { base: '...' } }`) into the
 * per-component defaults shape (`{ button: { b24ui: { base: '...' } } }`) so
 * `useComponentProps('button', ...)` reads slot classes from the same
 * `ThemeContext.defaults` map as every other prop default.
 *
 * Namespaced maps like `{ prose: { p: { base: '...' } } }` preserve their
 * nesting so prose components' `useComponentProps('prose.p', ...)` lookup still
 * resolves: `{ prose: { p: { b24ui: { base: '...' } } } }`.
 */
function normalizeUi(b24ui?: ThemeUI): ThemeContextDefaults {
  if (!b24ui) return {}
  const result: ThemeContextDefaults = {}
  for (const [key, value] of Object.entries(b24ui)) {
    if (!value || typeof value !== 'object') continue
    if (NAMESPACES.has(key)) {
      const nested: Record<string, any> = {}
      for (const [childKey, childValue] of Object.entries(value)) {
        if (childValue && typeof childValue === 'object') {
          nested[childKey] = { b24ui: childValue }
        }
      }
      result[key] = nested
    } else {
      result[key] = { b24ui: layoutSlots(key, value) }
    }
  }
  return result
}

function normalizeProps(props?: ThemeDefaults): ThemeContextDefaults {
  const result = { ...props } as ThemeContextDefaults
  for (const [name, entry] of Object.entries(result)) {
    if (entry?.b24ui) result[name] = { ...entry, b24ui: layoutSlots(name, entry.b24ui) }
  }
  return result
}

const inherited = useThemeConfig()
const mergeVariants = createDefu((object, key, value) => {
  if (Array.isArray(value)) return Reflect.set(object, key, value)
})

provideThemeContext({
  config: computed(() => {
    const base = inherited.b24ui
    if (!_props.variants && !_props.icons) return base
    const result = { ...base }
    for (const [key, value] of Object.entries(_props.variants ?? {})) {
      if (!value || typeof value !== 'object' || ['__proto__', 'constructor', 'prototype', 'icons', 'tv', 'defaultVariants', 'prefix', 'unstyled'].includes(key)) continue
      if (key === 'prose') {
        const prose = { ...base.prose }
        for (const [child, variants] of Object.entries(value)) {
          if (['__proto__', 'constructor', 'prototype'].includes(child)) continue
          prose[child] = mergeVariants({ variants }, prose[child] ?? {})
        }
        result.prose = prose
      } else {
        result[key] = mergeVariants({ variants: value }, base[key] ?? {})
      }
    }
    if (_props.icons) result.icons = { ...base.icons, ..._props.icons }
    return result
  }),
  unstyled: computed(() => _props.unstyled ?? parent.unstyled?.value),
  defaults: computed(() => mergeThemeDefaults(
    normalizeProps(_props.props),
    normalizeUi(_props.b24ui),
    parent.defaults.value
  ))
})
</script>

<template>
  <slot />
</template>
