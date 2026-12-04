import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import BarList from '../../src/runtime/components/BarList.vue'
import theme from '#build/b24ui/bar-list'

describe('BarList', () => {
  const sizes = Object.keys(theme.variants.size).filter(size => size !== theme.defaultVariants.size) as any
  const colors = Object.keys(theme.variants.color).filter(color => color !== theme.defaultVariants.color) as any
  const items = [
    { label: 'Анна', value: 12 },
    { label: 'Борис', value: 6 },
    { label: 'Вера', value: 0, valueLabel: 'нет данных' }
  ]

  renderEach(BarList, [
    // Props
    ['with items', { props: { items } }],
    ['with unit', { props: { items, unit: 'сделок' } }],
    ['with max', { props: { items, max: 24 } }],
    ['without items', { props: {} }],
    ...sizes.map((size: string) => [`with size ${size}`, { props: { items, size } }]),
    ...colors.map((color: string) => [`with color ${color}`, { props: { items, color } }]),
    ['with as', { props: { items, as: 'ol' } }],
    ['with class', { props: { items, class: 'w-48' } }],
    ['with b24ui', { props: { items, b24ui: { bar: 'bg-red-500' } } }],
    ['with item color', { props: { items: [{ label: 'Анна', value: 12, color: 'air-primary-success' }, { label: 'Борис', value: 6, color: '#4f7be8' }, { label: 'Вера', value: 3, color: 'linear-gradient(90deg, #4f7be8, #1e9e9a)' }] } }],
    // Slots
    ['with label slot', { props: { items }, slots: { label: () => 'Label slot' } }],
    ['with value slot', { props: { items }, slots: { value: () => 'Value slot' } }]
  ])

  describe('bar color (#256)', () => {
    const bar = (wrapper: any, index = 0) => wrapper.findAll('[data-slot="bar"]')[index]

    it('paints the bar from --b24ui-bar-list-color and --b24ui-bar-list-image, falling back to the color variant', async () => {
      const wrapper = await mountSuspended(BarList, { props: { items } })
      const classes = bar(wrapper).classes()

      expect(classes).toContain('bg-[color:var(--b24ui-bar-list-color,var(--b24ui-background))]')
      expect(classes).toContain('bg-[image:var(--b24ui-bar-list-image,none)]')
      expect(classes).not.toContain('bg-(--b24ui-background)')
    })

    it('a bg-* class in b24ui.bar still replaces the variable, without !important', async () => {
      const wrapper = await mountSuspended(BarList, { props: { items, b24ui: { bar: 'bg-red-500 bg-[linear-gradient(90deg,red,blue)]' } } })
      const classes = bar(wrapper).classes()

      expect(classes).toContain('bg-red-500')
      expect(classes).toContain('bg-[linear-gradient(90deg,red,blue)]')
      expect(classes.some((name: string) => name.includes('--b24ui-bar-list-'))).toBe(false)
    })

    it('item color: air-* to the filled token, CSS color to the color variable, gradient to the image variable', async () => {
      const wrapper = await mountSuspended(BarList, {
        props: {
          items: [
            { label: 'Анна', value: 12, color: 'air-primary-success' },
            { label: 'Борис', value: 6, color: '#4f7be8' },
            { label: 'Вера', value: 3, color: 'linear-gradient(90deg, #4f7be8, #1e9e9a)' },
            { label: 'Глеб', value: 2 }
          ]
        }
      })

      const style = (index: number) => (bar(wrapper, index).element as HTMLElement).style

      expect(style(0).getPropertyValue('--b24ui-bar-list-color')).toBe('var(--ui-color-design-filled-success-bg)')
      expect(style(0).getPropertyValue('--b24ui-bar-list-image')).toBe('none')
      expect(style(1).getPropertyValue('--b24ui-bar-list-color')).toBe('#4f7be8')
      expect(style(2).getPropertyValue('--b24ui-bar-list-image')).toBe('linear-gradient(90deg, #4f7be8, #1e9e9a)')
      expect(style(2).getPropertyValue('--b24ui-bar-list-color')).toBe('')
      expect(style(3).getPropertyValue('--b24ui-bar-list-color')).toBe('')
      expect(style(3).width).toBe('16.666666666666664%')
    })

    it('drops an item color that loads a resource or leaves the declaration', async () => {
      const wrapper = await mountSuspended(BarList, {
        props: {
          items: [
            { label: 'a', value: 1, color: 'url(https://example.com/x.png)' },
            { label: 'b', value: 1, color: 'image-set("x.png" 1x)' },
            { label: 'c', value: 1, color: 'red; background: url(x)' },
            { label: 'd', value: 1, color: 'constructor' }
          ]
        }
      })

      for (const index of [0, 1, 2]) {
        const style = (bar(wrapper, index).element as HTMLElement).style
        expect(style.getPropertyValue('--b24ui-bar-list-color')).toBe('')
        expect(style.getPropertyValue('--b24ui-bar-list-image')).toBe('')
      }
      // Not an air name: an own-key lookup, `constructor` passes through as a (bad) CSS color, not a prototype function.
      expect((bar(wrapper, 3).element as HTMLElement).style.getPropertyValue('--b24ui-bar-list-color')).toBe('constructor')
    })
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(BarList, { props: { items } })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
})
