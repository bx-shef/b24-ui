import { describe, it, expect, vi, afterEach } from 'vitest'
import { h } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import CheckLIcon from '@bitrix24/b24icons-vue/outline/CheckLIcon'
import { addCollection } from '@iconify/vue'
import { icons as bx24 } from '@bxshefby/icons-json'
import { useAppConfig } from '#imports'
import { B24Icon as Icon } from '#components'
import Button from '../../src/runtime/components/Button.vue'
import DropdownMenu from '../../src/runtime/components/DropdownMenu.vue'
import { isIconName, isUnsafeIcon, safeIcon } from '../../src/runtime/utils'

// String icons, bx-shef/b24-ui#69: an Iconify name renders through `@nuxt/icon` (collection `bx24`
// is registered by the module); a component keeps working; anything else renders nothing.
const rendered = (html: string) => /iconify|<svg/.test(html)

// Vue mode (`@iconify/vue`): the application registers the collection; Nuxt mode gets it from the module
const used = ['outline-check-l', 'outline-edit-l']
addCollection({ ...bx24, icons: Object.fromEntries(used.map(name => [name, bx24.icons[name]!])) })

describe('Icon', () => {
  afterEach(() => vi.restoreAllMocks())

  it.each([
    'i-bx24-outline-check-l',
    'bx24:outline-check-l'
  ])('renders the name %s', async (name) => {
    const html = (await mountSuspended(Icon, { props: { name } })).html()
    expect(rendered(html)).toBe(true)
  })

  it('puts a size class on the root element of the icon', async () => {
    const wrapper = await mountSuspended(Icon, { props: { name: 'i-bx24-outline-check-l' }, attrs: { class: 'size-15' } })
    const root = wrapper.element as HTMLElement
    expect(root.classList.contains('size-15')).toBe(true)
    expect(root.tagName).toMatch(/^(SPAN|svg)$/i)
  })

  // `@nuxt/icon` writes `width: 1em; height: 1em` per icon. Unlayered it beats Tailwind's `size-*`
  // (`@layer utilities`); the module puts it into a lower layer so the class wins.
  it('keeps @nuxt/icon styles in a layer below utilities', () => {
    expect(useAppConfig().icon.cssLayer).toBe('components')
  })

  it('renders a component', async () => {
    const html = (await mountSuspended(Icon, { props: { name: CheckLIcon } })).html()
    expect(html).toContain('<svg')
  })

  it.each([
    'img src=x onerror=alert(1)',
    'I-BX24-OUTLINE-CHECK-L',
    'i-bx24-outline-check-l"',
    '<svg onload=alert(1)>',
    'bx24:',
    'i-',
    'javascript:alert(1)'
  ])('renders nothing for %j', async (name) => {
    const html = (await mountSuspended(Icon, { props: { name } })).html()
    expect(rendered(html)).toBe(false)
    expect(html).not.toContain('onerror')
    expect(html).not.toContain('<img')
  })
})

describe('string icons in props', () => {
  it('B24Button icon="i-bx24-…" renders the icon', async () => {
    const wrapper = await mountSuspended(Button, { props: { icon: 'i-bx24-outline-check-l', label: 'Ok' } })
    const icon = wrapper.find('[data-slot="leadingIcon"]')
    expect(icon.exists()).toBe(true)
    expect(rendered(icon.html())).toBe(true)
  })

  it('B24Button :icon="Component" still renders the component', async () => {
    const html = (await mountSuspended(Button, { props: { icon: CheckLIcon, label: 'Ok' } })).html()
    expect(html).toContain('<svg')
  })

  it('an item icon name goes through safeIcon', async () => {
    const wrapper = await mountSuspended({
      render: () => h(DropdownMenu, { items: [{ label: 'Edit', icon: 'i-bx24-outline-edit-l' }], open: true, portal: false }, { default: () => h('button', 'Open') })
    })
    const icon = wrapper.find('[data-slot="itemLeadingIcon"]')
    expect(icon.exists()).toBe(true)
    expect(rendered(icon.html())).toBe(true)
  })
})

describe('isIconName / safeIcon', () => {
  it('accepts Iconify names only', () => {
    expect(isIconName('i-bx24-outline-check-l')).toBe(true)
    expect(isIconName('bx24:outline-check-l')).toBe(true)
    expect(isIconName('i-lucide-check')).toBe(true)
    expect(isIconName('i-check')).toBe(false)
    expect(isIconName('img src=x')).toBe(false)
    expect(isIconName('i-bx24-' + 'a'.repeat(200))).toBe(false)
    expect(isIconName(CheckLIcon)).toBe(false)
  })

  it('isUnsafeIcon rejects strings that are not names', () => {
    expect(isUnsafeIcon('i-bx24-outline-check-l')).toBe(false)
    expect(isUnsafeIcon('img src=x onerror=alert(1)')).toBe(true)
  })

  it('safeIcon turns a name into a component and caches it', () => {
    const a = safeIcon('i-bx24-outline-check-l')
    expect(a).toBeTruthy()
    expect(typeof a).not.toBe('string')
    expect(safeIcon('i-bx24-outline-check-l')).toBe(a)
    expect(safeIcon('img src=x onerror=alert(1)')).toBeUndefined()
    expect(safeIcon(CheckLIcon)).toBe(CheckLIcon)
  })
})
