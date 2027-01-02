import { describe, expect, it } from 'vitest'
import { h, ref, nextTick } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { DrawerRoot, ToastProvider } from 'reka-ui'
import { localeContextInjectionKey } from '../../src/runtime/composables/useLocale'
import ar from '../../src/runtime/locale/ar'
import en from '../../src/runtime/locale/en'
import App from '../../src/runtime/components/App.vue'
import Header from '../../src/runtime/components/Header.vue'
import Page from '../../src/runtime/components/Page.vue'
import Chip from '../../src/runtime/components/Chip.vue'
import Drawer from '../../src/runtime/components/Drawer.vue'
import Toaster from '../../src/runtime/components/Toaster.vue'
import Slideover from '../../src/runtime/components/Slideover.vue'

describe('logical sides', () => {
  it('prefers named logical slots and keeps legacy DOM hooks and classes', async () => {
    const wrapper = await mountSuspended(Header, {
      props: { toggleSide: 'end', b24ui: { left: 'legacy', start: 'logical' } },
      slots: { start: () => 'Start', left: () => 'Legacy', end: () => 'End' }
    })
    const start = wrapper.get('[data-slot="left"]')
    expect(start.text()).toBe('Start')
    expect(start.classes()).toEqual(expect.arrayContaining(['legacy', 'logical']))
    expect(wrapper.get('[data-slot="right"]').text()).toContain('End')
    expect(wrapper.find('[data-slot="right"] [data-slot="toggle"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('includes both logical slots in the page grid', async () => {
    const wrapper = await mountSuspended(Page, {
      slots: { start: () => h('aside', 'Start'), end: () => h('aside', 'End') }
    })
    expect(wrapper.get('[data-slot="left"]').text()).toBe('Start')
    expect(wrapper.get('[data-slot="right"]').text()).toBe('End')
    wrapper.unmount()
  })

  it('updates a corner when locale changes and keeps physical corners fixed', async () => {
    const locale = ref(en)
    const wrapper = await mountSuspended(Chip, {
      global: { provide: { [localeContextInjectionKey]: locale } },
      props: { position: 'top-start', text: '1' }
    })
    expect(wrapper.get('[data-slot="base"]').classes()).toContain('left-0')
    locale.value = ar
    await nextTick()
    expect(wrapper.get('[data-slot="base"]').classes()).toContain('right-0')
    await wrapper.setProps({ position: 'top-left' })
    expect(wrapper.get('[data-slot="base"]').classes()).toContain('left-0')
    wrapper.unmount()
  })

  it('uses the nearest app for simultaneous LTR and RTL corners', async () => {
    const wrapper = await mountSuspended(App, {
      props: { dir: 'ltr', toaster: null },
      slots: {
        default: () => [
          h(Chip, { text: '1', position: 'top-end' }),
          h(App, { dir: 'rtl', toaster: null }, { default: () => h(Chip, { text: '2', position: 'top-end' }) })
        ]
      }
    })
    const corners = wrapper.findAll('[data-slot="base"]')
    expect(corners[0]!.classes()).toContain('right-0')
    expect(corners[1]!.classes()).toContain('left-0')
    wrapper.unmount()
  })

  it('inherits the document direction without an app locale', async () => {
    const wrapper = await mountSuspended(Toaster, { props: { position: 'top-right', portal: false } })
    expect(wrapper.get('[data-slot="viewport"]').attributes('dir')).toBeUndefined()
    wrapper.unmount()
  })

  it.each([en, ar])('aligns overlay and swipe direction in $dir', async (locale) => {
    const global = { provide: { [localeContextInjectionKey]: ref(locale) } }
    const start = locale.dir === 'rtl' ? 'right' : 'left'
    const end = locale.dir === 'rtl' ? 'left' : 'right'
    const drawer = await mountSuspended(Drawer, { global, props: { side: 'start', portal: false } })
    expect(drawer.getComponent(DrawerRoot).props('swipeDirection')).toBe(start)
    drawer.unmount()
    const panel = await mountSuspended(Slideover, { global, props: { side: 'end', open: true, portal: false, title: 'Panel' } })
    expect(panel.get('[data-side]').attributes('dir')).toBe(locale.dir)
    expect(panel.get('[data-side]').attributes('data-side')).toBe(end)
    panel.unmount()
    const toaster = await mountSuspended(Toaster, { global, props: { position: 'bottom-start', portal: false } })
    expect(toaster.get('[data-slot="viewport"]').attributes('dir')).toBe(locale.dir)
    expect(toaster.getComponent(ToastProvider).props('swipeDirection')).toBe(start)
    expect(toaster.get('[data-slot="viewport"]').classes()).toContain(`${start}-4`)
    toaster.unmount()
  })
})
