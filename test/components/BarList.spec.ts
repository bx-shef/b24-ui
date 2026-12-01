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
    // Slots
    ['with label slot', { props: { items }, slots: { label: () => 'Label slot' } }],
    ['with value slot', { props: { items }, slots: { value: () => 'Value slot' } }]
  ])

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(BarList, { props: { items } })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
})
