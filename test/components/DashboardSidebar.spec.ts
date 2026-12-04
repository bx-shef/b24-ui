import { defineComponent } from 'vue'
import { describe, it, expect, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import DashboardGroup from '../../src/runtime/components/DashboardGroup.vue'
import DashboardSidebar from '../../src/runtime/components/DashboardSidebar.vue'
import Slideover from '../../src/runtime/components/Slideover.vue'
import { renderEach } from '../component-render'

const DashboardWrapper = defineComponent({
  components: {
    B24DashboardGroup: DashboardGroup as any,
    B24DashboardSidebar: DashboardSidebar as any
  },
  inheritAttrs: false,
  template: `<B24DashboardGroup>
  <B24DashboardSidebar v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotData">
      <slot :name="name" v-bind="slotData" />
    </template>
  </B24DashboardSidebar>
</B24DashboardGroup>`
})

describe('DashboardSidebar', () => {
  renderEach(
    DashboardWrapper,
    [
    // Props
      ['with id', { props: { id: 'test' } }],
      ['with side right', { props: { side: 'right' as const } }],
      ['with minSize', { props: { minSize: 10 } }],
      ['with maxSize', { props: { maxSize: 100 } }],
      ['with defaultSize', { props: { defaultSize: 50 } }],
      ['with resizable', { props: { resizable: true } }],
      ['with collapsedSize', { props: { collapsed: true, collapsedSize: 10 } }],
      ['with collapsible', { props: { collapsible: true } }],
      ['with mode modal', { props: { open: true, mode: 'modal' as const, menu: { portal: false } } }],
      ['with mode slideover', { props: { open: true, mode: 'slideover' as const, menu: { portal: false } } }],
      ['with mode drawer', { props: { open: true, mode: 'drawer' as const, menu: { portal: false } } }],
      ['without toggle', { props: { toggle: false, menu: { portal: false } } }],
      ['with toggle', { props: { toggle: { color: 'primary' as const, variant: 'solid' as const }, menu: { portal: false } } }],
      ['with toggleSide', { props: { open: true, toggleSide: 'right' as const, menu: { portal: false } } }],
      ['with class', { props: { class: 'border-none' } }],
      ['with b24ui', { props: { b24ui: { body: 'py-4' } } }],
      // Slots
      ['with header slot', { slots: { header: () => 'Header slot' } }],
      ['with default slot', { slots: { default: () => 'Default slot' } }],
      ['with footer slot', { slots: { footer: () => 'Footer slot' } }],
      ['with toggle slot', { slots: { toggle: () => 'Toggle slot' } }],
      ['with content slot', { slots: { content: () => 'Content slot' } }],
      ['with resize-handle slot', { slots: { 'resize-handle': () => 'Resize handle slot' } }]
    ],
    async (_: string, options) => {
      const wrapper = await mountSuspended(DashboardWrapper, options)
      await vi.dynamicImportSettled()
      expect(wrapper.html()).toMatchSnapshot()
    }
  )

  it('labels the menu dialog with the translated toggle label', async () => {
    const wrapper = await mountSuspended(DashboardWrapper, { props: { open: true, menu: { portal: false } } })
    await vi.dynamicImportSettled()

    const dialog = wrapper.find('[role="dialog"]')
    const title = wrapper.find(`#${dialog.attributes('aria-labelledby')}`)
    expect(title.text()).toBe('Open sidebar')
    expect(wrapper.html()).not.toContain('dashboardSidebar.')

    wrapper.unmount()
  })

  it('mounts the menu once opened', async () => {
    const wrapper = await mountSuspended(DashboardWrapper, { props: { menu: { portal: false } }, slots: { default: () => 'Default slot' } })

    expect(wrapper.findComponent(Slideover).exists()).toBe(false)

    await wrapper.setProps({ open: true } as any)
    await vi.dynamicImportSettled()

    expect(wrapper.find('[role="dialog"]').text()).toContain('Default slot')
  })

  it('mounts the menu before opening with `unmountOnHide: false`', async () => {
    const wrapper = await mountSuspended(DashboardWrapper, { props: { menu: { portal: false, unmountOnHide: false } }, slots: { default: () => 'Default slot' } })
    await vi.dynamicImportSettled()

    expect(wrapper.find('[role="dialog"]').text()).toContain('Default slot')
  })

  describe('sizes follow the unit of DashboardGroup (#256)', () => {
    const UnitWrapper = defineComponent({
      components: {
        B24DashboardGroup: DashboardGroup as any,
        B24DashboardSidebar: DashboardSidebar as any
      },
      props: { unit: { type: String, default: 'px' }, collapsed: Boolean },
      template: `<B24DashboardGroup :unit="unit" :persistent="false">
  <B24DashboardSidebar id="units" collapsible :collapsed="collapsed" />
</B24DashboardGroup>`
    })

    const width = (wrapper: any) => (wrapper.find('#dashboard-sidebar-units').attributes('style') || '').match(/--width:\s*([^;]+)/)?.[1]?.trim()

    it.each([
      ['px', false, '240px'],
      ['px', true, '66px'],
      ['rem', false, '15rem'],
      ['rem', true, '4.125rem'],
      ['%', false, '15%'],
      ['%', true, '0%']
    ])('unit %s, collapsed %s — width %s', async (unit, collapsed, expected) => {
      const wrapper = await mountSuspended(UnitWrapper, { props: { unit, collapsed } })

      expect(width(wrapper)).toBe(expected)
    })

    it('keeps an explicit size in any unit', async () => {
      const Explicit = defineComponent({
        components: { B24DashboardGroup: DashboardGroup as any, B24DashboardSidebar: DashboardSidebar as any },
        template: `<B24DashboardGroup unit="rem" :persistent="false"><B24DashboardSidebar id="units" :default-size="18" /></B24DashboardGroup>`
      })
      const wrapper = await mountSuspended(Explicit)

      expect(width(wrapper)).toBe('18rem')
    })
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(DashboardWrapper, {
      props: {
        id: 'test',
        resizable: true,
        collapsible: true
      }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
})
