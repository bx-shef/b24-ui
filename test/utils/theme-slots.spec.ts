import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import type { TVConfig } from '../../src/runtime/types/tv'
import { layoutTheme } from '../../src/runtime/utils/layoutTheme'
import * as components from '../../src/runtime/theme'
import * as prose from '../../src/runtime/theme/prose'
import * as content from '../../src/runtime/theme/content'
import templates from '../../cli/templates.mjs'
import { tv } from '../../src/runtime/utils/tv'
import { defineTheme } from '../../src/runtime/utils/theme'

describe('published theme shapes', () => {
  it('keeps the empty state on the searchable select only', () => {
    expect(components.select().slots).not.toHaveProperty('empty')
    const menu = components.selectMenu()
    expect(menu.slots.empty).toContain('text-legend')
    for (const field of [menu, components.inputMenu()]) {
      expect(field.variants.virtualize.true.viewport).toBe('py-1 isolate')
      expect(field.variants.virtualize.true.empty).toBe('-my-1')
    }
  })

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

describe('layout compatibility', () => {
  it('accepts base in both legacy and slotted custom themes', () => {
    const legacy = { base: 'p-1' }
    const current = { slots: { base: 'p-1' } }
    const config: TVConfig<{ legacy: typeof legacy, current: typeof current }> = {
      legacy: { base: 'p-4' }, current: { base: 'p-4' }
    }
    expect(tv(legacy, config.legacy)()).toBe('p-4')
    expect(tv(current, config.current)().base()).toBe('p-4')
  })

  it('moves only the outer class and keeps the item slot', () => {
    const theme = components.pageColumns
    const ui = tv(theme, layoutTheme({ slots: { base: 'gap-6', item: 'pb-4' } }))()
    expect(ui.root()).toContain('gap-6')
    expect(ui.item()).toContain('pb-4')
    expect(tv(theme, layoutTheme({ base: () => 'plain' }))().root()).toBe('plain')
    expect(tv(theme, layoutTheme({ base: 'gap-2', slots: { root: 'gap-4' } }))().root()).toContain('gap-4')
  })

  it('maps legacy variants and compound classes without mutating the input', () => {
    const config = {
      variants: { orientation: { horizontal: 'font-bold', vertical: { base: 'font-light' } } },
      compoundVariants: [{ orientation: 'horizontal', class: 'mt-4', className: 'mb-4' }]
    }
    const render = tv(components.blogPosts, layoutTheme(config))
    expect(render({ orientation: 'horizontal' }).root()).toContain('font-bold mt-4 mb-4')
    expect(render({ orientation: 'vertical' }).root()).toContain('font-light')
    expect(config.variants.orientation.vertical).toEqual({ base: 'font-light' })
  })
})

describe('Air child props', () => {
  it('takes one child size across layers while preserving fileSize classes', () => {
    const base = { slots: { leadingAvatarSize: 'xs', fileSize: 'flex' } }
    const ui = tv(base, { slots: { leadingAvatarSize: 'lg', fileSize: 'text-xs' } })()
    expect(ui.leadingAvatarSize()).toBe('lg')
    expect(ui.leadingAvatarSize({ class: ['sm'] })).toBe('sm')
    expect(ui.fileSize()).toBe('flex text-xs')
  })
})

const themes = [components, prose, content].flatMap(group => Object.entries(group).map(([name, factory]) => {
  const theme = typeof factory === 'function' ? factory({ theme: {} } as any) : factory
  return [name, theme as Record<string, any>] as const
}))
const themeDir = join(process.cwd(), 'src/runtime/theme')
// The published JavaScript, comments stripped, which is what Tailwind scans:
// a class that only appears in a comment is not spelled out
const source = readdirSync(themeDir, { recursive: true, encoding: 'utf8' })
  .filter(file => file.endsWith('.ts'))
  .map(file => ts.transpileModule(readFileSync(join(themeDir, file), 'utf8'), {
    compilerOptions: { removeComments: true, target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext }
  }).outputText)
  .join('\n')

const BOUNDARY = /[\s'"`]/

function classesOf(value: unknown): string[] {
  if (typeof value === 'string') {
    return value.split(/\s+/).filter(Boolean)
  }
  if (Array.isArray(value)) {
    return value.flatMap(classesOf)
  }
  if (value && typeof value === 'object') {
    return Object.values(value).flatMap(classesOf)
  }
  return []
}

// Written out whole, between quotes or spaces, the way Tailwind's scanner reads it
function spelledOut(cls: string) {
  for (let index = source.indexOf(cls); index !== -1; index = source.indexOf(cls, index + 1)) {
    const before = source[index - 1]
    const after = source[index + cls.length]
    if ((!before || BOUNDARY.test(before)) && (!after || BOUNDARY.test(after))) {
      return true
    }
  }
  return false
}

/**
 * Tailwind generates the theme CSS by scanning `src/runtime/theme`, so a class a theme
 * only builds at runtime, from a template literal, a helper or an escaped
 * quote, gets no CSS. Write it out as a literal instead.
 */
describe('theme classes', () => {
  it.each(themes)('%s spells out every class it resolves to', (_, resolved) => {
    const classes = [
      ...classesOf(resolved.slots),
      ...classesOf(resolved.variants),
      ...[resolved.compoundVariants ?? []].flat(Infinity).flatMap(compound => classesOf((compound as Record<string, unknown>)?.class))
    ]

    expect([...new Set(classes)].filter(cls => !spelledOut(cls))).toEqual([])
  })
})

describe('declared theme variants', () => {
  it('accepts numeric keys as numbers or strings', () => {
    const theme = defineTheme({
      slots: { root: '' },
      variants: { columns: { 2: { root: 'grid-cols-2' } } },
      defaultVariants: { columns: '2' }
    })
    expect(tv(theme, undefined)({ columns: 2 }).root()).toBe('grid-cols-2')
    expect(tv(theme, undefined)({ columns: '2' }).root()).toBe('grid-cols-2')
    const generated = defineTheme({
      slots: { root: '' },
      variants: { columns: { '2': { root: 'grid-cols-2' }, '02': { root: 'custom' } } },
      compoundVariants: [
        { columns: 2, class: { root: 'grid' } },
        { columns: ['2'], class: { root: 'gap-1' } }
      ]
    })
    const render = tv(generated, undefined)
    expect(render({ columns: 2 }).root()).toBe('grid-cols-2 grid gap-1')
    expect(render({ columns: '2' }).root()).toBe('grid-cols-2 grid gap-1')
    expect(render({ columns: '02' }).root()).toBe('custom')
  })
})

it('declares the variant names used in defaults and compound selectors', () => {
  const missing = new Set<string>()
  for (const [name, theme] of themes) {
    for (const rule of [theme.defaultVariants ?? {}, ...(theme.compoundVariants ?? [])]) {
      for (const key of Object.keys(rule)) {
        if (key !== 'class' && key !== 'className' && !Object.hasOwn(theme.variants ?? {}, key)) missing.add(`${name}.${key}`)
      }
    }
  }
  expect([...missing]).toEqual([])
})

it('preserves existing custom sizes without adding them to the built-in Air scale', () => {
  expect(components.range.variants.size).not.toHaveProperty('xl')
  expect(components.timeline.variants.size).not.toHaveProperty('3xl')
  const range = tv({ extend: components.range, variants: { size: { xl: { thumb: 'size-6' } } } })
  expect(range({ size: 'xl', orientation: 'horizontal' }).track()).toContain('h-[10px]')
  expect(range({ size: 'xl', orientation: 'vertical' }).track()).toContain('w-[10px]')
  const timeline = tv({ extend: components.timeline, variants: { size: { '3xl': { wrapper: 'flex' } } } })
  expect(timeline({ size: '3xl', orientation: 'horizontal' }).wrapper()).toContain('pe-8.5')
})

it.each([
  ['xs', 1], ['sm', 2], ['md', 4], ['lg', 6]
] as const)('keeps the Air %s track thickness consistent across orientations', (size, px) => {
  for (const orientation of ['horizontal', 'vertical'] as const) {
    const axis = orientation === 'horizontal' ? 'h' : 'w'
    const range = tv({ extend: components.range })({ size, orientation })
    const progress = tv({ extend: components.progress })({ size, orientation })
    const group = tv({ extend: components.progressGroup })({ size, orientation })
    const separator = tv({ extend: components.separator })({ size, orientation })
    for (const theme of [range, progress, group, separator]) {
      const token = `[--ui-control-thickness:var(--ui-control-thickness-${size},${px}px)]`
      expect(theme.root()).toContain(token)
      const custom = theme.root({ class: '[--ui-control-thickness:11px]' })
      expect(custom).not.toContain(token)
      expect(custom).toContain('[--ui-control-thickness:11px]')
    }
    expect(range.root()).toContain(`min-${axis}-(--ui-control-box)`)
    for (const track of [range.track(), progress.base(), group.base()]) {
      expect(track).toContain(`${axis}-(--ui-control-thickness)`)
    }
    expect(separator.border()).toContain(`border-${axis === 'h' ? 't' : 's'}-(length:--ui-control-thickness)`)
  }
})

it('uses the Air alert roles for errors and required fields', () => {
  const error = tv({ extend: components.chatAttachment })({ status: 'error' })
  expect(error.root()).toContain('border-(--ui-color-design-outline-alert-stroke)')
  expect(error.leading()).toContain('bg-(--ui-color-design-tinted-alert-bg)')
  expect(error.leading()).toContain('text-(--ui-color-tinted-alert-icon)')
  expect(error.leading({ class: 'text-(--custom-color)' })).not.toContain('text-(--ui-color-')
  expect(error.leading()).toContain('outline-(--ui-color-design-outline-alert-stroke)')
  expect(prose.field.slots.required).toContain('bg-(--ui-color-design-tinted-alert-bg)')
  expect(prose.field.slots.required).toContain('text-(--ui-color-tinted-alert-label)')
  const field = tv({ extend: prose.field })()
  expect(field.required({ class: 'text-(--custom-color)' })).not.toContain('text-(--ui-color-')
})

it('shares the tooltip border fallback between Chart and Tooltip', () => {
  const border = 'var(--b24ui-border-tooltip,var(--b24ui-bg-tooltip,var(--ui-color-bg-content-inapp)))'
  const tooltip = tv({ extend: components.tooltip })()
  expect(tooltip.content()).toContain(`ring-[color:${border}]`)
  expect(tooltip.arrow()).toContain(`stroke-[color:${border}]`)
  expect(tv({ extend: components.chart })().root()).toContain(`[--ts-chart-tooltip-border:1px_solid_${border}]`)
})

it('uses the shared gutter only in the DashboardSidebar menu', () => {
  const sidebar = tv({ extend: components.dashboardSidebar })()
  for (const slot of [sidebar.header, sidebar.body, sidebar.footer]) {
    expect(slot()).not.toContain('--b24ui-gutter')
    expect(slot({ menu: true })).toContain('px-[var(--b24ui-gutter,--spacing(4))]')
    expect(slot({ menu: true })).toContain('sm:px-[var(--b24ui-gutter,--spacing(6))]')
  }
})

it('keeps disabled items out of Air menu highlights', () => {
  for (const item of [
    components.contextMenu.slots.item,
    components.dropdownMenu.slots.item,
    components.editorSuggestionMenu.slots.item
  ]) {
    expect(item).toContain('data-highlighted:not-active:not-data-disabled:bg-(--ui-color-base-7)')
    expect(item).toContain('hover:not-data-disabled:bg-(--ui-color-base-7)')
    expect(item).toContain('active:not-data-disabled:bg-(--ui-color-base-6)')
  }
  expect(components.listbox.slots.item).toContain('data-highlighted:not-data-disabled:before:bg-(--ui-color-base-7)')
})
