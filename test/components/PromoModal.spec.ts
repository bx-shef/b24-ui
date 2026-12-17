import { describe, it, expect, vi } from 'vitest'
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
      props: { ...props, b24ui: { title: 'custom-title' } },
      slots: { character: () => 'Mascot', body: () => 'Custom text' }
    }]
  ])

  it.each(['primary', 'secondary'] as const)('emits %s and closes', async (action) => {
    const wrapper = await mountSuspended(PromoModal, { props, attachTo: document.body })
    const buttons = wrapper.findAll('[data-slot="root"] [data-slot="actions"] button')
    await buttons[action === 'primary' ? 0 : 1]!.trigger('click')
    expect(wrapper.emitted(action)).toHaveLength(1)
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })

  it('opens from the trigger without a model', async () => {
    const wrapper = await mountSuspended(PromoModal, {
      props: { ...props, open: undefined },
      slots: { default: () => h('button', 'Open') },
      attachTo: document.body
    })
    await wrapper.get('button').trigger('click')
    expect(wrapper.findAll('[data-slot="cornflower"] path')).toHaveLength(7)
  })

  it.each(['actions', 'content'] as const)('replaces %s and exposes close', async (slot) => {
    const wrapper = await mountSuspended(PromoModal, {
      props,
      slots: {
        [slot]: ({ close }: { close: () => void }) => h('button', { class: 'custom', onClick: close }, 'Done')
      },
      attachTo: document.body
    })

    expect(wrapper.find('[data-slot="character"]').exists()).toBe(true)
    expect(wrapper.find('[data-slot="subtitle"]').exists()).toBe(slot === 'actions')
    expect(wrapper.find('[data-slot="root"] [data-slot="actions"]').exists()).toBe(slot === 'actions')
    expect(wrapper.findAll('button').map(button => button.text())).not.toContain(props.primaryLabel)
    await wrapper.get('.custom').trigger('click')
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    expect(wrapper.emitted('primary')).toBeUndefined()
  })

  it('replaces the complete illustration through the character slot', async () => {
    const wrapper = await mountSuspended(PromoModal, {
      props,
      slots: { character: () => h('span', 'Mascot') },
      attachTo: document.body
    })
    expect(wrapper.get('[data-slot="character"]').text()).toBe('Mascot')
    expect(wrapper.find('[data-slot="cornflower"]').exists()).toBe(false)
  })

  it('uses the native close button and respects reduced motion', async () => {
    const wrapper = await mountSuspended(PromoModal, {
      props,
      attachTo: document.body
    })
    const flower = wrapper.get('[data-slot="cornflower"]')
    expect(flower.attributes('aria-hidden')).toBe('true')
    expect(flower.get('path').classes()).toContain('motion-safe:animate-[promo-petal_2.6s_ease-in-out_backwards]')
    expect(flower.classes()).toContain('motion-safe:animate-[promo-cornflower_3.6s_ease-in-out]')
    await wrapper.get('button[data-slot="close"]').trigger('click')
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })

  it('uses a draggable drawer on narrow screens', async () => {
    const matchMedia = window.matchMedia.bind(window)
    const media = vi.spyOn(window, 'matchMedia').mockImplementation(query =>
      matchMedia(query.includes('min-width') ? '(min-width: 9999px)' : query)
    )
    try {
      const wrapper = await mountSuspended(PromoModal, { props, attachTo: document.body })
      expect(wrapper.find('[data-slot="handle"]').exists()).toBe(true)
      await wrapper.get('button[data-slot="close"]').trigger('click')
      expect(wrapper.emitted('update:open')).toEqual([[false]])
    } finally {
      media.mockRestore()
    }
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(PromoModal, { props, attachTo: document.body })
    expect(await axe(wrapper.get('[role="dialog"]').element)).toHaveNoViolations()
  })
})
