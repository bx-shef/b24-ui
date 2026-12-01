import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import PageLogos from '../../src/runtime/components/PageLogos.vue'

describe('PageLogos', () => {
  const items = [
    { src: 'https://avatars.githubusercontent.com/u/739984?v=4', alt: 'Benjamin Canac' },
    { src: 'https://avatars.githubusercontent.com/u/71938701?v=4', alt: 'Hugo Richard' }
  ]
  renderEach(PageLogos, [
    // Props
    ['with as', { props: { as: 'section' } }],
    ['with as object', { props: { title: 'Title', as: { root: 'section', title: 'h3' } } }],
    ['with class', { props: { class: 'text-xl' } }],
    ['with title', { props: { title: 'Title' } }],
    ['with items', { props: { items } }],
    ['with marquee', { props: { marquee: true, items } }],
    ['with b24ui', { props: { title: 'Title', b24ui: { title: 'font-bold text-xl' } } }],
    // Slots
    // upstream lists this case twice; the copy rendered the same entry (#454)
    ['with default slot', { slots: { default: () => 'Default slot' } }],
    // a string item is an icon name, rendered by `Icon`
    ['with icon items', { props: { items: ['i-bx24-outline-file', 'i-bx24-outline-folder'] } }]
  ])

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(PageLogos, {
      props: {
        title: 'Title',
        items
      }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
})
