import { markRaw, reactive, shallowReactive } from 'vue'
import { describe, it, expect, vi, expectTypeOf } from 'vitest'
import type { VariantProps } from '../../src/runtime/types/tv'
import { tv } from '../../src/runtime/utils/tv'
import { withThemeLevel } from '../../src/runtime/utils/themeLevels'

// Cast to a permissive local signature: the strongly-typed `tv` is what
// components rely on, whereas these tests exercise the runtime wrapper with
// inline themes and the `(defaults) => classes` replacer form.
const tvt = tv as unknown as (config?: any, overrides?: any) => (variants?: any) => {
  base: (props?: any) => string
  label: (props?: any) => string
}

describe('tv variant warnings', () => {
  it('reports unknown values once without rejecting application overrides', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const theme = {
        slots: { base: 'rounded' },
        variants: { color: { primary: 'bg-primary' }, variant: { outline: 'border' } }
      }
      const ui = tvt({ extend: theme, variants: { color: { custom: 'bg-default' } } })
      expect(ui({ color: 'custom', variant: 'outline' }).base()).toContain('bg-default')
      expect(warn).not.toHaveBeenCalled()
      expect(ui({ color: 'unknown', variant: 'subtle' }).base()).toContain('rounded')
      ui({ color: 'unknown', variant: 'subtle', class: 'p-4' })
      expect(warn.mock.calls.map(([message]) => message)).toEqual([
        expect.stringContaining('Unknown color "unknown"'),
        expect.stringContaining('Unknown variant "subtle"')
      ])
    } finally {
      warn.mockRestore()
    }
  })
})

describe('tv class replace', () => {
  const theme = {
    slots: { base: 'inline-flex rounded-md text-sm', label: 'truncate' },
    variants: {
      color: { primary: { base: 'bg-primary text-inverted' } },
      size: { md: { base: 'px-2.5 text-sm' } }
    },
    compoundVariants: [{ color: 'primary', size: 'md', class: { base: 'gap-1.5' } }],
    defaultVariants: { color: 'primary', size: 'md' }
  }

  const build = () => tvt({ extend: tvt(theme) })({ color: 'primary', size: 'md' })
  // Mirrors a component config with `app.config.b24ui` slot overrides spread in.
  const buildWith = (slots: any) => tvt({ extend: theme, slots })({ color: 'primary', size: 'md' })

  it('keeps merging plain string classes (no regression)', () => {
    const ui = build()
    expect(ui.label({ class: 'font-bold' })).toBe('truncate font-bold')
    // A conflicting utility is still resolved by tailwind-merge.
    const base = ui.base({ class: 'text-lg' })
    expect(base).toContain('text-lg')
    expect(base).not.toContain('text-sm')
  })

  it('keeps `extend` working through the wrapper (full chain resolves)', () => {
    const base = build().base()
    expect(base).toContain('inline-flex')
    expect(base).toContain('bg-primary')
    expect(base).toContain('px-2.5')
    expect(base).toContain('gap-1.5')
  })

  it('replaces a slot via a function in `:ui` and drops the defaults', () => {
    expect(build().label({ class: () => 'text-3xl font-bold' })).toBe('text-3xl font-bold')
  })

  it('passes the resolved default classes to the replacer', () => {
    let received: string | undefined
    build().label({ class: (defaults: string) => {
      received = defaults
      return 'whatever'
    } })
    expect(received).toBe('truncate')
  })

  it('keeps plain classes passed alongside the replacer', () => {
    expect(build().label({ class: [() => 'text-3xl', 'opacity-50'] })).toBe('text-3xl opacity-50')
  })

  it('detects a replacer as a scalar value (the `transformUI` path)', () => {
    expect(build().base({ class: () => 'block w-full' })).toBe('block w-full')
  })

  it('detects a replacer in the `className` alias', () => {
    expect(build().label({ className: () => 'text-3xl' })).toBe('text-3xl')
  })

  it('applies a construction-time replacer from `app.config.b24ui` slots', () => {
    const ui = buildWith({ label: () => 'text-xl' })
    expect(ui.label()).toBe('text-xl')
    // A sibling slot keeps its defaults.
    expect(ui.base()).toContain('inline-flex')
  })

  it('keeps the variants merging on top of a construction-time replacer', () => {
    const base = buildWith({ base: () => 'block w-full' }).base()
    // The slot's own theme classes are gone…
    expect(base).not.toContain('inline-flex')
    expect(base).not.toContain('rounded-md')
    expect(base).toContain('block')
    expect(base).toContain('w-full')
    // …but variants and compound variants still apply (nuxt/ui#6800).
    expect(base).toContain('bg-primary')
    expect(base).toContain('px-2.5')
    expect(base).toContain('gap-1.5')
  })

  it('passes only the slot own classes to a construction-time replacer', () => {
    let received: string | undefined
    buildWith({ base: (defaults: string) => {
      received = defaults
      return 'whatever'
    } }).base()
    expect(received).toBe('inline-flex rounded-md text-sm')
  })

  it('keeps a construction-time replacer merging classes passed at call time', () => {
    expect(buildWith({ label: () => 'text-xl' }).label({ class: 'font-bold' })).toBe('text-xl font-bold')
  })

  it('resolves a construction-time replacer when `extend` is a tv result', () => {
    // Components pass the generated theme object, but `extend` also accepts a
    // `tv()` return, which exposes the same `slots` / `base` properties.
    const ui = tvt({ extend: tvt(theme), slots: { base: () => 'block' } })({ color: 'primary', size: 'md' })
    const base = ui.base()
    expect(base).not.toContain('inline-flex')
    expect(base).toContain('block')
    expect(base).toContain('bg-primary')
  })

  it('lets a call-time `:b24ui` replacer win over an `app.config.b24ui` one', () => {
    expect(buildWith({ label: () => 'from-config' }).label({ class: () => 'from-ui' })).toBe('from-ui')
  })

  it('replaces the base slot through a function forwarded in the class array', () => {
    // Mirrors how components forward `class: [props.ui?.base, props.class]`.
    expect(build().base({ class: [undefined, () => 'block w-full'] })).toBe('block w-full')
  })

  it('lets the last replacer win when several are forwarded in the class array', () => {
    // Mirrors `[props.ui?.base, props.class]` with both set: `class` wins, like twMerge.
    expect(build().base({ class: [() => 'block', () => 'w-full'] })).toBe('w-full')
  })
})

describe('tv class replace (slotless component)', () => {
  // A slotless theme has only a `base` and no `slots`, so `tv()(props)` returns
  // a string rather than an object of slot functions (e.g. the Container theme).
  const tvBase = tv as unknown as (config?: any) => (props?: any) => string
  const build = () => tvBase({ extend: tvBase({ base: 'inline-flex rounded-md px-4' }) })

  it('still merges plain classes', () => {
    const result = build()({ class: 'font-bold' })
    expect(result).toContain('inline-flex')
    expect(result).toContain('font-bold')
  })

  it('replaces the base through a function in `:ui` / `class`', () => {
    expect(build()({ class: () => 'block w-full' })).toBe('block w-full')
  })

  it('replaces the base through a `:ui` function forwarded in the class array', () => {
    // Mirrors how a slotless component forwards `class: [props.ui?.base, props.class]`.
    expect(build()({ class: [() => 'block w-full', undefined] })).toBe('block w-full')
  })

  it('passes the resolved default classes to the replacer', () => {
    let received: string | undefined
    build()({ class: (defaults: string) => {
      received = defaults
      return 'whatever'
    } })
    expect(received).toContain('inline-flex')
  })

  it('applies a construction-time `base` replacer from `app.config.ui`', () => {
    const ui = tvBase({ extend: tvBase({ base: 'inline-flex px-4' }), base: () => 'block' })
    expect(ui()).toBe('block')
  })
})

describe('tv slot memoization', () => {
  const theme = {
    slots: { base: 'inline-flex text-sm', label: 'truncate' },
    variants: {
      active: {
        true: { base: 'font-bold' },
        false: { base: 'font-light' }
      }
    }
  }

  const build = () => tvt({ extend: tvt(theme) })()

  // Counts how often the `active` variant is read. Building the cache key reads
  // it a fixed number of times per call, so a call served from the cache reads
  // it strictly fewer times than one that runs the slot, without either test
  // having to pin the exact counts.
  function countingProps(active: boolean) {
    const counter = { reads: 0 }
    const props = {
      get active() {
        counter.reads++
        return active
      }
    }
    return [props, counter] as const
  }

  it('runs the slot once for repeated identical args', () => {
    const ui = build()
    const [props, counter] = countingProps(true)

    expect(ui.base(props)).toContain('font-bold')
    const miss = counter.reads

    counter.reads = 0
    expect(ui.base(props)).toContain('font-bold')
    expect(counter.reads).toBeLessThan(miss)
  })

  it('caches a slot whose chain resolves to no classes', () => {
    // `tv` returns `undefined` for such a slot rather than `''`, so it can't
    // double as the "not cached yet" sentinel (`navigation-menu` has two).
    const ui = tvt({ extend: tvt({ slots: { base: '' }, variants: { active: { true: { base: 'font-bold' }, false: {} } } }) })()
    const [props, counter] = countingProps(false)

    expect(ui.base(props)).toBeUndefined()
    const miss = counter.reads

    counter.reads = 0
    expect(ui.base(props)).toBeUndefined()
    expect(counter.reads).toBeLessThan(miss)
  })

  it('returns correct output for repeated identical args', () => {
    const ui = build()
    const first = ui.base({ active: true, class: 'p-2' })
    expect(ui.base({ active: true, class: 'p-2' })).toBe(first)
    expect(first).toContain('font-bold')
    expect(first).toContain('p-2')
  })

  it('never shares entries across distinct args', () => {
    const ui = build()
    expect(ui.base({ active: true })).toContain('font-bold')
    expect(ui.base({ active: false })).toContain('font-light')
    expect(ui.base({ active: true, class: 'p-2' })).toContain('p-2')
    expect(ui.base({ active: true })).not.toContain('p-2')
    // String and array class forms resolve to the same output independently.
    expect(ui.base({ class: ['p-2', undefined] })).toContain('p-2')
  })

  it('treats an `undefined`-valued key the same as an absent one', () => {
    const ui = build()
    expect(ui.base({ active: undefined, class: 'p-2' })).toBe(ui.base({ class: 'p-2' }))
  })

  it('returns identical output for reordered keys (a cache miss, not a shared entry)', () => {
    const ui = build()
    expect(ui.base({ active: true, class: 'p-2' })).toBe(ui.base({ class: 'p-2', active: true }))
  })

  it('does not share entries between NaN and null variant values', () => {
    const ui = tvt({ extend: tvt(theme), defaultVariants: { active: true } })()
    // Both serialize to `"null"`, but tv resolves `null` to the default variant
    // while NaN falls through the `key || "false"` lookup.
    expect(ui.base({ active: Number.NaN })).toContain('font-light')
    expect(ui.base({ active: null })).toContain('font-bold')
  })

  it('does not poison the cache through clsx object classes', () => {
    const ui = build()
    // Object classes bail out of the memo but still resolve...
    expect(ui.label({ class: { 'font-bold': true, 'opacity-50': false } })).toBe('truncate font-bold')
    // ...and cached plain calls before/after stay independent.
    expect(ui.label({})).toBe('truncate')
    expect(ui.label({ class: { 'font-bold': false } })).toBe('truncate')
  })

  it('does not poison the cache through replacers', () => {
    const ui = build()
    expect(ui.label({ class: 'p-2' })).toBe('truncate p-2')
    expect(ui.label({ class: () => 'block' })).toBe('block')
    expect(ui.label({ class: 'p-2' })).toBe('truncate p-2')
  })

  it('falls back to the uncached path for a cyclic array', () => {
    const ui = build()
    const cyclic: any[] = ['p-2']
    cyclic.push(cyclic)
    // tv resolves this to the default variant (`String(cyclic)` matches no key),
    // so keying it must stop recursing rather than blow the stack.
    expect(() => ui.base({ active: cyclic })).not.toThrow()
  })

  it('keeps each slot cache bounded', () => {
    const ui = build()
    const counter = { reads: 0 }
    const props = (i: number) => ({
      class: `w-[${i}px]`,
      get active() {
        counter.reads++
        return true
      }
    })

    for (let i = 0; i < 600; i++) {
      ui.base(props(i))
    }

    // The 501st distinct key resets the cache, so it now holds 500 onwards.
    counter.reads = 0
    expect(ui.base(props(599))).toContain('w-[599px]')
    const hit = counter.reads

    // Entry 0 went with the reset and has to be resolved again.
    counter.reads = 0
    expect(ui.base(props(0))).toContain('w-[0px]')
    expect(counter.reads).toBeGreaterThan(hit)
  })

  it('does not key inputs carrying inherited enumerable props as plain ones', () => {
    const ui = build()
    // Inherited `class` is read by tv but invisible to `JSON.stringify`: without
    // the plain-object guard this would cache a `font-bold` result under `{}`.
    expect(ui.label(Object.create({ class: 'font-bold' }))).toBe('truncate font-bold')
    expect(ui.label({})).toBe('truncate')
  })

  it('does not key inputs carrying non-enumerable props', () => {
    const ui = build()
    expect(ui.label({})).toBe('truncate')
    expect(ui.label(Object.defineProperty({}, 'class', { value: 'font-bold' }))).toBe('truncate font-bold')
  })
})

describe('tv invocation memoization', () => {
  const theme = {
    slots: { base: 'inline-flex text-sm', label: 'truncate' },
    variants: {
      active: {
        true: { base: 'font-bold' },
        false: { base: 'font-light' }
      }
    }
  }

  const slotless = {
    base: 'inline-flex text-sm',
    variants: {
      active: { true: 'font-bold', false: 'font-light' }
    }
  }

  it('shares the result across invocations with equal variant props', () => {
    const component = tvt(theme)
    expect(component({ active: true, class: ['p-2'] })).toBe(component({ active: true, class: ['p-2'] }))
    expect(component({ active: true }).base()).toContain('font-bold')
  })

  it('does not share results across distinct variant props', () => {
    const component = tvt(theme)
    const active = component({ active: true })
    expect(component({ active: true })).toBe(active)
    expect(component({ active: false })).not.toBe(active)
    expect(component({ active: false }).base()).toContain('font-light')
  })

  it('does not share results for variant props that cannot be keyed', () => {
    const component = tvt(theme)
    expect(component({ class: ['p-2'] })).toBe(component({ class: ['p-2'] }))
    expect(component({ class: { 'p-2': true } })).not.toBe(component({ class: { 'p-2': true } }))
    expect(component(Object.defineProperty({}, 'active', { value: true })).base()).toContain('font-bold')

    const slotlessComponent = tvt(slotless) as any
    expect(slotlessComponent({ class: () => 'block' })).toBe('block')
    expect(slotlessComponent({ active: true })).toBe('inline-flex text-sm font-bold')
  })

  it('keeps a shared result independent of the caller props once keyed', () => {
    const component = tvt(theme)
    let active = true
    const result = component({
      get active() {
        return active
      }
    })
    active = false
    expect(component({ active: true })).toBe(result)
    expect(result.base()).toContain('font-bold')
  })

  it('keeps the shared results bounded', () => {
    const component = tvt(theme)
    const first = component({ index: 0 })
    for (let i = 1; i < 600; i++) {
      component({ index: i })
    }
    expect(component({ index: 599 })).toBe(component({ index: 599 }))
    expect(component({ index: 0 })).not.toBe(first)
  })
})

describe('tv factory memoization', () => {
  const theme = {
    slots: { base: 'inline-flex text-sm', label: 'truncate' },
    variants: {
      color: {
        primary: { base: 'bg-primary' },
        secondary: { base: 'bg-secondary' }
      }
    },
    defaultVariants: { color: 'primary' }
  }

  it('reuses the component for equal configs', () => {
    expect(tvt({ extend: theme, slots: { base: 'p-2' } })).toBe(tvt({ extend: theme, slots: { base: 'p-2' } }))
  })

  it('does not share a component across configs', () => {
    expect(tvt({ extend: theme, slots: { base: 'p-2' } })().base()).toContain('p-2')
    expect(tvt({ extend: theme, slots: { base: 'p-4' } })().base()).toContain('p-4')
  })

  it('does not share a component across themes', () => {
    expect(tvt({ extend: theme })().base()).toContain('inline-flex')
    expect(tvt({ extend: { ...theme, slots: { base: 'block' } } })().base()).toContain('block')
  })

  it('keeps an undefined config value distinct from a missing one', () => {
    expect(tvt({ extend: theme, defaultVariants: {} })().base()).toContain('bg-primary')
    expect(tvt({ extend: theme, defaultVariants: { color: undefined } })().base()).not.toContain('bg-primary')
  })

  it('does not share a component between undefined and a string matching its key marker', () => {
    expect(tvt({ extend: theme, slots: { label: undefined } })().label()).toBe('truncate')
    expect(tvt({ extend: theme, slots: { label: '\0undefined' } })().label()).toBe('truncate \0undefined')
  })

  it('falls back to the uncached path for configs that cannot be serialized', () => {
    const cyclic: any = {}
    cyclic.self = cyclic
    expect(tvt({ extend: theme, slots: { label: 10n } })().label()).toBe('truncate 10')
    expect(tvt({ extend: theme, meta: cyclic })().label()).toBe('truncate')
  })

  it('does not key configs through `toJSON`', () => {
    const variants = Object.defineProperty({ color: { primary: { base: 'p-4' } } }, 'toJSON', { value: () => ({}) })
    expect(tvt({ extend: theme, variants: {} })().base()).not.toContain('p-4')
    expect(tvt({ extend: theme, variants })().base()).toContain('p-4')
  })

  it('does not share a component across configs containing functions', () => {
    expect(tvt({ extend: theme, slots: { label: () => 'text-xl' } })().label()).toBe('text-xl')
    expect(tvt({ extend: theme, slots: { label: () => 'text-2xl' } })().label()).toBe('text-2xl')
  })

  it('does not share a component between non-finite numbers and null', () => {
    expect(tvt({ extend: theme, slots: { label: null } })().label()).toBe('truncate')
    expect(tvt({ extend: theme, slots: { label: Number.POSITIVE_INFINITY } })().label()).toBe('truncate Infinity')
  })

  it('does not key configs carrying inherited enumerable props as plain ones', () => {
    expect(tvt({ extend: theme, variants: {} })().base()).not.toContain('p-4')
    expect(tvt({ extend: theme, variants: Object.create({ color: { primary: { base: 'p-4' } } }) })().base()).toContain('p-4')
  })
})

describe('tv variant merging', () => {
  const theme = {
    slots: { base: 'inline-flex', label: 'truncate' },
    variants: {
      size: {
        md: { base: 'text-base', label: 'leading-5' }
      }
    },
    defaultVariants: { size: 'md' }
  }

  it('reads a plain override over a per-slot value as its `base`', () => {
    // `app.config.b24ui.<c>.variants.size.md = 'text-lg'` over a theme's
    // `{ base, label }` used to resolve to `"[object Object] text-lg"`.
    const ui = tvt({ extend: theme, variants: { size: { md: 'text-lg' } } })()
    expect(ui.base()).toBe('inline-flex text-lg')
    expect(ui.label()).toBe('truncate leading-5')
  })

  it('reads an array override over a per-slot value as its `base`', () => {
    // The array form used to leak the per-slot object's keys as classes.
    const ui = tvt({ extend: theme, variants: { size: { md: ['text-lg'] } } })()
    expect(ui.base()).toBe('inline-flex text-lg')
    expect(ui.base()).not.toContain('label')
  })

  it('merges two per-slot values slot by slot', () => {
    const ui = tvt({ extend: theme, variants: { size: { md: { label: 'font-medium' } } } })()
    expect(ui.base()).toBe('inline-flex text-base')
    expect(ui.label()).toBe('truncate leading-5 font-medium')
  })

  it('applies an array variant value to `base` in a slotted theme', () => {
    const ui = tvt({ extend: { slots: { base: 'x', label: 'y' }, variants: { size: { sm: ['text-sm', 'p-1'] } } } })({ size: 'sm' })
    expect(ui.base()).toBe('x text-sm p-1')
    expect(ui.label()).toBe('y')
  })

  it('resolves a per-slot value in a slotless theme through `base`', () => {
    const tvBase = tv as unknown as (config?: any) => (props?: any) => string | undefined
    const ui = tvBase({ extend: { base: 'x', variants: { size: { md: { base: 'text-md' } } }, defaultVariants: { size: 'md' } } })
    expect(ui()).toBe('x text-md')
    // A value that names no `base` contributes nothing rather than its key.
    expect(tvBase({ extend: { base: 'x', variants: { size: { md: { label: 'text-md' } } }, defaultVariants: { size: 'md' } } })()).toBe('x')
  })

  it('still matches compound variants on a slotless theme without variants', () => {
    const tvBase = tv as unknown as (config?: any) => (props?: any) => string | undefined
    const ui = tvBase({ extend: { base: 'x', compoundVariants: [{ class: 'always' }] } })
    expect(ui()).toBe('x always')
  })
})

// Inference is the half the snapshot suite can't prove: it breaks in user-land
// (`app.config.b24ui` autocomplete, `ComponentConfig`-derived props) rather than in
// CI. These assertions are checked by `vue-tsc`, not at runtime, so they use the
// strongly-typed `tv` rather than `tvt`.
const button = {
  slots: {
    base: 'inline-flex rounded-md',
    label: 'truncate'
  },
  variants: {
    size: {
      sm: { base: 'text-sm' },
      md: { base: 'text-base' }
    },
    block: {
      true: { base: 'w-full' }
    }
  },
  compoundVariants: [{ size: 'sm' as const, block: true, class: { base: 'gap-1' } }],
  defaultVariants: { size: 'md' as const }
}

describe('tv types', () => {
  it('returns one function per slot', () => {
    const ui = tv({ extend: tv(button) })()

    expectTypeOf(ui.base()).toEqualTypeOf<string>()
    expectTypeOf(ui.label()).toEqualTypeOf<string>()
    // @ts-expect-error a slot the theme doesn't declare
    expectTypeOf(ui.trailing).toBeNever()
  })

  it('returns a string for a theme with no slots', () => {
    const ui = tv({ extend: { base: 'w-full mx-auto' } })()

    expectTypeOf(ui).toEqualTypeOf<string>()
  })

  it('keeps both sides of an extend chain callable', () => {
    const ui = tv({ extend: tv(button), slots: { icon: 'size-5' } })()

    expectTypeOf(ui.base()).toEqualTypeOf<string>()
    expectTypeOf(ui.icon()).toEqualTypeOf<string>()
  })

  it('keeps the slots when app config overrides are spread in', () => {
    const appConfig = { slots: { base: 'shadow-sm' } }
    const ui = tv({ extend: tv(button), ...appConfig })()

    expectTypeOf(ui.base()).toEqualTypeOf<string>()
    expectTypeOf(ui.label()).toEqualTypeOf<string>()
  })

  it('types invocation props from the declared variants', () => {
    const component = tv({ extend: tv(button) })

    component({ size: 'sm' })
    // a variant keyed `true` reads as a boolean
    component({ block: true })
    // @ts-expect-error `lg` is not a declared size
    component({ size: 'lg' })
    // @ts-expect-error a prop no variant declares
    component({ sizee: 'sm' })
    // @ts-expect-error classes on slotted themes target a specific slot
    component({ class: ['p-2', () => 'block'] })
    expect(component().base({ class: ['p-2', () => 'block'] })).toBe('block p-2')
    expect(tv({ base: 'p-2' })({ class: 'p-4' })).toBe('p-4')
  })

  it('keeps slot functions for a theme typed with optional slots', () => {
    const loose: { slots?: Record<string, string>, variants?: Record<string, Record<string, { base?: string }>> } = button
    const ui = tv({ extend: loose })()

    expectTypeOf(ui).not.toEqualTypeOf<string>()
  })

  it('derives the variant props of a built component', () => {
    const component = tv(button)

    expectTypeOf(component).parameter(0).exclude<undefined>().toEqualTypeOf<VariantProps<typeof component>>()
    expectTypeOf<VariantProps<typeof component>>().toEqualTypeOf<{ size?: 'sm' | 'md', block?: boolean }>()
  })

  it('checks defaultVariants against the declared variants', () => {
    tv({ extend: tv(button), defaultVariants: { size: 'sm', block: false } })
    // @ts-expect-error `lg` is not a declared size
    tv({ extend: tv(button), defaultVariants: { size: 'lg' } })
  })

  it('accepts one value or several in compoundVariants', () => {
    tv({
      extend: tv(button),
      compoundVariants: [
        { size: 'sm', class: { base: 'gap-1' } },
        { size: ['sm', 'md'], block: true, class: { label: 'sr-only' } }
      ]
    })
  })

  it('carries the theme metadata that `extend` reads', () => {
    const component = tv(button)

    expectTypeOf(component.slots).toEqualTypeOf<typeof button.slots>()
    expectTypeOf(component.variants).toEqualTypeOf<typeof button.variants>()
  })
})

describe('tv extend joins', () => {
  // A slotted theme on top of a slotless one: the extended `base` lands in the
  // `base` slot, and the own classes come last so they win conflicts, like
  // every other join. 3.2.2 dropped the extended base in this shape.
  it('joins a slotless extended base into the `base` slot', () => {
    const ui = tvt({ extend: { base: 'p-4 text-sm' }, slots: { base: 'p-2', label: 'truncate' } })()
    expect(ui.base()).toBe('text-sm p-2')
    expect(ui.label()).toBe('truncate')
  })

  it('joins a slotless extended base under a top-level own base too', () => {
    const ui = tvt({ extend: { base: 'p-4 text-sm' }, base: 'p-2', slots: { label: 'truncate' } })()
    expect(ui.base()).toBe('text-sm p-2')
  })

  it('hands a slotless extended base to a `slots.base` replacer', () => {
    let received: string | undefined
    tvt({ extend: { base: 'p-4' }, slots: { base: (defaults: string) => {
      received = defaults
      return 'block'
    }, label: '' } })()
    expect(received).toBe('p-4')
  })

  it('keeps a theme with only a base slotless when extending a slotless one', () => {
    const tvBase = tv as unknown as (config?: any) => (props?: any) => string | undefined
    expect(tvBase({ extend: { base: 'p-4' }, base: 'p-2' })()).toBe('p-2')
  })
})

describe('Air class groups', () => {
  it.each([
    ['style-filled-success', 'style-filled-alert'],
    ['edge-light', 'edge-dark'],
    ['style-blurred-bg', 'style-transparent-bg']
  ])('replaces %s without dropping unrelated classes', (initial, replacement) => {
    const ui = tvt({ slots: { base: 'flex ' + initial } })()
    expect(ui.base({ class: replacement })).toBe('flex ' + replacement)
    expect(ui.base()).toBe('flex ' + initial)
  })
})

describe('compound className compatibility', () => {
  it('treats className as output alongside class and never as a condition', () => {
    const build = tvt({
      slots: { base: 'flex', label: 'truncate' },
      variants: { size: { sm: {}, md: {} } },
      compoundVariants: [
        { size: 'sm', className: { base: 'gap-1' } },
        { size: 'sm', class: { base: 'p-1' }, className: { label: 'font-bold' } }
      ]
    })
    expect(build({ size: 'sm' }).base()).toBe('flex gap-1 p-1')
    expect(build({ size: 'sm' }).label()).toBe('truncate font-bold')
    expect(build({ size: 'md' }).base()).toBe('flex')
    expect(build({ size: 'md' }).label()).toBe('truncate')
  })
})

describe('theme and overrides', () => {
  it('retains inherited slots and variants through successive legacy calls', () => {
    const initial = tv({ slots: { root: 'p-1' }, variants: { size: { sm: { root: 'm-1' } } } })
    const once = tv({ extend: initial })
    const twice = tv({ extend: once })
    expect(twice({ size: 'sm' }).root()).toBe('p-1 m-1')
  })

  it('reads the override separately and refreshes it after an in-place change', () => {
    const theme = { slots: { base: 'flex style-filled' } }
    const config = { slots: { base: 'style-filled-success' } }
    expect(tv(theme, config)().base()).toBe('flex style-filled-success')
    config.slots.base = 'style-filled-alert'
    expect(tv(theme, config)().base()).toBe('flex style-filled-alert')
    expect(tv(theme, null)().base()).toBe('flex style-filled')
  })
})

describe('tv override layers', () => {
  // Shapes taken from the template app configs the order was measured against.
  const theme = {
    slots: { base: 'inline-flex px-2.5', label: 'text-muted' },
    variants: {
      size: { md: { base: 'px-2.5 text-sm' } },
      square: { true: '' },
      tone: { quiet: { label: 'text-dimmed' } }
    },
    compoundVariants: [{ size: 'md', square: true, class: { base: 'p-1.5' } }],
    defaultVariants: { size: 'md', tone: 'quiet' }
  }

  it('lets an override slot class win over the theme variants and compounds', () => {
    // `label` loses to the `tone` variant when it rides beneath it.
    expect(tvt(theme, { slots: { label: 'text-inherit' } })().label()).toBe('text-inherit')
    expect(tvt(theme, { slots: { base: 'p-4' } })({ square: true }).base()).toBe('inline-flex text-sm p-4')
  })

  it('lets an override variant win over every theme variant', () => {
    // Overriding one group used to move it ahead of the theme's others, so a
    // theme group declared after it won the conflict, here `tone` over `size`.
    const ordered = {
      slots: { base: 'inline-flex', label: 'truncate' },
      variants: { size: { md: { label: 'text-sm' } }, tone: { quiet: { label: 'text-xs' } } },
      defaultVariants: { size: 'md', tone: 'quiet' }
    }
    expect(tvt(ordered)().label()).toBe('truncate text-xs')
    expect(tvt(ordered, { variants: { size: { md: { label: 'text-lg' } } } })().label()).toBe('truncate text-lg')
  })

  it('keeps the theme variant order when an override touches another slot', () => {
    // The calendar template's Sidebar: overriding `variant.floating.inner` must
    // not change which of `side` and `variant` wins on `container`.
    const sidebar = {
      slots: { container: 'fixed', inner: 'flex' },
      variants: { side: { left: { container: 'border-default' } }, variant: { floating: { container: 'border-transparent' } } },
      defaultVariants: { side: 'left', variant: 'floating' }
    }
    const ui = tvt(sidebar, { variants: { variant: { floating: { inner: 'divide-none' } } } })() as any
    expect(ui.container()).toBe((tvt(sidebar)() as any).container())
    expect(ui.container()).toBe('fixed border-transparent')
    expect(ui.inner()).toBe('flex divide-none')
  })

  it('keeps an override variant beneath the theme compounds', () => {
    // Tuning a size from `app.config.b24ui` doesn't cancel the `square` exception.
    const ui = tvt(theme, { variants: { size: { md: { base: 'px-4' } } } })
    expect(ui().base()).toBe('inline-flex text-sm px-4')
    expect(ui({ square: true }).base()).toBe('inline-flex text-sm p-1.5')
  })

  it('lets an override compound win over an override slot class', () => {
    const ui = tvt(theme, {
      slots: { label: 'text-default' },
      compoundVariants: [{ tone: 'quiet', class: { label: 'text-toned' } }]
    })
    expect(ui().label()).toBe('text-toned')
    expect(ui({ tone: null }).label()).toBe('text-default')
  })

  it('still lets `:b24ui` and `class` win over every layer', () => {
    const ui = tvt(theme, { slots: { label: 'text-default' }, compoundVariants: [{ tone: 'quiet', class: { label: 'text-toned' } }] })
    expect(ui().label({ class: 'text-highlighted' })).toBe('text-highlighted')
  })

  it('keeps the theme variants on top of an override slot replacer', () => {
    expect(tvt(theme, { slots: { label: () => 'font-bold text-default' } })().label()).toBe('font-bold text-dimmed')
  })

  it('keeps a plain override on top when a replacer sits on the same slot', () => {
    const sized = { slots: { base: 'px-2' }, variants: { size: { md: { base: 'px-3' } } }, defaultVariants: { size: 'md' } }
    expect(tvt(sized, { base: 'px-6', slots: { base: () => 'block' } })().base()).toBe('block px-6')
    expect(tvt(sized, { base: () => 'block', slots: { base: 'px-6' } })().base()).toBe('block px-6')
  })

  it('resolves a slotless theme through the same layers', () => {
    const tvBase = tv as unknown as (theme: any, overrides?: any) => (props?: any) => string | undefined
    const slotless = { base: 'px-2', variants: { size: { md: 'px-3' } }, defaultVariants: { size: 'md' } }
    expect(tvBase(slotless, { base: 'px-6' })()).toBe('px-6')
  })
})

it('compiles a slot from the overrides it was keyed on', () => {
  // Slots compile lazily, after the overrides may have changed in place.
  const theme = { slots: { label: 'truncate' } }
  const overrides = { variants: { tone: { quiet: { label: 'font-bold' } } } }
  const ui = tvt(theme, overrides)({ tone: 'quiet' })
  overrides.variants.tone.quiet.label = 'font-light'
  expect(ui.label()).toBe('truncate font-bold')
  overrides.variants.tone.quiet.label = 'font-bold'
  expect(tvt(theme, overrides)({ tone: 'quiet' }).label()).toBe('truncate font-bold')
})

describe('Air theme inheritance', () => {
  it('preserves the top-level base alongside named slots', () => {
    const theme = { base: 'text-sm', slots: { base: 'border', label: 'font-bold' } }
    expect(tv(theme)().base()).toBe('text-sm border')
    expect(tv(theme, {})().base()).toBe('text-sm border')
    expect(tv({ extend: tv(theme) })().base()).toBe('text-sm border')
  })

  it('retains override layers when extending a compiled resolver', () => {
    const theme = { slots: { base: 'p-1' }, variants: { size: { sm: { base: 'p-2' } } } }
    const first = tvt(theme, { defaultVariants: { size: 'sm' }, slots: { base: 'p-4' } })
    expect(first().base()).toBe('p-4')
    expect(tvt({ extend: first })().base()).toBe('p-4')
    expect(tvt({ extend: first, slots: { label: 'truncate' } })().base()).toBe('p-4')
  })

  it('isolates lazy defaults and inherited metadata from later edits', () => {
    const theme = { slots: { base: 'flex' }, variants: { size: { sm: 'p-2', lg: 'p-4' } } }
    const overrides = { defaultVariants: { size: 'sm' } }
    const first = tvt(theme, overrides)
    overrides.defaultVariants.size = 'lg'
    expect(first().base()).toBe('flex p-2')
    expect(tvt({ extend: first })().base()).toBe('flex p-2')
    expect(tvt(theme, overrides)().base()).toBe('flex p-4')
    expect(tvt(theme, { defaultVariants: { size: 'sm' } })().base()).toBe('flex p-2')
  })
})

describe('reactive theme overrides', () => {
  const theme = { slots: { base: 'p-1' } }

  it('shares stable overrides and invalidates the content key for nested changes', () => {
    const overrides = reactive({ slots: { base: 'p-2' } })
    const first = tv(theme, overrides)
    expect(tv(theme, overrides)).toBe(first)
    overrides.slots.base = 'p-4'
    expect(tv(theme, overrides)().base()).toBe('p-4')
    expect(first().base()).toBe('p-2')
  })

  it('reads getters backed by non-reactive state on every call', () => {
    let padding = 'p-2'
    const overrides = reactive({
      slots: {
        get base() {
          return padding
        }
      }
    })
    expect(tv(theme, overrides)().base()).toBe('p-2')
    padding = 'p-4'
    expect(tv(theme, overrides)().base()).toBe('p-4')
  })

  it('does not reuse stale classes from untracked subtrees', () => {
    for (const overrides of [shallowReactive({ slots: { base: 'p-2' } }), reactive({ slots: markRaw({ base: 'p-2' }) })]) {
      expect(tv(theme, overrides)().base()).toBe('p-2')
      overrides.slots.base = 'p-4'
      expect(tv(theme, overrides)().base()).toBe('p-4')
    }
  })
})

it('retains outer slots and merges object and shorthand variant levels', () => {
  const outer = withThemeLevel({}, {
    slots: { base: 'rounded-full shadow-lg' },
    variants: { size: { md: { label: 'outer-label' } } }
  })
  const inner = withThemeLevel(outer, { variants: { size: { md: 'rounded-xl' } } })
  const ui = tvt({
    slots: { base: 'flex', label: '' },
    variants: { size: { md: { base: 'text-sm' } } }
  }, inner)({ size: 'md' })
  expect(ui.base().split(' ')).toEqual(expect.arrayContaining(['flex', 'text-sm', 'shadow-lg', 'rounded-xl']))
  expect(ui.base()).not.toContain('rounded-full')
  expect(ui.label()).toContain('outer-label')
})

it('resolves a scoped replacer after compounds and before inner and local classes', () => {
  let value = 'block'
  const replace = vi.fn(() => value)
  const outer = withThemeLevel({}, { slots: { base: replace } })
  const inner = withThemeLevel(outer, { slots: { base: 'shadow-lg' } })
  const ui = tvt({
    slots: { base: 'flex' },
    variants: { size: { md: 'px-2' } },
    compoundVariants: [{ size: 'md', class: 'italic' }]
  }, inner)({ size: 'md' })
  expect(ui.base({ class: 'local' })).toBe('block shadow-lg local')
  expect(replace).toHaveBeenCalledWith('flex px-2 italic')
  value = 'grid'
  expect(ui.base({ class: 'local' })).toBe('grid shadow-lg local')
})
