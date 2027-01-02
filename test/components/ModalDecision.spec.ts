import { describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { defineComponent, h, ref } from 'vue'
import { axe } from 'vitest-axe'
import Modal from '../../src/runtime/components/Modal.vue'

describe('Modal decisions', () => {
  const props = { title: 'End collection?', description: 'Responses will stop.', open: true, portal: false, transition: false }
  const save = { key: 'confirm', label: 'Save and end' } as const
  const discard = { key: 'alternative', label: 'Discard and end' } as const
  const cancel = { key: 'cancel', label: 'Cancel' } as const
  const actions = [save, discard, cancel]

  it.each([true, false])('keeps illustrated header actions in flow with close=%s', async (close) => {
    const wrapper = await mountSuspended(Modal, {
      props: { ...props, close, b24ui: { closeWrapper: 'custom-corner' }, confirm: { layout: 'illustrated', actions: [save, cancel] } },
      slots: { actions: () => h('button', 'Help') }
    })
    try {
      const header = wrapper.get('[data-slot="header"]')
      expect(header.classes()).toContain('flex-col')
      const group = header.get('[data-slot="actions"]')
      expect(group.classes()).toContain('flex-wrap')
      expect(group.classes()).not.toContain('absolute')
      expect(group.text()).toBe('Help')
      const corner = header.find('[data-slot="closeWrapper"]')
      expect(corner.exists()).toBe(close)
      if (close) expect(corner.classes()).toEqual(expect.arrayContaining(['absolute', 'custom-corner']))
    } finally {
      wrapper.unmount()
    }
  })

  it('focuses overflowing conditions and makes an error the starting point for retry', async () => {
    const confirm = { layout: 'illustrated', actions: [save, cancel] } as const
    const wrapper = await mountSuspended(Modal, {
      attachTo: document.body,
      props: { ...props, open: false, confirm },
      slots: {
        body: () => h('p', {
          'data-slot': 'error',
          'tabindex': -1,
          onVnodeMounted({ el }) {
            const panel = (el as HTMLElement).closest('[data-slot="contentWrapper"]')
            Object.defineProperty(panel, 'scrollHeight', { value: 900, configurable: true })
          }
        }, 'Conditions')
      }
    })
    try {
      await wrapper.setProps({ open: true })
      await vi.waitFor(() => expect(document.activeElement).toBe(wrapper.get('[data-slot="contentWrapper"]').element))
      await wrapper.setProps({ confirm: { ...confirm, loading: 'confirm' } })
      expect(document.activeElement).toBe(wrapper.get('[role="dialog"]').element)
      await wrapper.setProps({ confirm: { ...confirm, error: 'Retry' } })
      expect(document.activeElement).toBe(wrapper.get('[role="alert"]').element)
    } finally {
      wrapper.unmount()
    }
  })

  it('keeps artwork decorative and exposes the illustrated decision and its inline link', async () => {
    const wrapper = await mountSuspended(Modal, {
      props: { ...props, confirm: { layout: 'illustrated', actions: [save, cancel] } },
      slots: {
        illustration: () => h('svg'),
        body: () => h('a', { href: '/info' }, 'Details'),
        finePrint: () => 'No external requests'
      }
    })
    try {
      const dialog = wrapper.get('[role="dialog"]')
      expect(dialog.attributes('aria-labelledby')).toBe(wrapper.get('[data-slot="title"]').attributes('id'))
      expect(dialog.attributes('aria-describedby')).toBe(wrapper.get('[data-slot="description"]').attributes('id'))
      expect(wrapper.get('[data-slot="illustration"]').attributes('inert')).toBeDefined()
      expect(wrapper.get('[data-slot="illustration"]').attributes('aria-hidden')).toBe('true')
      expect(wrapper.get('[data-slot="finePrint"]').text()).toBe('No external requests')
      expect(wrapper.get('[data-slot="body"] a').attributes('href')).toBe('/info')
      expect(await axe(wrapper.element)).toHaveNoViolations()
      await wrapper.get('[data-slot="confirm"]').trigger('click')
      expect(wrapper.emitted('confirm')).toHaveLength(1)
      expect(wrapper.emitted('update:open')).toBeUndefined()
      await wrapper.setProps({ title: undefined, description: undefined, close: false })
      expect(wrapper.findAll('h2')).toHaveLength(1)
      expect(wrapper.find('[data-slot="illustration"]').exists()).toBe(true)
      await wrapper.setProps({ confirm: { actions: [save, cancel] } })
      expect(wrapper.find('[data-slot="illustration"]').exists()).toBe(false)
      expect(wrapper.find('[data-slot="finePrint"]').exists()).toBe(false)
    } finally {
      wrapper.unmount()
    }
  })

  it('allows illustrated warnings without artwork or fine print and leaves overlay scrolling intact', async () => {
    const wrapper = await mountSuspended(Modal, {
      props: { ...props, confirm: { layout: 'illustrated', actions, warning: true } }
    })
    try {
      expect(wrapper.find('[data-slot="illustration"]').exists()).toBe(false)
      expect(wrapper.find('[data-slot="finePrint"]').exists()).toBe(false)
      expect(wrapper.get('[role="dialog"]').classes()).toContain('max-w-[32rem]')
      expect(wrapper.get('[data-slot="contentWrapper"]').classes()).toContain('overflow-y-auto!')
      expect(wrapper.get('[data-slot="contentWrapper"]').classes()).toContain('scrollbar-thin')
      await wrapper.setProps({ scrollbarThin: false })
      expect(wrapper.get('[data-slot="contentWrapper"]').classes()).not.toContain('scrollbar-thin')
      await wrapper.setProps({ scrollable: true, scrollbarThin: true })
      expect(wrapper.get('[data-slot="contentWrapper"]').classes()).not.toContain('scrollbar-thin')
      expect(wrapper.get('[data-slot="contentWrapper"]').classes()).not.toContain('overflow-y-auto!')
      expect(wrapper.get('[data-slot="overlay"]').classes()).toContain('overflow-y-auto')
    } finally {
      wrapper.unmount()
    }
  })

  it('separates both operations and preserves rich context and its links', async () => {
    const wrapper = await mountSuspended(Modal, {
      props: { ...props, confirm: { actions, warning: true } },
      slots: { risk: () => [h('h3', 'Risk'), h('a', { href: '/docs' }, 'Learn more')] }
    })
    try {
      expect(wrapper.get('[data-slot="risk"] a').attributes('href')).toBe('/docs')
      expect(wrapper.get('[data-slot="description"]').text()).toBe(props.description)
      expect(wrapper.get('[role="dialog"]').classes()).toContain('max-w-3xl')
      expect(await axe(wrapper.element)).toHaveNoViolations()
      await wrapper.get('[data-slot="alternative"]').trigger('click')
      expect(wrapper.emitted('alternative')).toHaveLength(1)
      expect(wrapper.emitted('confirm')).toBeUndefined()
      await wrapper.get('[data-slot="confirm"]').trigger('click')
      expect(wrapper.emitted('confirm')).toHaveLength(1)
      expect(wrapper.emitted('alternative')).toHaveLength(1)
      expect(wrapper.emitted('update:open')).toBeUndefined()
    } finally {
      wrapper.unmount()
    }
  })

  it('lets the highlighted action cancel safely without a risk block', async () => {
    const wrapper = await mountSuspended(Modal, { props: { ...props, confirm: { actions: [cancel, save], warning: true } } })
    try {
      const first = wrapper.get('[data-slot="footer"] button')
      expect(first.text()).toBe('Cancel')
      expect(first.classes().join(' ')).toContain('--ui-color-accent-main-primary')
      expect(wrapper.find('[data-slot="risk"]').exists()).toBe(false)
      expect(wrapper.get('[role="dialog"]').classes()).toContain('max-w-[26rem]')
      await first.trigger('click')
      expect(wrapper.emitted('update:open')).toEqual([[false]])
      expect(wrapper.emitted('confirm')).toBeUndefined()
      expect(wrapper.emitted('alternative')).toBeUndefined()
    } finally {
      wrapper.unmount()
    }
  })

  it('shows risk and error without a header and separates visual priority from operation', async () => {
    const wrapper = await mountSuspended(Modal, {
      props: {
        ...props, title: undefined, description: undefined, close: false,
        confirm: { actions: [save, { ...cancel, variant: 'primary' }], error: 'Failed' }
      },
      slots: { risk: () => 'Keep a copy' }
    })
    try {
      expect(wrapper.get('[data-slot="risk"]').text()).toBe('Keep a copy')
      expect(wrapper.get('[role="alert"]').text()).toBe('Failed')
      const buttons = wrapper.findAll('[data-slot="footer"] button')
      expect(buttons[0]!.classes().join(' ')).not.toContain('--ui-color-accent-main-primary')
      expect(buttons[1]!.classes().join(' ')).toContain('--ui-color-accent-main-primary')
      await buttons[1]!.trigger('click')
      expect(wrapper.emitted('confirm')).toBeUndefined()
      expect(wrapper.emitted('update:open')).toEqual([[false]])
    } finally {
      wrapper.unmount()
    }
  })

  it('lets a scrollable overlay own the full height of a long decision', async () => {
    const wrapper = await mountSuspended(Modal, { props: { ...props, scrollable: true, confirm: { actions } } })
    try {
      expect(wrapper.get('[data-slot="overlay"]').classes()).toContain('overflow-y-auto')
      const dialog = wrapper.get('[role="dialog"]')
      expect(dialog.classes()).toContain('overflow-visible')
      expect(dialog.classes()).not.toContain('overflow-y-auto')
    } finally {
      wrapper.unmount()
    }
  })

  it('rejects duplicate action keys', async () => {
    const wrapper = await mountSuspended(Modal, { props: { ...props, confirm: { actions: [save, save] } } })
    try {
      expect(wrapper.find('[data-slot="confirm"]').exists()).toBe(false)
    } finally {
      wrapper.unmount()
    }
  })

  it('locks all actions during an alternative operation and supports retry after failure', async () => {
    const wrapper = await mountSuspended(Modal, { props: { ...props, confirm: { actions, loading: 'alternative' } } })
    try {
      for (const button of wrapper.findAll<HTMLButtonElement>('[data-slot="footer"] button')) {
        expect(button.element.disabled).toBe(true)
        button.element.click()
      }
      expect(wrapper.emitted('update:open')).toBeUndefined()
      expect(wrapper.emitted('confirm')).toBeUndefined()
      expect(wrapper.emitted('alternative')).toBeUndefined()
      await wrapper.setProps({ confirm: { actions: [{ ...save, disabled: true }, discard, cancel], error: 'Try again' } })
      expect(wrapper.get('[role="alert"]').text()).toBe('Try again')
      expect(wrapper.get<HTMLButtonElement>('[data-slot="confirm"]').element.disabled).toBe(true)
      await wrapper.get('[data-slot="alternative"]').trigger('click')
      expect(wrapper.emitted('alternative')).toHaveLength(1)
    } finally {
      wrapper.unmount()
    }
  })

  it('sizes a single-action panel according to a conditional risk slot', async () => {
    const risk = ref(false)
    const confirm = { actions: [cancel] }
    const wrapper = await mountSuspended(defineComponent({
      setup: () => () => h(Modal, { ...props, confirm }, risk.value ? { risk: () => 'Important' } : {})
    }))
    try {
      expect(wrapper.findAll('[data-slot="footer"] button')).toHaveLength(1)
      expect(wrapper.get('[role="dialog"]').classes()).toContain('max-w-[26rem]')
      risk.value = true
      await wrapper.vm.$nextTick()
      expect(wrapper.get('[role="dialog"]').classes()).toContain('max-w-3xl')
    } finally {
      wrapper.unmount()
    }
  })
})
