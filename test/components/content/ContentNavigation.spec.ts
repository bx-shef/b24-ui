import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import ContentNavigation from '../../../src/runtime/components/content/ContentNavigation.vue'
import { renderEach } from '../../component-render'
import theme from '#build/b24ui/content/content-navigation'
import Plus30Icon from '@bitrix24/b24icons-vue/actions/Plus30Icon'

// `defaultOpen: true` opens the branches that hold the current route. Under the
// test router the route is `/`, which no link matches, and the case rendered
// exactly what `defaultOpen: false` renders — `indistinguishable-snapshots`.
mockNuxtImport('useRoute', original => () => ({ ...original(), path: '/getting-started/installation' }))

describe('ContentNavigation', () => {
  const variants = Object.keys(theme.variants.variant) as any

  const navigation = [{
    title: 'Getting Started',
    path: '/getting-started',
    badge: 'New',
    children: [{
      title: 'Introduction',
      path: '/getting-started',
      active: true
    }, {
      title: 'Installation',
      path: '/getting-started/installation'
    }, {
      title: 'Theming',
      path: '/getting-started/theming'
    }, {
      title: 'Structure',
      path: '/getting-started/structure'
    }, {
      title: 'Content',
      path: '/getting-started/content'
    }]
  }, {
    title: 'Components',
    path: '/components',
    disabled: true,
    children: [{
      title: 'ContentNavigation',
      path: '/components/content-navigation'
    }, {
      title: 'ContentSearch',
      path: '/components/content-search'
    }, {
      title: 'ContentSurround',
      path: '/components/content-surround'
    }, {
      title: 'ContentToc',
      path: '/components/content-toc'
    }]
  }]

  const props = { navigation }

  renderEach(ContentNavigation<typeof navigation[number]>, [
    // Props
    ['with navigation', { props }],
    // Upstream passes `defaultOpen` next to `props`, where it reaches nothing.
    ['with defaultOpen', { props: { ...props, defaultOpen: true } }],
    ['without defaultOpen', { props: { ...props, defaultOpen: false } }],
    ['without collapsible', { props: { ...props, collapsible: false } }],
    // The default variant (`pill`) with the default color is `with navigation` byte for byte.
    ...variants.filter((variant: string) => variant !== theme.defaultVariants.variant).map((variant: string) => [`with primary variant ${variant}`, { props: { ...props, variant } }]),
    ...variants.map((variant: string) => [`with neutral variant ${variant}`, { props: { ...props, variant, color: 'air-primary-no-accent' } }]),
    ...variants.map((variant: string) => [`with primary variant ${variant} highlight`, { props: { ...props, variant, highlight: true } }]),
    ...variants.map((variant: string) => [`with neutral variant ${variant} highlight`, { props: { ...props, variant, color: 'air-primary-no-accent', highlight: true } }]),
    // Upstream's `highlightColor: 'neutral'` next to `color: 'neutral'` is the default fallback
    // (`highlightColor || color`) and rendered the case above byte for byte.
    ...variants.map((variant: string) => [`with neutral variant ${variant} highlight success`, { props: { ...props, variant, color: 'air-primary-no-accent', highlight: true, highlightColor: 'air-primary-success' } }]),
    ['with trailingIcon', { props: { ...props, trailingIcon: Plus30Icon } }],
    ['with class', { props: { ...props, class: 'w-48' } }],
    // Upstream's `itemLeadingIcon` is not a slot of this component and changed nothing.
    ['with b24ui', { props: { ...props, b24ui: { linkTrailingIcon: 'size-4' } } }],
    // Slots
    ['with link slot', { props, slots: { link: () => 'Link slot' } }],
    ['with link-leading slot', { props, slots: { 'link-leading': () => 'Link leading slot' } }],
    ['with link-title slot', { props, slots: { 'link-title': () => 'Link title slot' } }],
    ['with link-trailing slot', { props, slots: { 'link-trailing': () => 'Link trailing slot' } }]
  ])

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(ContentNavigation, { props })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  it('does not render an unsafe string icon', async () => {
    const wrapper = await mountSuspended(ContentNavigation, {
      props: { navigation: [{ title: 'Alpha', path: '/alpha', icon: 'img src=x onerror=alert(1)' }] }
    })

    expect(wrapper.find('[data-slot="linkLeadingIcon"]').exists()).toBe(false)
    expect(wrapper.html()).not.toContain('onerror')
  })

  // Regression: navigating between routes (swapping `navigation`) must not morph the leading icon
  // in place, otherwise the reused element flashes a solid gray box for one frame while the new
  // icon's mask is injected. The fix keys items by identity so changed items remount.
  it('replaces leading icon nodes when navigation changes (no flash)', async () => {
    const navA = [
      { title: 'Alpha', path: '/alpha', icon: 'i-bx24-outline-folder' },
      { title: 'Beta', path: '/beta', icon: 'i-bx24-outline-file' }
    ]
    const navB = [
      { title: 'Gamma', path: '/gamma', icon: 'i-bx24-outline-tag' },
      { title: 'Delta', path: '/delta', icon: 'i-bx24-outline-check-l' }
    ]

    const wrapper = await mountSuspended(ContentNavigation, { props: { navigation: navA } })

    const before = wrapper.find('[data-slot="linkLeadingIcon"]').element
    expect(before).toBeTruthy()

    await wrapper.setProps({ navigation: navB })
    await wrapper.vm.$nextTick()

    const after = wrapper.find('[data-slot="linkLeadingIcon"]').element
    expect(after).toBeTruthy()

    // Different DOM node => the item was remounted rather than patched in place.
    expect(after).not.toBe(before)
  })

  // bx-shef/b24-ui#172: what the Docs template (nuxt-ui-templates/docs) relies on —
  // `<UContentNavigation highlight :navigation>` in the aside and the header body.
  describe('as the Docs template uses it', () => {
    const tree = [{
      title: 'Getting Started',
      path: '/getting-started',
      children: [{ title: 'Introduction', path: '/getting-started' }, { title: 'Installation', path: '/getting-started/installation' }]
    }, {
      title: 'Essentials',
      path: '/essentials',
      children: [{ title: 'Markdown', path: '/essentials/markdown' }, {
        title: 'Components',
        path: '/essentials/components',
        children: [{ title: 'Prose', path: '/essentials/components/prose' }]
      }]
    }]

    it('opens the branch of the current route, nested levels included, with `defaultOpen`', async () => {
      const wrapper = await mountSuspended(ContentNavigation, {
        props: { navigation: [...tree, { title: 'Current', path: '/c', children: [{ title: 'Deep', path: '/c', children: [{ title: 'Here', path: '/getting-started/installation' }] }] }], defaultOpen: true }
      })

      const branches = wrapper.findAll('[data-slot="itemWithChildren"]')
      const state = (title: string) => branches.find(b => b.find('button').text().startsWith(title))!.attributes('data-state')

      // The mocked route is `/getting-started/installation`.
      expect(state('Getting Started')).toBe('open')
      expect(state('Essentials')).toBe('closed')
      expect(state('Current')).toBe('open')
      expect(state('Deep')).toBe('open')
    })

    it('opens the first level by default and marks the active link with the highlight bar', async () => {
      // `B24Link` takes `active` from the router (here at `/`) or from the link itself.
      const navigation = tree.map(b => ({ ...b, children: b.children.map(c => c.path === '/getting-started/installation' ? { ...c, active: true } : c) }))
      const wrapper = await mountSuspended(ContentNavigation, { props: { navigation, highlight: true } })

      const top = wrapper.findAll('[data-slot="itemWithChildren"]').filter(b => ['Getting Started', 'Essentials'].some(t => b.find('button').text().startsWith(t)))
      expect(top.map(b => b.attributes('data-state'))).toEqual(['open', 'open'])

      const active = wrapper.findAll('a[data-slot="link"]').filter(a => a.classes().includes('after:bg-(--ui-color-design-filled-bg)'))
      // Exactly one active link carries the bar.
      expect(active.map(a => a.text())).toEqual(['Installation'])
    })

    it('toggles a branch from the keyboard and moves focus between triggers with the arrows', async () => {
      const wrapper = await mountSuspended(ContentNavigation, { props: { navigation: tree }, attachTo: document.body })

      const triggers = () => wrapper.findAll('button[data-reka-collection-item]').filter(b => ['Getting Started', 'Essentials'].some(t => b.text().startsWith(t)))
      const [first, second] = triggers()

      ;(first!.element as HTMLElement).focus()
      await first!.trigger('keydown', { key: 'ArrowDown' })
      expect(document.activeElement).toBe(second!.element)

      // A trigger is a `<button>`: the browser turns Enter and Space into a click.
      await second!.trigger('click')
      expect(second!.attributes('aria-expanded')).toBe('false')
      await second!.trigger('click')
      expect(second!.attributes('aria-expanded')).toBe('true')

      wrapper.unmount()
    })
  })
})
