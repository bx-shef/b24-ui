import { describe, expect, it } from 'vitest'
import * as components from '../../src/theme'
import * as prose from '../../src/theme/prose'
import * as content from '../../src/theme/content'
import templates from '../../cli/templates.mjs'
import { tv } from '../../src/runtime/utils/tv'

describe('published theme shapes', () => {
  it.each(Object.entries({ components, prose, content }))('names the target slot of each %s class', (section, themes) => {
    const missing: string[] = []
    const check = (name: string, value: unknown) => {
      if (typeof value !== 'object' || !value || Array.isArray(value)) missing.push(name)
    }
    for (const [name, factory] of Object.entries(themes)) {
      const theme = typeof factory === 'function' ? factory({ theme: {} } as any) : factory
      if (!theme || typeof theme !== 'object') continue
      const spec = theme as Record<string, any>
      if ('base' in spec) missing.push(`${section}.${name}.base`)
      for (const [key, group] of Object.entries(spec.variants ?? {})) {
        for (const [variant, value] of Object.entries(group as object)) {
          check(`${section}.${name}.${key}.${variant}`, value)
        }
      }
      for (const item of spec.compoundVariants ?? []) check(`${section}.${name}.compoundVariants`, item.class)
    }
    expect(missing).toEqual([])
  })

  it.each(['inputDate', 'inputTags', 'inputTime'] as const)('keeps FieldGroup styles on the base of %s', (name) => {
    const theme = components[name]()
    for (const fieldGroup of ['horizontal', 'vertical'] as const) {
      const ui = tv(theme, undefined)({ fieldGroup })
      expect(ui.root()).toBe(tv(theme, undefined)().root())
      expect(ui.base()).toContain('focus-visible:outline-none')
    }
  })

  it.each([true, false])('generates matching slots for primitive=%s', (primitive) => {
    for (const isProse of [true, false]) {
      const args = { name: 'Example', primitive, prose: isProse, pro: false, content: false }
      const component = templates.component(args).contents
      const slot = isProse ? 'base' : 'root'
      expect(component).toContain(`b24ui.${slot}({`)
      expect(component).toContain(isProse ? 'appConfig.b24ui?.prose?.example' : 'appConfig.b24ui?.example')
      expect(templates.theme(args).contents).toContain(`${slot}: ''`)
    }
  })
})
