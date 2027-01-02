import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { renderEach } from '../component-render'
import Modal from '../../src/runtime/components/Modal.vue'
import Slideover from '../../src/runtime/components/Slideover.vue'
import Cross30Icon from '@bitrix24/b24icons-vue/actions/Cross30Icon'

describe('Modal', () => {
  const props = { open: true, portal: false }

  it('keeps internal actions and close together beside the title', async () => {
    const wrapper = await mountSuspended(Modal, {
      props: { ...props, title: 'Settings', description: 'Details', b24ui: { actions: 'custom-actions' } },
      slots: { actions: () => 'Help' }
    })
    const actions = wrapper.get('[data-slot="header"] > .custom-actions')
    expect(actions.text()).toContain('Help')
    expect(actions.get('[data-slot="close"]').classes()).toContain('ui-btn-xs')
    expect(wrapper.get('[data-slot="header"]').attributes('data-close-only')).toBeUndefined()
  })

  renderEach(Modal, [
    // Props
    ['with open', { props }],
    ['with title', { props: { ...props, title: 'Title' } }],
    ['with description', { props: { ...props, title: 'Title', description: 'Description' } }],
    ['with fullscreen', { props: { ...props, fullscreen: true, title: 'Title', description: 'Description' } }],
    ['without overlay', { props: { ...props, overlay: false, title: 'Title', description: 'Description' } }],
    ['without transition', { props: { ...props, transition: false, title: 'Title', description: 'Description' } }],
    ['with scrollable', { props: { ...props, scrollable: true, title: 'Title', description: 'Description' } }],
    ['with scrollable and fullscreen', { props: { ...props, scrollable: true, fullscreen: true, title: 'Title', description: 'Description' } }],
    ['with scrollable and without overlay', { props: { ...props, scrollable: true, overlay: false, title: 'Title', description: 'Description' } }],
    ['without close', { props: { ...props, close: false, title: 'Title', description: 'Description' } }],
    ['with closeIcon', { props: { ...props, closeIcon: Cross30Icon } }],
    ['with class', { props: { ...props, class: 'bg-base-100' } }],
    ['with b24ui', { props: { ...props, b24ui: { close: 'end-2' } } }],
    // Slots
    ['with default slot', { props, slots: { default: () => 'Default slot' } }],
    ['with content slot', { props, slots: { content: () => 'Content slot' } }],
    ['with header slot', { props, slots: { header: () => 'Header slot' } }],
    ['with title slot', { props, slots: { title: () => 'Title slot' } }],
    ['with description slot', { props, slots: { description: () => 'Description slot' } }],
    ['with actions slot', { props, slots: { actions: () => 'Actions slot' } }],
    // The header is what holds the `actions` slot, and every other reason to
    // render it is off here. It used to be missing from that `v-if`, so an
    // `actions` slot on its own rendered nothing — the case above did not show
    // it, because `close` defaults to `true` and kept the header alive.
    // `Slideover` had the same hole and was reached by its default fixture:
    // with `side: 'bottom'` its close button is external, so no header.
    ['with actions slot and without close', { props: { ...props, close: false }, slots: { actions: () => 'Actions slot' } }],
    ['with close slot', { props, slots: { close: () => 'Close slot' } }],
    ['with body slot', { props, slots: { body: () => 'Body slot' } }],
    ['with footer slot', { props, slots: { footer: () => 'Footer slot' } }]
  ])

  it('keeps a single backdrop when a Slideover opens a scrollable Modal', async () => {
    const wrapper = await mountSuspended(Slideover, {
      props: { open: true, portal: false, title: 'Parent' },
      slots: { body: () => h(Modal, { open: true, portal: false, scrollable: true, title: 'Child' }) }
    })

    try {
      const overlays = wrapper.findAll<HTMLElement>('[data-slot="overlay"]')
      expect(overlays).toHaveLength(2)
      const [parent, child] = overlays.map(node => node.element)
      expect(parent!.style.background).toBe('')
      expect(child!.style.background).toBe('transparent')
      expect(child!.style.backdropFilter).toBe('none')
      expect(child!.style.opacity).toBe('')
      expect(child!.querySelector('[role="dialog"]')).toBeTruthy()

      await wrapper.setProps({ overlay: false })
      const remaining = wrapper.get<HTMLElement>('[data-slot="overlay"]').element
      expect(remaining.style.background).toBe('')
      expect(remaining.style.backdropFilter).toBe('')
    } finally {
      wrapper.unmount()
    }
  })

  it.each(['on', 'auto'] as const)('keeps scroll without parent blur when overlay is disabled (%s)', async (overlayBlur) => {
    const wrapper = await mountSuspended(Modal, {
      props: { open: true, portal: false, scrollable: true, overlay: false, overlayBlur, title: 'Parent' },
      slots: { body: () => h(Slideover, { open: true, portal: false, overlayBlur: 'on', title: 'Child' }) }
    })

    try {
      const [parent, child] = wrapper.findAll('[data-slot="overlay"]')
      expect(parent!.classes()).toContain('overflow-y-auto')
      expect(parent!.classes().join(' ')).not.toContain('backdrop-blur')
      expect(child!.classes()).toContain('backdrop-blur-sm')
      expect(child!.element.getAttribute('style') || '').not.toContain('background: transparent')
    } finally {
      wrapper.unmount()
    }
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(Modal, {
      props: {
        open: true,
        portal: false,
        title: 'Modal Title',
        description: 'This is a modal description'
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

    const wrapper = await mountSuspended(Modal, {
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

    const wrapper = await mountSuspended(Modal, {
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

  // #296 review: the restore must not treat any `data-state="closed"` ancestor as the
  // closed overlay — collapsed accordion items and tabs carry it too.
  it('leaves focus on a control inside a collapsed item outside the modal', async () => {
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()
    const item = document.createElement('div')
    item.setAttribute('data-state', 'closed')
    const accordionTrigger = document.createElement('button')
    item.appendChild(accordionTrigger)
    document.body.appendChild(item)

    const wrapper = await mountSuspended(Modal, {
      props: { open: false, portal: false, title: 'Title' }
    })
    await wrapper.setProps({ open: true })
    await wrapper.setProps({ open: false })
    accordionTrigger.focus()
    await new Promise(resolve => setTimeout(resolve, 20))

    expect(document.activeElement).toBe(accordionTrigger)
    trigger.remove()
    item.remove()
  })

  describe('SSR', () => {
    const TITLE = 'SSR Modal Content'

    // `renderToString` reproduces the `useMounted()` gate in reka's `Teleport`
    // (false on the server), so this asserts the real server-rendered output.
    async function renderSSR(props: Record<string, any>) {
      const ctx: Record<string, any> = {}
      const html = await renderToString(createSSRApp(() => h(Modal as any, props)), ctx)
      return html + JSON.stringify(ctx.teleports ?? {})
    }

    it('does not render content during SSR by default', async () => {
      expect(await renderSSR({ open: true, portal: false, title: TITLE })).not.toContain(TITLE)
    })

    it('renders an open modal during SSR when unmountOnHide is false and portal is disabled', async () => {
      expect(await renderSSR({ open: true, portal: false, unmountOnHide: false, title: TITLE })).toContain(TITLE)
    })

    it('keeps a closed modal in the SSR output when unmountOnHide is false (SEO)', async () => {
      expect(await renderSSR({ open: false, portal: false, unmountOnHide: false, title: TITLE })).toContain(TITLE)
    })

    it('does not force content into SSR when the portal is enabled', async () => {
      expect(await renderSSR({ open: true, unmountOnHide: false, title: TITLE })).not.toContain(TITLE)
    })
  })
})
