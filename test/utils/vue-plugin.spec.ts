import { describe, expect, it } from 'vitest'
import { createApp } from 'vue'
import { mount } from '@vue/test-utils'
import { useAppConfig as useImportedConfig } from '#imports'
import Button from '../../src/runtime/components/Button.vue'
import appConfigPlugin from '../../src/runtime/vue/plugins/app-config'
import { useAppConfig } from '../../src/runtime/vue/composables/useAppConfig'

function configFor(b24ui?: Record<string, any>) {
  const app = createApp({})
  app.use(appConfigPlugin, { b24ui })
  return app.runWithContext(() => useAppConfig().b24ui as Record<string, any>)
}

describe('Vue app configuration', () => {
  it('keeps build defaults without installing a theme', () => {
    expect(configFor()).toBe(useAppConfig().b24ui)
  })

  it('isolates theme arrays, nested settings and function slots across apps', () => {
    const label = () => 'text-base'
    const slots = Object.assign(Object.create(null), { base: ['shadow-sm'], label })
    const theme = { button: { slots } }
    const first = configFor(theme)
    const second = configFor(theme)
    first.button.slots.base.push('ring-2')
    expect(second.button.slots.base).toEqual(['shadow-sm'])
    expect(theme.button.slots.base).toEqual(['shadow-sm'])
    expect(first.button.slots.label).toBe(label)
    expect(configFor()?.button?.slots?.label).not.toBe(label)
  })

  it('appends app classes after build classes without mutating the defaults', () => {
    const defaults = configFor()
    const previous = defaults.button
    try {
      defaults.button = { slots: { base: ['p-2'] } }
      const config = configFor({ button: { slots: { base: ['p-4'] } } })
      expect(config.button.slots.base).toEqual(['p-2', 'p-4'])
      expect(defaults.button.slots.base).toEqual(['p-2'])
    } finally {
      if (previous === undefined) delete defaults.button
      else defaults.button = previous
    }
  })

  it('keeps build-time options in Vite', () => {
    const config = configFor({ icons: { close: 'not-bundled' }, prefix: 'changed', tv: { merge: false } })
    for (const key of ['icons', 'prefix', 'tv']) expect(config[key]).toEqual(configFor()?.[key])
  })
})

describe.runIf(useImportedConfig === useAppConfig)('Vue theme in a mounted component', () => {
  it('applies the theme only to the app that installed it', () => {
    const b24ui = { button: { slots: { base: 'probe-theme' } } }
    const themed = mount(Button, { global: { plugins: [[appConfigPlugin, { b24ui }]] } })
    const plain = mount(Button)
    expect(themed.classes()).toContain('probe-theme')
    expect(plain.classes()).not.toContain('probe-theme')
    themed.unmount()
    plain.unmount()
  })
})
