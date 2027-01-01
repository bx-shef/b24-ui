import { h } from 'vue'
import Theme from '../../../src/runtime/components/Theme.vue'
import FieldGroup from '../../../src/runtime/components/FieldGroup.vue'
import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ContentSearchButton from '../../../src/runtime/components/content/ContentSearchButton.vue'
import { renderEach } from '../../component-render'
import SignIcon from '@bitrix24/b24icons-vue/main/SignIcon'

describe('ContentSearchButton', () => {
  renderEach(ContentSearchButton, [
    // Props
    ['with label', { props: { label: 'Open' } }],
    ['with icon', { props: { icon: SignIcon } }],
    ['with kbds', { props: { kbds: ['alt', 'o'] } }],
    ['without collapsed', { props: { collapsed: false } }],
    ['with class', { props: { class: 'w-full' } }]
  ])

  it('sizes shortcuts to the button and preserves explicit key sizes', async () => {
    const wrapper = await mountSuspended(ContentSearchButton, {
      props: { collapsed: false, size: 'xl', kbds: [{ value: 'alt' }, { value: 'k', size: 'md' }] }
    })
    expect(wrapper.findAll('kbd')[0]?.classes()).toContain('h-[28px]')
    expect(wrapper.findAll('kbd')[1]?.classes()).toContain('h-[24px]')
    await wrapper.setProps({ size: 'xs' })
    expect(wrapper.findAll('kbd')[0]?.classes()).toContain('h-[20px]')
  })

  it('follows the size of a field group', async () => {
    const wrapper = await mountSuspended(FieldGroup, {
      props: { size: 'xl' },
      slots: { default: () => h(ContentSearchButton, { collapsed: false, kbds: ['alt'] }) }
    })
    expect(wrapper.get('kbd').classes()).toContain('h-[28px]')
  })

  it('keeps group sizing ahead of theme defaults', async () => {
    const wrapper = await mountSuspended(Theme, {
      props: { props: { contentSearchButton: { size: 'xs' } } },
      slots: { default: () => h(FieldGroup, { size: 'xl' }, () => h(ContentSearchButton, { collapsed: false, kbds: ['alt'] })) }
    })
    expect(wrapper.get('button').classes()).toContain('ui-btn-xl')
    expect(wrapper.get('kbd').classes()).toContain('h-[28px]')
  })

  it('preserves scoped Kbd defaults without a button size', async () => {
    const wrapper = await mountSuspended(Theme, {
      props: { props: { kbd: { size: 'lg' } } },
      slots: { default: () => h(ContentSearchButton, { collapsed: false, kbds: ['alt'] }) }
    })
    expect(wrapper.get('kbd').classes()).toContain('h-[28px]')
  })

  it('hides the icon when icon is false', async () => {
    const withIcon = await mountSuspended(ContentSearchButton, { props: { collapsed: false } })
    expect(withIcon.find('[data-slot="leadingIcon"]').exists()).toBe(true)

    const withoutIcon = await mountSuspended(ContentSearchButton, { props: { collapsed: false, icon: false } })
    expect(withoutIcon.find('[data-slot="leadingIcon"]').exists()).toBe(false)
  })
})
