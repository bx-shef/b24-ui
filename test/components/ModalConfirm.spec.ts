import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { defineComponent, h, ref } from 'vue'
import { axe } from 'vitest-axe'
import ModalDialogClose from '../../src/runtime/components/ModalDialogClose.vue'
import Modal from '../../src/runtime/components/Modal.vue'

describe('Modal confirmation', () => {
  const confirm = { label: 'Delete', cancel: 'Cancel' }
  const props = { open: true, portal: false, transition: false, title: 'Delete item?', confirm }

  it('links the description and keeps the blue action first even on a warning surface', async () => {
    const wrapper = await mountSuspended(Modal, {
      props: { ...props, description: 'Cannot undo.', confirm: { ...confirm, warning: true, subtitle: 'One item' } },
      slots: { body: () => 'More information' }
    })
    try {
      const dialog = wrapper.get('[role="dialog"]')
      expect(dialog.attributes('aria-describedby')).toBe(wrapper.get('[data-slot="description"]').attributes('id'))
      expect(wrapper.get('[data-slot="body"]').text()).toBe('Cannot undo.More information')
      expect(wrapper.get('[data-slot="subtitle"]').text()).toBe('One item')
      expect(dialog.classes().join(' ')).toContain('linear-gradient')
      const buttons = wrapper.findAll('[data-slot="footer"] button')
      expect(buttons.map(button => button.text())).toEqual(['Delete', 'Cancel'])
      expect(buttons[0]!.classes().join(' ')).toContain('--ui-color-accent-main-primary')
      expect(await axe(wrapper.element)).toHaveNoViolations()
      await buttons[0]!.trigger('click')
      expect(wrapper.emitted('confirm')).toHaveLength(1)
      expect(wrapper.emitted('update:open')).toBeUndefined()
      await buttons[1]!.trigger('click')
      expect(wrapper.emitted('confirm')).toHaveLength(1)
      expect(wrapper.emitted('update:open')).toEqual([[false]])
    } finally {
      wrapper.unmount()
    }
  })

  it('keeps dismissal available when disabled and blocks it while loading', async () => {
    const wrapper = await mountSuspended(Modal, { props: { ...props, confirm: { ...confirm, disabled: true } } })
    try {
      const button = (name: string) => wrapper.get<HTMLButtonElement>(`[data-slot="${name}"]`)
      expect(button('confirm').element.disabled).toBe(true)
      expect(button('cancel').element.disabled).toBe(false)
      await wrapper.setProps({ confirm: { ...confirm, loading: true } })
      for (const name of ['confirm', 'cancel', 'close']) {
        expect(button(name).element.disabled).toBe(true)
        button(name).element.click()
      }
      expect(wrapper.emitted('confirm')).toBeUndefined()
      expect(wrapper.emitted('update:open')).toBeUndefined()
      await wrapper.setProps({ confirm })
      await button('confirm').trigger('click')
      expect(wrapper.emitted('confirm')).toHaveLength(1)
    } finally {
      wrapper.unmount()
    }
  })

  it('does not allow custom dismissal while a confirmation is pending', async () => {
    const wrapper = await mountSuspended(Modal, {
      props: { ...props, modal: false, confirm: undefined },
      slots: {
        default: () => h('button', { id: 'toggle' }, 'Toggle'),
        close: () => h('a', { href: '#close' }, 'Exit'),
        body: ({ close }: { close: () => void }) => [
          h('button', { id: 'exit', onClick: close }, 'Exit'),
          h(ModalDialogClose, null, () => h('button', { id: 'helper' }, 'Exit'))
        ]
      }
    })
    try {
      await wrapper.setProps({ confirm: { ...confirm, loading: true } })
      expect(wrapper.find('a[href="#close"]').exists()).toBe(false)
      await wrapper.get('#toggle').trigger('click')
      await wrapper.get('#exit').trigger('click')
      await wrapper.get('#helper').trigger('click')
      expect(wrapper.emitted('update:open')).toBeUndefined()
      expect(wrapper.emitted('confirm')).toBeUndefined()
    } finally {
      wrapper.unmount()
    }
  })

  it('supports a trigger without v-model even when initially loading', async () => {
    const wrapper = await mountSuspended(Modal, {
      props: { portal: false, title: 'Confirm', confirm: { ...confirm, loading: true } },
      slots: { default: () => h('button', { id: 'open' }, 'Open') }
    })
    try {
      await wrapper.get('#open').trigger('click')
      expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
      await wrapper.setProps({ confirm })
      await wrapper.get('[data-slot="cancel"]').trigger('click')
      expect(wrapper.emitted('update:open')).toEqual([[true], [false]])
    } finally {
      wrapper.unmount()
    }
  })

  it('updates the layout when a conditional footer appears and disappears', async () => {
    const custom = ref(false)
    const wrapper = await mountSuspended(defineComponent({
      setup: () => () => h(Modal, props, custom.value ? { footer: () => 'Custom' } : {})
    }))
    try {
      expect(wrapper.find('[data-slot="confirm"]').exists()).toBe(true)
      custom.value = true
      await wrapper.vm.$nextTick()
      expect(wrapper.get('[data-slot="footer"]').text()).toBe('Custom')
      custom.value = false
      await wrapper.vm.$nextTick()
      expect(wrapper.find('[data-slot="confirm"]').exists()).toBe(true)
    } finally {
      wrapper.unmount()
    }
  })

  it('uses a body-only description, omits optional zones and respects a custom footer', async () => {
    const wrapper = await mountSuspended(Modal, {
      props: { ...props, confirm: { label: 'OK' } },
      slots: { body: () => 'Message' }
    })
    try {
      expect(wrapper.get('[data-slot="description"]').text()).toBe('Message')
      expect(wrapper.find('[data-slot="subtitle"]').exists()).toBe(false)
      expect(wrapper.find('[data-slot="cancel"]').exists()).toBe(false)
      expect(wrapper.get('[role="dialog"]').classes().join(' ')).not.toContain('linear-gradient')
    } finally {
      wrapper.unmount()
    }

    const custom = await mountSuspended(Modal, { props, slots: { footer: () => 'Custom' } })
    try {
      expect(custom.get('[data-slot="footer"]').text()).toBe('Custom')
      expect(custom.find('[data-slot="confirm"]').exists()).toBe(false)
    } finally {
      custom.unmount()
    }
  })
})
