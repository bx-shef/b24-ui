import { describe, expectTypeOf, it, expect, test, beforeAll, afterAll, vi } from 'vitest'
import { defineComponent, h, isReadonly, isRef, isShallow } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { useAppConfig } from '#imports'
import { B24FormField, B24Icon, B24InputRating } from '#components'
import type * as b24ui from '#build/b24ui'
import { useComponentProps } from '../../src/runtime/composables/useComponentProps'
import type { ThemeDefaults } from '../../src/runtime/types/theme'

/**
 * Hand-maintained list of `#build/b24ui` exports that intentionally don't
 * participate in `<B24Theme :props>` overrides:
 *
 *   - The matching Vue file doesn't run `useComponentProps`, so a `:props`
 *     entry would types-check but no-op at runtime. If a key stays here
 *     long-term, consider migrating the component to `useComponentProps`
 *     and removing it from this list.
 */
type NonProxyComponents
  = | 'link'
    | 'editorEmojiMenu'
    | 'editorMentionMenu'
    | 'editorSuggestionMenu'

type Expected = Exclude<keyof typeof b24ui, NonProxyComponents>

// Drift catchers — surfaced at the type level so any new themable component
// added to `#build/b24ui` without a `ThemeDefaults` entry (or vice versa) breaks
// `vue-tsc --noEmit` in CI. The error message names the offending key
// directly, e.g. `Type 'never' is not assignable to type '"button"'`.
type MissingFromThemeDefaults = Exclude<Expected, keyof ThemeDefaults>
type ExtraInThemeDefaults = Exclude<keyof ThemeDefaults, Expected>

describe('ThemeDefaults registry', () => {
  test('every themable `#build/b24ui` component has a ThemeDefaults entry', () => {
    expectTypeOf<MissingFromThemeDefaults>().toBeNever()
  })

  test('ThemeDefaults declares no entries beyond the `#build/b24ui` registry', () => {
    expectTypeOf<ExtraInThemeDefaults>().toBeNever()
  })
})

// `app.config.b24ui.<name>.defaultVariants` must override a prop the component
// pins in `withDefaults` (here `orientation`). Regression test for upstream #6683.
describe('app.config defaultVariants', () => {
  let appConfig: { b24ui?: Record<string, any> }

  beforeAll(() => {
    appConfig = useAppConfig() as { b24ui?: Record<string, any> }
    appConfig.b24ui ??= {}
    appConfig.b24ui.formField = { defaultVariants: { orientation: 'horizontal' } }
  })

  afterAll(() => {
    delete appConfig.b24ui!.formField
  })

  it('overrides the withDefaults fallback', async () => {
    const wrapper = await mountSuspended(B24FormField, {
      props: { label: 'Label' }
    })

    const root = wrapper.find('[data-slot="root"]')
    // Drives both the `data-orientation` attribute and the tv class resolution,
    // even though `orientation` isn't set in the theme's `defaultVariants`.
    expect(root.attributes('data-orientation')).toBe('horizontal')
    expect(root.classes()).toContain('place-items-baseline')
  })

  it('still lets an explicit prop win', async () => {
    const wrapper = await mountSuspended(B24FormField, {
      props: { label: 'Label', orientation: 'vertical' }
    })

    const root = wrapper.find('[data-slot="root"]')
    expect(root.attributes('data-orientation')).toBe('vertical')
  })
})

// The icon of every InputRating is set globally through `app.config.b24ui.inputRating.defaultVariants.icon`
// (the way docs/content/docs/2.components/input-rating.md describes it, bx-shef/b24-ui#166).
describe('app.config defaultVariants icon', () => {
  let appConfig: { b24ui?: Record<string, any> }

  beforeAll(() => {
    appConfig = useAppConfig() as { b24ui?: Record<string, any> }
    appConfig.b24ui ??= {}
    appConfig.b24ui.inputRating = { defaultVariants: { icon: 'i-bx24-outline-favorite' } }
  })

  afterAll(() => {
    delete appConfig.b24ui!.inputRating
  })

  it('replaces the default star for filled and empty stars', async () => {
    const wrapper = await mountSuspended(B24InputRating, { props: { modelValue: 3 } })
    const names = wrapper.findAllComponents(B24Icon).map(icon => icon.props('name'))

    expect(names.length).toBeGreaterThan(0)
    expect(new Set(names)).toEqual(new Set(['i-bx24-outline-favorite']))
  })

  it('still lets an explicit prop win', async () => {
    const wrapper = await mountSuspended(B24InputRating, { props: { modelValue: 3, icon: 'i-bx24-main-rocket' } })
    const names = wrapper.findAllComponents(B24Icon).map(icon => icon.props('name'))

    expect(names.length).toBeGreaterThan(0)
    expect(new Set(names)).toEqual(new Set(['i-bx24-main-rocket']))
  })
})

describe('Vue internal flags', () => {
  it('reads `__v_*` flags without resolving theme defaults', async () => {
    let calls = -1
    let flags: boolean[] = []

    const Probe = defineComponent({
      props: { color: String },
      setup(rawProps) {
        const props = useComponentProps('button', rawProps)
        const replace = vi.spyOn(String.prototype, 'replace')
        try {
          flags = [isReadonly(props), isShallow(props), isRef(props)]
          calls = replace.mock.calls.length
        } finally {
          replace.mockRestore()
        }
        return () => h('i')
      }
    })

    await mountSuspended(Probe)
    expect(calls).toBe(0)
    // the proxy only advertises itself as reactive, not readonly or shallow
    expect(flags).toEqual([false, false, false])
  })
})

describe('prop name conversion cache', () => {
  const Probe = defineComponent({
    props: { cachedProp: String },
    setup(rawProps) {
      const p = useComponentProps('button', rawProps)
      return { p }
    },
    render: () => h('i')
  })

  it('does not re-convert a prop name on repeated reads', async () => {
    const wrapper = await mountSuspended(Probe, { props: { cachedProp: 'a' } })
    const p = (wrapper.vm as any).p as { cachedProp: string }
    expect(p.cachedProp).toBe('a')

    const replace = vi.spyOn(String.prototype, 'replace')
    try {
      expect(p.cachedProp).toBe('a')
      expect(replace).not.toHaveBeenCalled()
    } finally {
      replace.mockRestore()
    }
  })
})
