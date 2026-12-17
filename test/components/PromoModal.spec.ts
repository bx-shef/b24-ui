import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { h } from 'vue'
import PromoModal from '../../src/runtime/components/PromoModal.vue'
import { renderEach } from '../component-render'

describe('PromoModal', () => {
  const props = {
    open: true,
    portal: false,
    title: 'Meeting notes',
    subtitle: 'Review your tasks',
    description: 'Check the list before sharing.',
    primaryLabel: 'Review',
    secondaryLabel: 'Later'
  }

  renderEach(PromoModal, [
    ['with character', { props }],
    ['with slots', {
      props: { ...props, animation: 'none', b24ui: { title: 'custom-title' } },
      slots: { character: () => 'Mascot', body: () => 'Custom text' }
    }]
  ])

  it.each(['primary', 'secondary'] as const)('emits %s and closes', async (action) => {
    const wrapper = await mountSuspended(PromoModal, { props, attachTo: document.body })
    const buttons = wrapper.findAll('[data-slot="actions"] button')
    await buttons[action === 'primary' ? 0 : 1]!.trigger('click')
    expect(wrapper.emitted(action)).toHaveLength(1)
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })

  it('opens from the trigger without a model', async () => {
    const wrapper = await mountSuspended(PromoModal, {
      props: { ...props, open: undefined, animation: 'float' },
      slots: { default: () => h('button', 'Open') },
      attachTo: document.body
    })
    await wrapper.get('button').trigger('click')
    expect(wrapper.get('[data-slot="character"]').classes().join(' ')).toContain('promo-float')
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(PromoModal, { props, attachTo: document.body })
    expect(await axe(wrapper.get('[role="dialog"]').element)).toHaveNoViolations()
  })
})
