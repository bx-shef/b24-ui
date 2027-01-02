import { describe, it, expect, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { renderEach } from '../component-render'
import Button from '../../src/runtime/components/Button.vue'
import Slideover from '../../src/runtime/components/Slideover.vue'
import theme from '#build/b24ui/slideover'
import SignIcon from '@bitrix24/b24icons-vue/main/SignIcon'

describe('Slideover', () => {
  const sides = Object.keys(theme.variants.side) as any

  const props = { open: true, portal: false }

  it('keeps internal actions and close together beside the title', async () => {
    const wrapper = await mountSuspended(Slideover, {
      props: { ...props, inset: true, title: 'Settings', description: 'Details', b24ui: { actions: 'custom-actions' } },
      slots: { actions: () => 'Help' }
    })
    const actions = wrapper.get('[data-slot="header"] > .custom-actions')
    expect(actions.text()).toContain('Help')
    expect(actions.get('[data-slot="close"]').classes()).toContain('ui-btn-xs')
    expect(wrapper.get('[data-slot="header"]').attributes('data-close-only')).toBeUndefined()
  })

  renderEach(Slideover, [
    // Props
    ['with open', { props }],
    ['with title', { props: { ...props, title: 'Title' } }],
    ['with description', { props: { ...props, title: 'Title', description: 'Description' } }],
    ...sides.map((side: string) => [`with ${side} side`, { props: { ...props, side, title: 'Title', description: 'Description' } }]),
    ...sides.map((side: string) => [`with ${side} side inset`, { props: { ...props, side, inset: true, title: 'Title', description: 'Description' } }]),
    ['without overlay', { props: { ...props, overlay: false, title: 'Title', description: 'Description' } }],
    ['without transition', { props: { ...props, transition: false, title: 'Title', description: 'Description' } }],
    ['without close', { props: { ...props, close: false, title: 'Title', description: 'Description' } }],
    ['with closeIcon', { props: { ...props, closeIcon: SignIcon } }],
    ['with class', { props: { ...props, class: 'bg-red-500' } }],
    ['with b24ui', { props: { ...props, b24ui: { close: 'end-2' } } }],
    // Slots
    ['with default slot', { props, slots: { default: () => 'Default slot' } }],
    ['with content slot', { props, slots: { content: () => 'Content slot' } }],
    ['with header slot', { props, slots: { header: () => 'Header slot' } }],
    ['with title slot', { props, slots: { title: () => 'Title slot' } }],
    ['with description slot', { props, slots: { description: () => 'Description slot' } }],
    ['with actions slot', { props, slots: { actions: () => 'Actions slot' } }],
    ['with close slot', { props, slots: { close: () => 'Close slot' } }],
    ['with body slot', { props, slots: { body: () => 'Body slot' } }],
    ['with footer slot', { props, slots: { footer: () => 'Footer slot' } }],
    // `side` x `inset` x `useFooter` (which the component derives from the
    // presence of the `footer` slot). These five combinations each had their
    // own compound variant in the theme, and the matrix reached none of them.
    ...sides.map((side: string) => [`with ${side} side inset and footer slot`, { props: { ...props, side, inset: true, title: 'Title' }, slots: { footer: () => 'Footer slot' } }]),
    ['with bottom side and footer slot', { props: { ...props, side: 'bottom', title: 'Title' }, slots: { footer: () => 'Footer slot' } }]
  ])

  it('keeps external actions in the dialog and separate from header actions', async () => {
    const wrapper = await mountSuspended(Slideover, {
      props: { ...props, title: 'Заказы', sheet: 'narrow' },
      slots: {
        'external-actions': ({ close }) => h('button', { type: 'button', onClick: close }, 'Готово'),
        'actions': () => h('button', 'Настроить')
      }
    })

    const group = wrapper.get('[role="dialog"] [data-slot="externalActions"]')
    expect(group.get('[data-slot="close"]').attributes('aria-label')).toBeTruthy()
    expect(group.text()).toBe('Готово')
    expect(wrapper.get('[data-slot="header"]').text()).toContain('Настроить')
    expect(await axe(wrapper.element)).toHaveNoViolations()
    await group.get('button:last-child').trigger('click')
    expect(wrapper.emitted('update:open')).toContainEqual([false])
  })

  it('allows independent actions with a custom body and no close button', async () => {
    const wrapper = await mountSuspended(Slideover, {
      props: { ...props, title: 'Заказы', close: false, sheet: false },
      slots: {
        'external-actions': () => h('button', 'Печать'),
        'content': () => h('section', 'Список')
      }
    })

    expect(wrapper.find('[data-slot="close"]').exists()).toBe(false)
    await wrapper.get('[data-slot="externalActions"] button').trigger('click')
    expect(wrapper.emitted('update:open')).toBeUndefined()
    expect(wrapper.get('section').text()).toBe('Список')
  })

  it('reveals a partially clipped action on focus without scrolling the panel', async () => {
    const wrapper = await mountSuspended(Slideover, {
      props: { ...props, title: 'Заказы' },
      slots: { 'external-actions': () => h('button', 'Печать') }
    })

    const group = wrapper.get('[data-slot="externalActions"]').element
    const button = group.querySelector<HTMLButtonElement>('button:last-child')!
    vi.spyOn(group, 'getBoundingClientRect').mockReturnValue(new DOMRect(18, 4, 284, 36))
    vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(new DOMRect(278, 4, 44, 36))
    button.focus()
    expect(group.scrollLeft).toBe(20)
    expect(group.scrollTop).toBe(0)
    expect(wrapper.get('[role="dialog"]').element.scrollLeft).toBe(0)
  })

  it.each([true, 'narrow'] as const)('keeps a text-only custom close visible with sheet=%s', async (sheet) => {
    const wrapper = await mountSuspended(Slideover, {
      props: { ...props, title: 'Заказы', sheet, close: false },
      slots: { close: () => h(Button, { label: 'Закрыть' }) }
    })

    const group = wrapper.get('[data-slot="externalActions"]')
    const button = group.get('button')
    expect(button.get('[data-slot="label"]').text()).toBe('Закрыть')
    expect(group.classes().join(' ')).not.toContain('[data-slot=label]')
    expect(button.classes()).toContain(sheet === true ? 'max-md:min-w-fit' : 'max-[481px]:min-w-fit')
    expect(button.get('[data-slot="label"]').classes().join(' ')).not.toContain(':hidden')
    await button.trigger('click')
    expect(wrapper.emitted('update:open')).toContainEqual([false])
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(Slideover, {
      props: {
        ...props,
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

    const wrapper = await mountSuspended(Slideover, {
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

    const wrapper = await mountSuspended(Slideover, {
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

  describe('SSR', () => {
    const TITLE = 'SSR Slideover Content'

    // `renderToString` reproduces the `useMounted()` gate in reka's `Teleport`
    // (false on the server), so this asserts the real server-rendered output.
    async function renderSSR(props: Record<string, any>) {
      const ctx: Record<string, any> = {}
      const html = await renderToString(createSSRApp(() => h(Slideover as any, props)), ctx)
      return html + JSON.stringify(ctx.teleports ?? {})
    }

    it('does not render content during SSR by default', async () => {
      expect(await renderSSR({ open: true, portal: false, title: TITLE })).not.toContain(TITLE)
    })

    it('renders an open slideover during SSR when unmountOnHide is false and portal is disabled', async () => {
      expect(await renderSSR({ open: true, portal: false, unmountOnHide: false, title: TITLE })).toContain(TITLE)
    })

    it('keeps a closed slideover in the SSR output when unmountOnHide is false (SEO)', async () => {
      expect(await renderSSR({ open: false, portal: false, unmountOnHide: false, title: TITLE })).toContain(TITLE)
    })

    it('does not force content into SSR when the portal is enabled', async () => {
      expect(await renderSSR({ open: true, unmountOnHide: false, title: TITLE })).not.toContain(TITLE)
    })
  })
})
