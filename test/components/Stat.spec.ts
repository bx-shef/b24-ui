import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import Stat from '../../src/runtime/components/Stat.vue'
import theme from '#build/b24ui/stat'

describe('Stat', () => {
  const sizes = Object.keys(theme.variants.size).filter(size => size !== theme.defaultVariants.size) as any
  const trends = Object.keys(theme.variants.trend) as any

  renderEach(Stat, [
    // Props
    ['with label', { props: { label: 'Сделок в работе' } }],
    ['with value', { props: { value: 12 } }],
    ['with hint', { props: { label: 'Выручка', value: '278 149 BYN', hint: '26 сделок' } }],
    ...sizes.map((size: string) => [`with size ${size}`, { props: { label: 'Метка', value: 1, size } }]),
    ...trends.map((trend: string) => [`with trend ${trend}`, { props: { label: 'Метка', value: 1, trend } }]),
    ['with as', { props: { as: 'section', value: 1 } }],
    ['with class', { props: { class: 'w-48', value: 1 } }],
    ['with b24ui', { props: { value: 1, b24ui: { value: 'text-red-500' } } }],
    // Slots
    ['with label slot', { slots: { label: () => 'Label slot' } }],
    ['with value slot', { slots: { value: () => 'Value slot' } }],
    ['with trend slot', { slots: { trend: () => 'Trend slot' } }],
    ['with hint slot', { slots: { hint: () => 'Hint slot' } }],
    ['with default slot', { slots: { default: () => 'Default slot' } }]
  ])

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(Stat, {
      props: { label: 'Выручка', value: '278 149 BYN', trend: 'up' }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
})
