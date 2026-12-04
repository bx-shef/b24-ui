import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import PageAnchors from '../../src/runtime/components/PageAnchors.vue'
import SignIcon from '@bitrix24/b24icons-vue/main/SignIcon'
import Cross30Icon from '@bitrix24/b24icons-vue/actions/Cross30Icon'

describe('PageAnchors', () => {
  // Anchors on the page rather than upstream's `/docs`, `/playground`,
  // `/roadmap`: the Vue project's test router has only `/` and warns on the rest.
  const links = [{
    label: 'Documentation',
    icon: SignIcon,
    to: '#docs'
  }, {
    label: 'Playground',
    icon: SignIcon,
    to: '#playground'
  }, {
    label: 'Roadmap',
    icon: Cross30Icon,
    to: '#roadmap',
    active: true
  }, {
    label: 'Releases',
    icon: Cross30Icon,
    to: 'https://github.com/bx-shef/b24-ui/releases',
    target: '_blank'
  }]

  const props = { links }

  renderEach(PageAnchors, [
    // Props
    ['with links', { props }],
    ['with as', { props: { ...props, as: 'div' } }],
    ['with class', { props: { ...props, class: 'lg:mb-12' } }],
    ['with b24ui', { props: { ...props, b24ui: { list: 'gap-6' } } }],
    // Slots
    ['with link slot', { props, slots: { link: () => 'Link slot' } }],
    ['with link-leading slot', { props, slots: { 'link-leading': () => 'Link leading slot' } }],
    ['with link-label slot', { props, slots: { 'link-label': () => 'Link label slot' } }],
    ['with link-trailing slot', { props, slots: { 'link-trailing': () => 'Link trailing slot' } }]
  ])

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(PageAnchors, {
      props: {
        links
      }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  // `icon` goes through `safeIcon()`: a string that is not an icon name must
  // not reach `<Component :is>` (PORTING.md §2, icons invariant).
  it('drops an icon that is not a component or an icon name', async () => {
    const wrapper = await mountSuspended(PageAnchors, {
      props: { links: [{ label: 'Docs', icon: SignIcon, to: '#docs' }, { label: 'Raw', icon: 'img src=x onerror=alert(1)' as any, to: '#raw' }] }
    })

    const leading = wrapper.findAll('[data-slot="linkLeading"]')
    expect(leading).toHaveLength(1)
    expect(leading[0]!.find('svg').exists()).toBe(true)
    expect(wrapper.html()).not.toContain('onerror')
  })
})
