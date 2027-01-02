import { h, ref, nextTick } from 'vue'
import { DrawerRoot } from 'reka-ui'
import { describe, it, expect, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import Drawer from '../../src/runtime/components/Drawer.vue'
import type { DrawerProps } from '../../src/runtime/components/Drawer.vue'
import Modal from '../../src/runtime/components/Modal.vue'
import theme from '#build/b24ui/drawer'
import Cross30Icon from '@bitrix24/b24icons-vue/actions/Cross30Icon'

describe('Drawer', () => {
  const sides = Object.keys(theme.variants.side) as Array<keyof typeof theme.variants.side>

  const props = { open: true, portal: false }

  renderEach(Drawer, [
    // Props
    ['with title', { props: { ...props, title: 'Title' } }],
    ['with description', { props: { ...props, title: 'Title', description: 'Description' } }],
    ['with close', { props: { ...props, title: 'Title', close: true } }],
    ['with close and description', { props: { ...props, title: 'Title', description: 'Description', close: true } }],
    ['with closeIcon', { props: { ...props, title: 'Title', close: true, closeIcon: Cross30Icon } }],
    ...sides.map<[string, { props: DrawerProps }]>(side => [`with side ${side}`, { props: { ...props, side, title: 'Title', description: 'Description' } }]),
    ...sides.map<[string, { props: DrawerProps }]>(side => [`with side ${side} without inset`, { props: { ...props, side, inset: false, title: 'Title', description: 'Description' } }]),
    ['with handle', { props: { ...props, handle: true, title: 'Title', description: 'Description' } }],
    ['without overlay', { props: { ...props, overlay: false, title: 'Title', description: 'Description' } }],
    ['with class', { props: { ...props, class: 'bg-elevated' } }],
    ['with b24ui', { props: { ...props, handle: true, b24ui: { handle: 'w-20' } } }],
    // Slots
    ['with default slot', { props, slots: { default: () => 'Default slot' } }],
    ['with content slot', { props, slots: { content: () => 'Content slot' } }],
    ['with header slot', { props, slots: { header: () => 'Header slot' } }],
    ['with title slot', { props, slots: { title: () => 'Title slot' } }],
    ['with description slot', { props, slots: { description: () => 'Description slot' } }],
    ['with actions slot', { props: { ...props, title: 'Title' }, slots: { actions: () => 'Actions slot' } }],
    ['with close slot', { props: { ...props, title: 'Title', close: true }, slots: { close: () => 'Close slot' } }],
    ['with body slot', { props, slots: { body: () => 'Body slot' } }],
    ['with footer slot', { props, slots: { footer: () => 'Footer slot' } }]
  ])

  it('clips the popup at the snap line only with `inset` and snap points', async () => {
    const classes = async (extra: Record<string, any>) => {
      const wrapper = await mountSuspended(Drawer, { props: { ...props, title: 'Title', ...extra } })
      return wrapper.find('[data-slot="content"]').classes()
    }

    const insetSnap = await classes({ snapPoints: [0.4, 1] })
    expect(insetSnap).toContain('after:content-[\'\']')
    expect(insetSnap).not.toContain('after:content-none')
    expect(insetSnap.some(c => c.startsWith('[--snap-clip:'))).toBe(true)

    const plain = await classes({})
    expect(plain).toContain('after:content-none')
    expect(plain.some(c => c.startsWith('[clip-path:'))).toBe(false)
    expect(insetSnap.some(c => c.startsWith('[clip-path:'))).toBe(true)
    expect((await classes({ snapPoints: [0.4, 1], inset: false })).some(c => c.startsWith('[clip-path:'))).toBe(false)
  })

  it.each(['left', 'right'] as const)('ignores vertical snap settings on the %s side', async (side) => {
    const wrapper = await mountSuspended(Drawer, { props: { ...props, side, snapPoints: [0.4, 1], snapPoint: 0.4 } })
    expect(wrapper.getComponent(DrawerRoot).props('snapPoints')).toBeUndefined()
    expect(wrapper.getComponent(DrawerRoot).props('snapPoint')).toBeUndefined()
  })

  it.each([true, false])('keeps the nested modal backdrop clear at every snap point (controlled=%s)', async (controlled) => {
    const wrapper = await mountSuspended(Drawer, {
      props: {
        ...props,
        snapPoints: [0.4, 0.8],
        ...(controlled ? { snapPoint: 0.4 } : { defaultSnapPoint: 0.4 })
      },
      slots: { body: () => h(Modal, { open: true, portal: false, title: 'Child' }) }
    })

    const overlays = () => wrapper.findAll<HTMLElement>('[data-slot="overlay"]')
    expect(overlays()).toHaveLength(2)
    expect(overlays()[0]!.element.style.background).not.toBe('transparent')
    expect(overlays()[1]!.element.style.background).toBe('transparent')

    if (controlled) {
      await wrapper.setProps({ snapPoint: 0.8 })
    } else {
      wrapper.getComponent(DrawerRoot).vm.$emit('update:snapPoint', 0.8)
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:snapPoint')).toContainEqual([0.8])
    }

    expect(overlays()[1]!.element.style.background).toBe('transparent')
  })

  it('blocks Escape and handle taps when non-dismissible but allows the explicit close button', async () => {
    const wrapper = await mountSuspended(Drawer, {
      props: { ...props, title: 'Review', dismissible: false, handleOnly: true, close: true },
      attachTo: document.body
    })

    expect(wrapper.get('[data-slot="container"]').attributes('data-reka-swipe-ignore')).toBe('')
    await wrapper.get('[data-slot="handle"]').trigger('click')
    expect(wrapper.emitted('update:open')).toBeUndefined()

    await wrapper.get('[data-slot="content"]').trigger('keydown', { key: 'Escape', cancelable: true })
    expect(wrapper.emitted('close:prevent')).toEqual([[]])
    expect(wrapper.emitted('update:open')).toBeUndefined()

    await wrapper.get('[data-slot="close"]').trigger('click')
    expect(wrapper.emitted('update:open')).toEqual([[false, expect.objectContaining({ reason: 'close-press' })]])
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(Drawer, {
      props: {
        open: true,
        portal: false,
        title: 'Title',
        description: 'Description'
      }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  it('resumes the uncontrolled state when the open prop is removed', async () => {
    const controlled = ref(true)
    const wrapper = await mountSuspended({
      setup: () => () => h(Drawer, { title: 'Title', defaultOpen: true, portal: false, ...(controlled.value ? { open: false } : {}) })
    })
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    controlled.value = false
    await nextTick()
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
  })

  it('keeps focus on the trigger when the opening is canceled', async () => {
    const wrapper = await mountSuspended(Drawer, {
      attachTo: document.body,
      props: { 'portal': false, 'onUpdate:open': (_open, details) => details.cancel() },
      slots: { default: () => h('button', 'Open') }
    })
    const trigger = wrapper.get('button')
    trigger.element.focus()
    await trigger.trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(document.activeElement).toBe(trigger.element)
  })

  it.each([false, true])('respects an explicit finalFocus target (redirect=%s)', async (redirect) => {
    const trigger = document.createElement('button')
    const target = document.createElement('button')
    document.body.append(trigger, target)
    try {
      const wrapper = await mountSuspended(Drawer, {
        attachTo: document.body,
        props: { open: false, portal: false, title: 'Title', content: { finalFocus: redirect ? target : true } }
      })
      trigger.focus()
      const restore = vi.spyOn(trigger, 'focus')
      await wrapper.setProps({ open: true })
      await vi.waitFor(() => expect(document.activeElement).toBe(wrapper.get('[data-slot="content"]').element))
      await wrapper.setProps({ open: false, content: { finalFocus: redirect ? target : false } })
      await vi.waitFor(() => expect(wrapper.find('[data-slot="content"]').exists()).toBe(false))
      if (redirect) await vi.waitFor(() => expect(document.activeElement).toBe(target))
      expect(restore).not.toHaveBeenCalled()
    } finally {
      trigger.remove()
      target.remove()
    }
  })

  // Cover the reka-ui#1280 workaround for controlled drawers without a trigger slot.
  it('blurs the external trigger when opening and restores it on close', async () => {
    const outside = document.createElement('button')
    document.body.appendChild(outside)
    try {
      const wrapper = await mountSuspended(Drawer, {
        attachTo: document.body,
        props: { 'open': false, 'portal': false, 'title': 'Title', 'onUpdate:open': (_open, details) => details.cancel() }
      })
      outside.focus()
      expect(document.activeElement).toBe(outside)
      const blur = vi.spyOn(outside, 'blur')

      await wrapper.setProps({ open: true })
      expect(blur).toHaveBeenCalledOnce()
      const content = wrapper.get('[data-slot="content"]')
      await vi.waitFor(() => expect(document.activeElement).toBe(content.element))

      await content.trigger('keydown', { key: 'Escape', cancelable: true })
      expect(wrapper.emitted('update:open')?.[0]?.[1]).toMatchObject({ isCanceled: true })
      await wrapper.setProps({ open: false })
      await vi.waitFor(() => expect(document.activeElement).toBe(outside))
    } finally {
      outside.remove()
    }
  })

  it('returns focus to the trigger after closing', async () => {
    const wrapper = await mountSuspended(Drawer, {
      attachTo: document.body,
      props: { portal: false, title: 'Title', close: true },
      slots: { default: () => h('button', { 'data-test': 'trigger' }, 'Open drawer') }
    })

    const trigger = wrapper.get<HTMLButtonElement>('[data-test="trigger"]')
    trigger.element.focus()
    await trigger.trigger('click')
    const close = wrapper.get('[data-slot="close"]')
    await vi.waitFor(() => expect(document.activeElement).toBe(close.element))

    await close.trigger('click')
    await vi.waitFor(() => expect(document.activeElement).toBe(trigger.element))
  })

  describe('focus trap (#296)', () => {
    it('moves focus to the first tabbable element on open', async () => {
      const wrapper = await mountSuspended(Drawer, {
        attachTo: document.body,
        props: { open: false, portal: false, title: 'Title', close: true },
        slots: { body: () => h('button', { 'data-test': 'action' }, 'Continue') }
      })
      await wrapper.setProps({ open: true })

      const close = wrapper.get('[data-slot="close"]')
      await vi.waitFor(() => expect(document.activeElement).toBe(close.element))
    })

    it('focuses the content itself when it has nothing tabbable', async () => {
      const wrapper = await mountSuspended(Drawer, {
        attachTo: document.body,
        props: { open: false, portal: false, title: 'Title', handle: false, close: false }
      })
      await wrapper.setProps({ open: true })

      const content = wrapper.get('[data-slot="content"]')
      await vi.waitFor(() => expect(document.activeElement).toBe(content.element))
    })

    it('keeps focus inside when focus leaves the drawer', async () => {
      const outside = document.createElement('button')
      document.body.appendChild(outside)
      try {
        const wrapper = await mountSuspended(Drawer, {
          attachTo: document.body,
          props: { open: false, portal: false, title: 'Title', close: true }
        })
        await wrapper.setProps({ open: true })

        const close = wrapper.get('[data-slot="close"]')
        await vi.waitFor(() => expect(document.activeElement).toBe(close.element))
        outside.focus()
        await vi.waitFor(() => expect(document.activeElement).toBe(close.element))
      } finally {
        outside.remove()
      }
    })

    it('calls a content.onOpenAutoFocus handler once and keeps the focus it set', async () => {
      const onOpenAutoFocus = vi.fn((event: Event) => {
        event.preventDefault()
        const content = event.target as HTMLElement
        content.querySelector('input')?.focus()
      })
      const wrapper = await mountSuspended(Drawer, {
        attachTo: document.body,
        props: {
          open: false,
          portal: false,
          title: 'Title',
          close: true,
          content: { onOpenAutoFocus }
        },
        slots: { body: () => h('input', { 'data-test': 'field' }) }
      })
      await wrapper.setProps({ open: true })

      const field = wrapper.get('[data-test="field"]')
      await vi.waitFor(() => expect(document.activeElement).toBe(field.element))
      expect(onOpenAutoFocus).toHaveBeenCalledOnce()
    })

    it('closes on Escape with the primitive close reason', async () => {
      const wrapper = await mountSuspended(Drawer, {
        attachTo: document.body,
        props: { open: false, portal: false, title: 'Title', close: true }
      })
      await wrapper.setProps({ open: true })

      const close = wrapper.get('[data-slot="close"]')
      await vi.waitFor(() => expect(document.activeElement).toBe(close.element))
      await close.trigger('keydown', { key: 'Escape', cancelable: true })

      expect(wrapper.emitted('update:open')).toEqual([[false, expect.objectContaining({ reason: 'escape-key' })]])
    })

    it('only closes the innermost drawer on Escape and restores its trigger', async () => {
      const wrapper = await mountSuspended(Drawer, {
        attachTo: document.body,
        props: { ...props, title: 'Parent', close: true, overlay: false, snapPoints: [0.35, 1], defaultSnapPoint: 0.35 },
        slots: {
          body: () => h(Drawer, { portal: false, title: 'Child', close: true }, {
            default: () => h('button', { 'data-test': 'child-trigger' }, 'Open child')
          })
        }
      })

      const trigger = wrapper.get<HTMLButtonElement>('[data-test="child-trigger"]')
      trigger.element.focus()
      await trigger.trigger('click')

      expect(wrapper.findAll('[data-slot="overlay"]')).toHaveLength(1)
      const [parent, child] = wrapper.findAll<HTMLElement>('[data-slot="content"]')
      expect(parent!.element.style.getPropertyValue('--drawer-stack')).toBe('1')
      expect(parent!.element.style.getPropertyValue('--snap-offset')).toBe('0px')
      expect(parent!.classes().some(c => c.startsWith('[clip-path:'))).toBe(false)
      expect(child!.classes().some(c => c.startsWith('[clip-path:'))).toBe(false)
      const close = child!.get('[data-slot="close"]')
      await vi.waitFor(() => expect(document.activeElement).toBe(close.element))
      await close.trigger('keydown', { key: 'Escape', cancelable: true })

      await vi.waitFor(() => expect(document.activeElement).toBe(trigger.element))
      expect(parent!.attributes('data-state')).toBe('open')
      expect(parent!.element.style.getPropertyValue('--drawer-stack')).toBe('')
      expect(parent!.element.style.getPropertyValue('--snap-offset')).toBe('')
      expect(parent!.classes().some(c => c.startsWith('[clip-path:'))).toBe(true)
      expect(wrapper.emitted('update:open')).toBeUndefined()
    })
  })

  it('emits the open completion once after the content animation ends', async () => {
    const wrapper = await mountSuspended(Drawer, { props: { open: false, portal: false } })

    await wrapper.setProps({ open: true })
    await vi.waitFor(() => expect(wrapper.emitted('after:enter')).toEqual([[]]))
    expect(wrapper.emitted('update:openComplete')).toEqual([[true]])
  })

  it('emits the close completion after the content transition ends', async () => {
    const wrapper = await mountSuspended(Drawer, { props: { open: false, portal: false } })
    expect(wrapper.emitted('after:leave')).toBeUndefined()

    await wrapper.setProps({ open: true })
    await wrapper.setProps({ open: false })
    await vi.waitFor(() => expect(wrapper.emitted('after:leave')).toEqual([[]]))
    expect(wrapper.emitted('update:openComplete')).toContainEqual([false])
  })
})
