import { h } from 'vue'
import { describe, it, expect, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import Drawer from '../../src/runtime/components/Drawer.vue'
import Modal from '../../src/runtime/components/Modal.vue'
import { DrawerRoot } from 'vaul-vue'
import theme from '#build/b24ui/drawer'
import Cross30Icon from '@bitrix24/b24icons-vue/actions/Cross30Icon'

describe('Drawer', () => {
  const directions = Object.keys(theme.variants.direction) as any

  const props = { open: true, portal: false }

  renderEach(Drawer, [
    // Props
    ['with title', { props: { ...props, title: 'Title' } }],
    ['with description', { props: { ...props, title: 'Title', description: 'Description' } }],
    ['with close', { props: { ...props, title: 'Title', close: true } }],
    ['with closeIcon', { props: { ...props, title: 'Title', close: true, closeIcon: Cross30Icon } }],
    ...directions.map((direction: string) => [`with direction ${direction}`, { props: { ...props, direction, title: 'Title', description: 'Description' } }]),
    ...directions.map((direction: string) => [`with direction ${direction} inset`, { props: { ...props, direction, inset: true, title: 'Title', description: 'Description' } }]),
    ['without handle', { props: { ...props, handle: false, title: 'Title', description: 'Description' } }],
    ['without overlay', { props: { ...props, overlay: false, title: 'Title', description: 'Description' } }],
    ['with class', { props: { ...props, class: 'bg-elevated' } }],
    ['with b24ui', { props: { ...props, b24ui: { handle: 'w-20' } } }],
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

  it.each([true, false])('draws only the visible snap-point backdrop (controlled=%s)', async (controlled) => {
    const wrapper = await mountSuspended(Drawer, {
      props: { open: true, portal: false, snapPoints: [0.4, 0.8], activeSnapPoint: controlled ? 0.4 : undefined },
      slots: { body: () => h(Modal, { open: true, portal: false, title: 'Child' }) }
    })

    try {
      const child = () => wrapper.findAll<HTMLElement>('[data-slot="overlay"]')[1]!.element
      expect(child().style.background).toBe('')
      if (controlled) {
        await wrapper.setProps({ activeSnapPoint: 0.8 })
      } else {
        wrapper.getComponent(DrawerRoot).vm.$emit('update:activeSnapPoint', 0.8)
        await wrapper.vm.$nextTick()
      }
      expect(child().style.background).toBe('transparent')
    } finally {
      wrapper.unmount()
    }
  })

  it('keeps a non-dismissible drawer open when the handle is tapped', async () => {
    const wrapper = await mountSuspended(Drawer, {
      props: { ...props, title: 'Review', dismissible: false, handleOnly: true },
      attachTo: document.body
    })
    vi.useFakeTimers()
    try {
      await wrapper.get('[data-slot="handle"]').trigger('click')
      await vi.advanceTimersByTimeAsync(300)
      expect(wrapper.emitted('update:open') ?? []).not.toContainEqual([false])
    } finally {
      vi.useRealTimers()
    }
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

  // Asserts the reka-ui#1280 workaround; delete with it when upstream is fixed (#159).
  it('blurs the active element when opening to avoid reka-ui aria-hidden focus warning', async () => {
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()
    expect(document.activeElement).toBe(trigger)

    const wrapper = await mountSuspended(Drawer, {
      props: { open: false, portal: false, title: 'Title' }
    })
    await wrapper.setProps({ open: true })

    expect(document.activeElement).not.toBe(trigger)
    trigger.remove()
  })

  // Restoring focus is the other half of the reka-ui#1280 workaround, and the
  // half the first version got wrong: with no trigger slot rendered, reka-ui
  // falls back to capturing `document.activeElement` and skips when it is
  // `<body>` — which the blur above had just made true — so focus was
  // stranded. Delete with the workaround (#159).
  it('returns focus to the pre-open element after closing', async () => {
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()

    const wrapper = await mountSuspended(Drawer, {
      props: { open: false, portal: false, title: 'Title' }
    })
    await wrapper.setProps({ open: true })
    await wrapper.setProps({ open: false })
    // The restore waits a tick and then a macrotask, so the overlay it is
    // handing focus back from has finished unmounting; outwait both.
    await new Promise(resolve => setTimeout(resolve, 20))

    expect(document.activeElement).toBe(trigger)
    trigger.remove()
  })

  // vaul-vue cancels reka-ui's `openAutoFocus`, so focus used to stay on <body>
  // and Tab walked the page under the drawer (#296).
  describe('focus trap (#296)', () => {
    const tabbables = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>('button, [href], input, [tabindex]:not([tabindex="-1"])'))

    it('moves focus inside the drawer on open', async () => {
      const outside = document.createElement('button')
      document.body.appendChild(outside)
      outside.focus()

      const wrapper = await mountSuspended(Drawer, {
        attachTo: document.body,
        props: { open: false, portal: false, title: 'Title', close: true }
      })
      await wrapper.setProps({ open: true })
      await new Promise(resolve => setTimeout(resolve, 20))

      const content = document.querySelector<HTMLElement>('[data-slot="content"]')!
      expect(content).toBeTruthy()
      expect(content.contains(document.activeElement)).toBe(true)
      expect(document.activeElement).toBe(tabbables(content)[0])

      wrapper.unmount()
      outside.remove()
    })

    it('focuses the content itself when it has nothing tabbable', async () => {
      const wrapper = await mountSuspended(Drawer, {
        attachTo: document.body,
        props: { open: false, portal: false, title: 'Title', handle: false }
      })
      await wrapper.setProps({ open: true })
      await new Promise(resolve => setTimeout(resolve, 20))

      const content = document.querySelector<HTMLElement>('[data-slot="content"]')!
      expect(document.activeElement).toBe(content)

      wrapper.unmount()
    })

    it('keeps focus inside when focus leaves the drawer', async () => {
      const outside = document.createElement('button')
      document.body.appendChild(outside)

      const wrapper = await mountSuspended(Drawer, {
        attachTo: document.body,
        props: { open: false, portal: false, title: 'Title', close: true }
      })
      await wrapper.setProps({ open: true })
      await new Promise(resolve => setTimeout(resolve, 20))

      const content = document.querySelector<HTMLElement>('[data-slot="content"]')!
      outside.focus()
      await new Promise(resolve => setTimeout(resolve, 20))
      expect(content.contains(document.activeElement)).toBe(true)

      wrapper.unmount()
      outside.remove()
    })

    it('calls a content.onOpenAutoFocus handler once and keeps the focus it set', async () => {
      let calls = 0
      const wrapper = await mountSuspended(Drawer, {
        attachTo: document.body,
        props: {
          open: false,
          portal: false,
          title: 'Title',
          close: true,
          content: {
            onOpenAutoFocus: () => {
              calls++
              document.querySelector<HTMLInputElement>('[data-slot="content"] input')?.focus()
            }
          }
        },
        slots: { body: () => h('input', { 'data-test': 'field' }) }
      })
      await wrapper.setProps({ open: true })
      await new Promise(resolve => setTimeout(resolve, 20))

      expect(calls).toBe(1)
      expect(document.activeElement?.getAttribute('data-test')).toBe('field')
      wrapper.unmount()
    })

    it('closes on Escape', async () => {
      const wrapper = await mountSuspended(Drawer, {
        attachTo: document.body,
        props: { open: false, portal: false, title: 'Title', close: true }
      })
      await wrapper.setProps({ open: true })
      await new Promise(resolve => setTimeout(resolve, 20))

      const content = document.querySelector<HTMLElement>('[data-slot="content"]')!
      content.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      await new Promise(resolve => setTimeout(resolve, 20))

      expect(wrapper.emitted('update:open')?.some(e => e[0] === false)).toBe(true)
      wrapper.unmount()
    })
  })

  it('does not disable outside pointer events with `noBodyStyles`', async () => {
    const wrapper = await mountSuspended(Drawer, { props: { open: true, portal: false } })
    expect(wrapper.findComponent({ name: 'DialogContent' }).props('disableOutsidePointerEvents')).toBeUndefined()

    await wrapper.setProps({ noBodyStyles: true })
    expect(wrapper.findComponent({ name: 'DialogContent' }).props('disableOutsidePointerEvents')).toBe(false)

    await wrapper.setProps({ content: { disableOutsidePointerEvents: true } })
    expect(wrapper.findComponent({ name: 'DialogContent' }).props('disableOutsidePointerEvents')).toBe(true)
  })

  it('emits `after:enter` and `after:leave` once the animation ends', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const wrapper = await mountSuspended(Drawer, { props: { open: false, portal: false } })

    vi.advanceTimersByTime(500)
    expect(wrapper.emitted('after:leave')).toBeUndefined()

    await wrapper.setProps({ open: true })
    vi.advanceTimersByTime(500)
    expect(wrapper.emitted('after:enter')).toHaveLength(1)

    await wrapper.setProps({ open: false })
    vi.advanceTimersByTime(500)
    expect(wrapper.emitted('after:leave')).toHaveLength(1)
    vi.useRealTimers()
  })
})
