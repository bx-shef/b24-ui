import { describe, it, expect, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { defineComponent, h, nextTick, ref, onMounted } from 'vue'
import { useOverlay } from '../../src/runtime/composables/useOverlay'
import OverlayProvider from '../../src/runtime/components/OverlayProvider.vue'
import Theme from '../../src/runtime/components/Theme.vue'
import Drawer from '../../src/runtime/components/Drawer.vue'
import Modal from '../../src/runtime/components/Modal.vue'
import PromoModal from '../../src/runtime/components/PromoModal.vue'
import { renderEach } from '../component-render'

// happy-dom applies the exit styles but does not run CSS animations.
async function finishExit(dialog: Element) {
  await nextTick()
  if (!dialog.isConnected) return
  const animationName = getComputedStyle(dialog).animationName || 'none'
  dialog.dispatchEvent(Object.assign(new Event('animationend'), { animationName }))
  await nextTick()
}

describe('PromoModal', () => {
  const props = {
    open: true,
    portal: false,
    title: 'Meeting notes',
    subtitle: 'Review your tasks',
    description: 'Check the list before sharing.',
    actions: [
      { label: 'Review', color: 'air-primary' as const },
      { label: 'Later', color: 'air-tertiary-no-accent' as const }
    ]
  }

  renderEach(PromoModal, [
    ['with character', { props }],
    ['with slots', {
      props: { ...props, b24ui: { title: 'custom-title' } },
      slots: { character: () => 'Mascot', body: () => 'Custom text' }
    }]
  ])

  it('shows a static error above the message and closes on acknowledgement', async () => {
    const wrapper = await mountSuspended(PromoModal, {
      props: { ...props, variant: 'error', characterPosition: 'end', actions: [{ label: 'OK', color: 'air-primary' }] },
      attachTo: document.body
    })
    const dialog = wrapper.get('[role="dialog"]')
    expect(dialog.get('[data-slot="errorIllustration"]').attributes('aria-hidden')).toBe('true')
    expect(dialog.find('[data-slot="cornflower"]').exists()).toBe(false)
    expect(dialog.get('[data-slot="root"]').classes()).toContain('flex-col')
    expect(await axe(dialog.element)).toHaveNoViolations()
    await dialog.get('[data-slot="footer"] [data-slot="actions"] button').trigger('click')
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })

  it('supports custom, hidden and omitted error content', async () => {
    const wrapper = await mountSuspended(PromoModal, {
      props: { ...props, variant: 'error', description: undefined },
      slots: { character: () => 'Custom illustration' }
    })
    expect(wrapper.get('[data-slot="character"]').text()).toBe('Custom illustration')
    expect(wrapper.find('[data-slot="errorIllustration"]').exists()).toBe(false)
    expect(wrapper.find('[data-slot="message"]').exists()).toBe(false)
    await wrapper.setProps({ character: false })
    expect(wrapper.get('[data-slot="root"]').classes()).toContain('pt-10')
    expect(wrapper.find('[data-slot="character"]').exists()).toBe(false)
  })

  it.each([0, 1])('calls only action %i and closes once', async (index) => {
    const actions = props.actions.map(action => ({ ...action, onClick: vi.fn() }))
    const wrapper = await mountSuspended(PromoModal, { props: { ...props, actions }, attachTo: document.body })
    const buttons = wrapper.findAll('[data-slot="footer"] [data-slot="actions"] button')
    await buttons[index]!.trigger('click')
    expect(actions[index]!.onClick).toHaveBeenCalledOnce()
    expect(actions[1 - index]!.onClick).not.toHaveBeenCalled()
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })

  it('respects closeOnClick and preventDefault for individual actions', async () => {
    const click = vi.fn()
    const actions = [
      { label: 'Preview', closeOnClick: false, onClick: click },
      { label: 'Validate', onClick: [click, (event: MouseEvent) => event.preventDefault()] },
      { label: 'Done' }
    ]
    const wrapper = await mountSuspended(PromoModal, { props: { ...props, actions }, attachTo: document.body })
    const buttons = wrapper.findAll('[data-slot="footer"] [data-slot="actions"] button')
    await buttons[0]!.trigger('click')
    await buttons[1]!.trigger('click')
    expect(click).toHaveBeenCalledTimes(2)
    expect(wrapper.emitted('update:open')).toBeUndefined()
    await buttons[2]!.trigger('click')
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })

  it('keeps the pending action disabled when buttons change order', async () => {
    let finish!: () => void
    const pending = new Promise<void>((resolve) => {
      finish = resolve
    })
    const save = { key: 1, label: 'Save', loadingAuto: true, closeOnClick: false, onClick: () => pending }
    const cancel = { label: 'Cancel', loadingAuto: true }
    const wrapper = await mountSuspended(PromoModal, { props: { ...props, actions: [save, cancel] }, attachTo: document.body })
    const buttons = () => wrapper.findAll('[data-slot="footer"] [data-slot="actions"] button')
    await buttons()[0]!.trigger('click')
    await wrapper.setProps({ actions: [cancel, save] })
    expect(buttons()[0]!.attributes('disabled')).toBeUndefined()
    expect(buttons()[1]!.attributes('disabled')).toBeDefined()
    finish()
    await vi.waitFor(() => expect(buttons()[1]!.attributes('disabled')).toBeUndefined())
  })

  it('forwards prevented dismissal from the modal', async () => {
    const wrapper = await mountSuspended(PromoModal, { props: { ...props, dismissible: false }, attachTo: document.body })
    wrapper.getComponent(Modal).vm.$emit('close:prevent')
    expect(wrapper.emitted('close:prevent')).toHaveLength(1)
    expect(wrapper.emitted('update:open')).toBeUndefined()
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

    expect(wrapper.get('[data-slot="cornflowerWrapper"]').classes()).toContain('overflow-clip')
    expect(wrapper.find('[data-slot="subtitle"]').exists()).toBe(slot === 'actions')
    expect(wrapper.find('[data-slot="footer"] [data-slot="actions"]').exists()).toBe(slot === 'actions')
    expect(wrapper.findAll('button').map(button => button.text())).not.toContain(props.actions[0]!.label)
    await wrapper.get('.custom').trigger('click')
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })

  it('replaces the complete illustration through the character slot', async () => {
    const wrapper = await mountSuspended(PromoModal, {
      props,
      slots: { character: () => h('span', 'Mascot') },
      attachTo: document.body
    })
    expect(wrapper.get('[data-slot="character"]').text()).toBe('Mascot')
    expect(wrapper.get('[data-slot="character"]').classes()).not.toContain('overflow-clip')
    expect(wrapper.find('[data-slot="cornflower"]').exists()).toBe(false)
  })

  it('clips the rotating fallback even when the character slot renders nothing', async () => {
    const wrapper = await mountSuspended(PromoModal, {
      props,
      slots: { character: () => [] },
      attachTo: document.body
    })
    const svg = wrapper.get('[data-slot="cornflower"]')
    expect(svg.element.parentElement?.classList.contains('overflow-clip')).toBe(true)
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

  it.each([false, true])('closes a bound dialog once (mobile: %s)', async (mobile) => {
    const matchMedia = window.matchMedia.bind(window)
    const media = vi.spyOn(window, 'matchMedia').mockImplementation(query =>
      matchMedia(mobile && query.includes('min-width') ? '(min-width: 9999px)' : query)
    )
    const open = ref(false)
    const leave = vi.fn()
    const Host = defineComponent(() => () => h(PromoModal, {
      ...props,
      'open': open.value,
      'onUpdate:open': (value: boolean) => { open.value = value },
      'onAfter:leave': leave
    }))
    try {
      const wrapper = await mountSuspended(Host, { attachTo: document.body })
      open.value = true
      await nextTick()
      expect(wrapper.find('[data-slot="handle"]').exists()).toBe(mobile)
      if (!mobile) expect(wrapper.getComponent(Modal).props('unmountOnHide')).toBe(true)
      const dialog = wrapper.get('[role="dialog"]').element
      await wrapper.get('button[data-slot="close"]').trigger('click')
      await finishExit(dialog)
      expect(open.value).toBe(false)
      await vi.waitFor(() => {
        expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
        expect(leave).toHaveBeenCalledTimes(1)
      })
    } finally {
      media.mockRestore()
    }
  })

  it('applies modal options without giving up control of the dialog', async () => {
    const modal = {
      overlayBlur: 'off' as const, transition: false, scrollable: true, dismissible: false, scrollbarThin: false,
      open: false, close: false, title: 'Wrong title', unmountOnHide: false
    }
    const wrapper = await mountSuspended(PromoModal, {
      props: { ...props, overlayBlur: 'on', modal, drawer: { handleOnly: true, overlay: false } },
      attachTo: document.body
    })
    const panel = wrapper.getComponent(Modal)
    expect(panel.props()).toMatchObject({
      open: true, close: true, title: props.title, unmountOnHide: true, overlay: true,
      overlayBlur: 'off', transition: false, scrollable: true, dismissible: false, scrollbarThin: false
    })
    expect(wrapper.get('[data-slot="overlay"]').classes()).not.toContain('backdrop-blur-sm')
    await wrapper.setProps({ modal: undefined })
    expect(panel.props()).toMatchObject({ overlayBlur: 'on', dismissible: true, transition: true })
    expect(wrapper.get('[data-slot="overlay"]').classes()).toContain('backdrop-blur-sm')
    expect(panel.props('scrollable')).toBe(true)
    const dialog = wrapper.get('[role="dialog"]').element
    await wrapper.setProps({ open: false })
    await finishExit(dialog)
    await wrapper.setProps({ open: true })
    expect(panel.props('scrollable')).toBe(false)
  })

  it('applies only drawer options on mobile and falls back to shared settings', async () => {
    const matchMedia = window.matchMedia.bind(window)
    const media = vi.spyOn(window, 'matchMedia').mockImplementation(query =>
      matchMedia(query.includes('min-width') ? '(min-width: 9999px)' : query)
    )
    try {
      const drawer = { overlayBlur: 'on' as const, handleOnly: true, handle: false, dismissible: true, open: false, side: 'left', inset: true }
      const wrapper = await mountSuspended(PromoModal, {
        props: { ...props, dismissible: false, overlayBlur: 'off', modal: { overlay: false }, drawer },
        attachTo: document.body
      })
      const panel = wrapper.getComponent(Drawer)
      expect(wrapper.get('[role="dialog"]').classes()).toContain('after:hidden')
      expect(wrapper.get('[data-slot="container"]').attributes('data-reka-swipe-ignore')).toBe('')
      expect(wrapper.get('[data-slot="handle"]').element.closest('[data-reka-swipe-ignore]')).toBeNull()
      expect(panel.props()).toMatchObject({
        open: true, close: true, side: 'bottom', inset: false, overlay: true, overlayBlur: 'on',
        handleOnly: true, handle: true, dismissible: true
      })
      expect(wrapper.get('[data-slot="overlay"]').classes()).toContain('backdrop-blur-sm')
      await wrapper.setProps({ drawer: { handle: false } })
      expect(panel.props()).toMatchObject({ overlayBlur: 'off', dismissible: false })
      expect(wrapper.find('[data-slot="handle"]').exists()).toBe(false)
      expect(wrapper.get('[data-slot="container"]').attributes('data-reka-swipe-ignore')).toBeUndefined()
      expect(wrapper.get('[data-slot="message"]').element.closest('[data-reka-swipe-ignore]')).not.toBeNull()
      expect(wrapper.get('[data-slot="footer"] button').element.closest('[data-reka-swipe-ignore]')).not.toBeNull()
    } finally {
      media.mockRestore()
    }
  })

  it('preserves input on resize and applies the new panel options on reopening', async () => {
    const matchMedia = window.matchMedia.bind(window)
    const desktop = matchMedia('(min-width: 1px)')
    const media = vi.spyOn(window, 'matchMedia').mockImplementation(query =>
      query.includes('min-width: 768px') ? desktop : matchMedia(query)
    )
    try {
      const wrapper = await mountSuspended(PromoModal, {
        props: { ...props, modal: { overlayBlur: 'off' }, drawer: { overlayBlur: 'on', handleOnly: true } },
        slots: { body: () => h('input') },
        attachTo: document.body
      })
      const input = wrapper.get('input').element
      await wrapper.setProps({ modal: { overlayBlur: 'off', scrollable: true } })
      expect(wrapper.getComponent(Modal).props('scrollable')).toBe(false)
      expect(wrapper.get('[data-slot="root"]').classes()).toContain('flex-row-reverse')
      desktop.dispatchEvent(Object.assign(new Event('change'), { matches: false }))
      await nextTick()
      expect(wrapper.get('[data-slot="root"]').classes()).toContain('flex-col')
      expect(wrapper.get('input').element).toBe(input)
      expect(wrapper.getComponent(Modal).props('overlayBlur')).toBe('off')
      const dialog = wrapper.get('[role="dialog"]').element
      await wrapper.setProps({ open: false })
      await finishExit(dialog)
      await wrapper.setProps({ open: true })
      expect(wrapper.getComponent(Drawer).props()).toMatchObject({ overlayBlur: 'on', handleOnly: true })
    } finally {
      media.mockRestore()
    }
  })

  it('mounts mobile content once and ignores a late leave after reopening', async () => {
    const matchMedia = window.matchMedia.bind(window)
    const media = vi.spyOn(window, 'matchMedia').mockImplementation(query =>
      matchMedia(query.includes('min-width') ? '(min-width: 9999px)' : query)
    )
    const mounted = vi.fn()
    const Body = defineComponent(() => {
      onMounted(mounted)
      return () => h('input')
    })
    try {
      const wrapper = await mountSuspended(PromoModal, {
        props: { ...props, dismissible: false },
        slots: { body: () => h(Body) },
        attachTo: document.body
      })
      const drawer = wrapper.getComponent(Drawer)
      expect(drawer.props('dismissible')).toBe(false)
      drawer.vm.$emit('close:prevent')
      expect(wrapper.emitted('close:prevent')).toHaveLength(1)
      expect(mounted).toHaveBeenCalledTimes(1)
      // Ignore a close request, then accept a close and interrupt it by reopening.
      await wrapper.get('button[data-slot="close"]').trigger('click')
      expect(wrapper.emitted('update:open')).toEqual([[false]])
      await wrapper.setProps({ open: false })
      await wrapper.setProps({ open: true })
      const dialog = wrapper.get('[role="dialog"]').element
      await wrapper.setProps({ open: false })
      expect(wrapper.emitted('after:leave')).toBeUndefined()
      await finishExit(dialog)
      expect(wrapper.emitted('after:leave')).toHaveLength(1)
    } finally {
      media.mockRestore()
    }
  })

  it.each([
    ['horizontal', undefined, 'flex-row-reverse'],
    ['vertical', undefined, 'flex-col'],
    ['vertical', 'start', 'flex-row'],
    ['vertical', 'end', 'flex-row-reverse'],
    ['horizontal', 'top', 'flex-col']
  ] as const)('lays out %s with position %s', async (orientation, characterPosition, direction) => {
    const wrapper = await mountSuspended(PromoModal, { props: { ...props, orientation, characterPosition } })
    expect(wrapper.get('[data-slot="root"]').classes()).toContain(direction)
  })

  it('resolves defaults through Theme and lets explicit props override it', async () => {
    const explicit = ref(false)
    const wrapper = await mountSuspended(Theme, {
      props: { props: { promoModal: { character: false, size: 'sm', animation: false } } },
      slots: { default: () => h(PromoModal, { ...props, ...(explicit.value ? { character: true, size: 'lg' as const } : {}) }) }
    })
    expect(wrapper.get('[role="dialog"]').classes()).toContain('max-w-xl')
    expect(wrapper.find('[data-slot="character"]').exists()).toBe(false)
    explicit.value = true
    await nextTick()
    expect(wrapper.get('[role="dialog"]').classes()).toContain('max-w-5xl')
    const flower = wrapper.get('[data-slot="cornflower"]')
    expect(flower.attributes('class')).not.toContain('animate-')
    expect(flower.get('path').attributes('class')).not.toContain('animate-')
    expect(flower.get('stop').attributes('stop-color')).toContain('--b24ui-promo-start')
  })

  it('removes custom decoration and preserves the accessible name with custom headings', async () => {
    const wrapper = await mountSuspended(PromoModal, {
      props: { ...props, subtitle: undefined, animation: false },
      slots: {
        character: () => h('button', 'Decorative'),
        title: ({ title }) => h('strong', title),
        subtitle: () => 'Custom subtitle',
        body: () => 'Custom body'
      }
    })
    const decoration = wrapper.get('[data-slot="character"]')
    expect(decoration.attributes()).toMatchObject({ 'inert': '', 'aria-hidden': 'true' })
    expect(wrapper.get('[data-slot="header"] [data-slot="title"]').text()).toBe(props.title)
    expect(wrapper.get('[data-slot="root"] strong').text()).toBe(props.title)
    expect(wrapper.get('[data-slot="subtitle"]').text()).toBe('Custom subtitle')
    expect(wrapper.text()).not.toContain(props.description)
    await wrapper.setProps({ character: false })
    expect(wrapper.find('[data-slot="character"]').exists()).toBe(false)
    expect(wrapper.get('[data-slot="root"]').classes()).toContain('gap-0')
  })

  it.each([false, true])('enters once per opening and restores trigger focus (mobile %s)', async (mobile) => {
    const matchMedia = window.matchMedia.bind(window)
    const media = vi.spyOn(window, 'matchMedia').mockImplementation(query =>
      matchMedia(mobile && query.includes('min-width') ? '(min-width: 9999px)' : query)
    )
    try {
      const wrapper = await mountSuspended(PromoModal, {
        props: { ...props, open: undefined, modal: { transition: false }, characterPosition: 'start', b24ui: { overlay: 'promo-overlay', handle: 'promo-handle' } },
        slots: { default: () => h('button', { id: 'promo-trigger' }, 'Open'), character: () => h('a', { href: '#' }, 'Hidden') },
        attachTo: document.body
      })
      const trigger = wrapper.get('#promo-trigger')
      ;(trigger.element as HTMLElement).focus()
      await trigger.trigger('click')
      const dialog = wrapper.get('[role="dialog"]')
      expect(wrapper.get('[data-slot="overlay"]').classes()).toContain('promo-overlay')
      expect(wrapper.find('.promo-handle').exists()).toBe(mobile)
      expect(wrapper.get('[data-slot="root"]').classes()).toContain(mobile ? 'flex-col' : 'flex-row')
      await vi.waitFor(() => expect(document.activeElement).toBe(wrapper.get('[data-slot="close"]').element))
      await wrapper.setProps({ size: 'lg' })
      await vi.waitFor(() => expect(wrapper.emitted('after:enter')).toHaveLength(1))
      expect(await axe(dialog.element)).toHaveNoViolations()
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      await finishExit(dialog.element)
      await vi.waitFor(() => expect(document.activeElement).toBe(trigger.element))
      await trigger.trigger('click')
      await vi.waitFor(() => expect(wrapper.emitted('after:enter')).toHaveLength(2))
      wrapper.unmount()
    } finally {
      media.mockRestore()
    }
  })

  it('keeps class on the trigger and gives simultaneous flowers different gradients', async () => {
    const wrapper = await mountSuspended(defineComponent(() => () => h('div', [
      h(PromoModal, { ...props, open: undefined, defaultOpen: true, class: 'trigger-only', b24ui: { content: 'first-panel' } }, () => h('button', 'Show')),
      h(PromoModal, { ...props, class: 'second-panel' })
    ])))
    expect(wrapper.get('button.trigger-only').text()).toBe('Show')
    expect(wrapper.get('.first-panel').classes()).not.toContain('trigger-only')
    expect(wrapper.get('.second-panel').attributes('role')).toBe('dialog')
    const ids = wrapper.findAll('defs [id]').map(node => node.attributes('id'))
    expect(new Set(ids).size).toBe(2)
  })

  it('updates the accessible description as a conditional body appears and disappears', async () => {
    const custom = ref(false)
    const Host = defineComponent(() => () => h(PromoModal, props, custom.value ? { body: () => 'New body' } : {}))
    const wrapper = await mountSuspended(Host)
    const panel = wrapper.getComponent(Modal)
    expect(panel.props('description')).toBe(props.description)
    custom.value = true
    await nextTick()
    expect(panel.props('description')).toBeUndefined()
    custom.value = false
    await nextTick()
    expect(panel.props('description')).toBe(props.description)
  })

  it('allows the whole panel to grow in scrollable mode and reserves reading space otherwise', async () => {
    const wrapper = await mountSuspended(PromoModal, { props: { ...props, modal: { scrollable: true } } })
    expect(wrapper.get('[data-slot="contentWrapper"]').classes()).toContain('flex-none')
    expect(wrapper.get('[role="dialog"]').attributes('class')).not.toContain('max-h-[calc(100dvh-4rem)]')
    const fixed = await mountSuspended(PromoModal, { props })
    expect(fixed.get('[data-slot="contentWrapper"]').classes()).toContain('min-h-32')
    expect(fixed.get('[role="dialog"]').attributes('class')).toContain('overflow-y-auto')
  })

  it('settles a programmatic opening and unmounts the panel on leave', async () => {
    const Host = defineComponent(() => {
      const overlay = useOverlay()
      const promo = overlay.create(PromoModal, { props: { title: props.title, portal: false, character: false }, destroyOnClose: true })
      return () => h('div', [h('button', { onClick: () => promo.open() }, 'Show'), h(OverlayProvider)])
    })
    const wrapper = await mountSuspended(Host, { attachTo: document.body })
    await wrapper.get('button').trigger('click')
    const dialog = wrapper.get('[role="dialog"]')
    expect(dialog.find('[data-slot="footer"]').exists()).toBe(false)
    await dialog.get('[data-slot="close"]').trigger('click')
    await finishExit(dialog.element)
    await vi.waitFor(() => expect(wrapper.findComponent(PromoModal).exists()).toBe(false))
    wrapper.unmount()
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(PromoModal, { props, attachTo: document.body })
    expect(await axe(wrapper.get('[role="dialog"]').element)).toHaveNoViolations()
  })
})
