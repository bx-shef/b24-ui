import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { generateComponentCode, CAST_TEMPLATES } from '../../docs/server/utils/componentCode'
import { clearMD } from '../../docs/server/utils/clearMD'
import { collapseIconType } from '../../docs/shared/iconProp'

/**
 * Код примеров на страницах компонентов и в Markdown для MCP / `/raw/**.md`: тот же путь, что у nuxt/ui.
 * Иконки — строки `i-bx24-…`, как любой строковый пропс (подмен «RocketIcon» и своих cast нет).
 */
const root = resolve(__dirname, '../..')
const read = (path: string) => readFileSync(resolve(root, path), 'utf8')

const base = { external: [], externalTypes: [], ignore: [], hide: [], componentName: 'button' }

describe('docs: код примера для Markdown (generateComponentCode)', () => {
  it('иконка — строка из примера, а не подмена', () => {
    const code = generateComponentCode({ ...base, componentName: 'tree', props: { trailingIcon: 'i-bx24-actions-arrow-to-the-right' } })
    expect(code).toContain('<B24Tree trailing-icon="i-bx24-actions-arrow-to-the-right" />')
    expect(code).not.toContain('i-bx24-main-rocket')
  })

  it('массив в пропсе остаётся массивом (раньше `{ \'0\': … }`)', () => {
    const code = generateComponentCode({ ...base, componentName: 'pageLogos', props: { items: ['i-bx24-a', 'i-bx24-b'] } })
    expect(code).toContain(':items="[')
    expect(code).not.toMatch(/'0'|"0"/)
  })

  it('объект в пропсе — литерал в одинарных кавычках, атрибут цел', () => {
    const code = generateComponentCode({ ...base, componentName: 'error', props: { clear: { color: 'air-primary-alert', icon: 'i-bx24-outline-cross' } } })
    expect(code).toContain(':clear="{')
    expect(code).toContain('icon: \'i-bx24-outline-cross\'')
    expect(code.match(/:clear="[^"]*"/)?.[0]).toContain('i-bx24-outline-cross')
  })

  it('внешний массив с иконками — ref с типом из пакета', () => {
    const code = generateComponentCode({
      ...base,
      componentName: 'toggleGroup',
      external: ['items'],
      externalTypes: ['ToggleGroupItem[]'],
      props: { items: [{ value: 'day', icon: 'i-bx24-main-rocket' }] }
    })
    expect(code).toContain('import type { ToggleGroupItem } from \'@bxshefby/b24ui-nuxt\'')
    expect(code).toContain('const items = ref<ToggleGroupItem[]>([')
    expect(code).toContain('icon: "i-bx24-main-rocket"')
    expect(code).toContain('<B24ToggleGroup :items="items" />')
  })

  it('cast даты — shallowRef и импорт @internationalized/date', () => {
    const code = generateComponentCode({ ...base, componentName: 'inputDate', external: ['modelValue'], cast: { modelValue: 'DateTimeValue' }, props: { modelValue: [2026, 12, 1, 9, 30] } })
    expect(code).toContain('import { CalendarDateTime } from \'@internationalized/date\'')
    expect(code).toContain('const value = shallowRef(new CalendarDateTime(2026, 12, 1, 9, 30))')
    expect(code).toContain('v-model="value"')
  })

  it('слоты: по умолчанию и именованный', () => {
    const code = generateComponentCode({ ...base, props: { color: 'air-primary' }, slots: { default: 'Кнопка', leading: '<B24Avatar />' } })
    expect(code).toContain('<B24Button color="air-primary">')
    expect(code).toContain('    Кнопка')
    expect(code).toContain('<template #leading>')
    expect(code).toContain('</B24Button>')
  })

  it('prose — блок MDC с именем из slug и закрывающим `::`', () => {
    const code = generateComponentCode({ ...base, componentName: 'callout', prose: true, props: { icon: 'i-bx24-main-rocket', class: 'w-full' }, hide: ['class'], slots: { default: 'Текст' } })
    expect(code).toBe('::callout{icon="i-bx24-main-rocket"}\nТекст\n::')
  })
})

describe('docs: Markdown для MCP / /raw', () => {
  it('converts prose tables and preserves HTML tables inside Vue examples', () => {
    const table = '<table>\n  <tr><th>Name</th></tr>\n</table>'
    const sample = ['```vue [Example.vue]', '<template>', table, '</template>', '```'].join('\n')
    expect(clearMD([table, sample, table].join('\n\n'))).toBe(
      ['| Name |\n| --- |', sample, '| Name |\n| --- |'].join('\n\n')
    )
  })

  it('clearMD не трогает `::` внутри блока кода, снаружи — убирает', () => {
    const md = '::note\nТекст\n::\n\n```mdc\n::callout\nТекст\n::\n```\n'
    const out = clearMD(md)
    expect(out).toContain('```mdc\n::callout\nТекст\n::\n```')
    expect(out.startsWith('::note\nТекст\n\n')).toBe(true)
  })

  it('тип пропса-иконки — IconProp вместо развёрнутой сигнатуры', () => {
    const expanded = 'string | (props: HTMLAttributes & VNodeProps & {}, ctx: Omit<{ attrs: Attrs; slots: Readonly<InternalSlots>; emit: (event: string, ...args: any[]) => void; expose: <Exposed extends Record<string, any> = Record<...>>(exposed?: Exposed | undefined) => void; }, "expose">): any | undefined'
    expect(collapseIconType(expanded)).toBe('IconProp | undefined')
    expect(collapseIconType('boolean | undefined')).toBe('boolean | undefined')
  })
})

describe('docs: примеры в контенте и ComponentCode', () => {
  const files: string[] = []
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) walk(path)
      else if (name.endsWith('.md')) files.push(path)
    }
  }
  walk(resolve(root, 'docs/content'))
  const body = read('docs/app/components/content/ComponentCodeBody.vue')
  const castMap = body.slice(body.indexOf('const castMap'), body.indexOf('\n}\n', body.indexOf('const castMap')))
  const pageCasts = [...castMap.matchAll(/^ {2}'([^']+)': \{/gm)].map(m => m[1])

  it('страница и Markdown знают одни и те же cast', () => {
    expect(pageCasts.sort()).toEqual(Object.keys(CAST_TEMPLATES).sort())
  })

  it('в примерах нет заглушек иконок (RocketIcon, ComponentWithIcon)', () => {
    const bad = files.filter(file => /RocketIcon|ComponentWithIcon/.test(readFileSync(file, 'utf8')))
    expect(bad).toEqual([])
  })

  it('каждый cast в примерах есть в castMap (иначе страница падает 500)', () => {
    const unknown: string[] = []
    for (const file of files) {
      const text = readFileSync(file, 'utf8')
      for (const block of text.matchAll(/^cast:\n((?: {2}\S.*\n)+)/gm)) {
        for (const line of block[1]!.split('\n').filter(Boolean)) {
          const value = line.split(':').slice(1).join(':').trim().replace(/^'|'$/g, '')
          if (!pageCasts.includes(value)) unknown.push(`${file}: ${value}`)
        }
      }
    }
    expect(unknown).toEqual([])
  })

  it('ComponentCode печатает значение пропса как есть: без подмены иконок и разворота массива в объект', () => {
    expect(body).not.toContain('i-bx24-main-rocket')
    expect(body).not.toContain('convertIcon')
    expect(body).not.toMatch(/\{ \.\.\.value \}/)
  })
})

it('preserves nested fences and indentation in concatenated Markdown', () => {
  const code = ['````md', '```vue', '<template>', '    <p>one  two</p>', '</template>', '```', '````']
  const text = ['Before  example', ...code, '# Next  page'].join('\n')
  expect(clearMD(text)).toBe(['Before example', ...code, '# Next page'].join('\n'))
})

it('ends an unclosed quoted fence with its blockquote', () => {
  const quote = ['> ```mdc', '>   ::note'].join('\n')
  const table = '<table><tr><th>A</th></tr><tr><td>B</td></tr></table>'
  expect(clearMD(`${quote}\n\n${table}`)).toContain(`${quote}\n\n| A |`)
})
