import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { axe } from 'vitest-axe'
import PageHero from '../../src/runtime/components/PageHero.vue'

describe('PageHero', () => {
  it('renders an accessible heading, description and action', async () => {
    const wrapper = await mountSuspended(PageHero, {
      props: { title: 'Guide', description: 'Getting started', links: [{ label: 'Read', to: 'https://example.com/docs' }] }
    })
    expect(wrapper.get('h1').text()).toBe('Guide')
    expect(wrapper.get('p').text()).toBe('Getting started')
    expect(wrapper.get('a').attributes('href')).toBe('https://example.com/docs')
    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  it('supports custom title and actions without rendering an empty description', async () => {
    const wrapper = await mountSuspended(PageHero, {
      props: { title: 'Fallback', as: 'section' },
      slots: { title: () => 'Welcome', links: () => 'Get started' }
    })
    expect(wrapper.element.tagName).toBe('SECTION')
    expect(wrapper.get('h1').text()).toBe('Welcome')
    expect(wrapper.get('[data-slot="links"]').text()).toBe('Get started')
    expect(wrapper.find('p').exists()).toBe(false)
  })
})
