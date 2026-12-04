import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import Link from '../../../src/runtime/components/Link.vue'

// Without `pages/` Nuxt registers its own `RouterLink`, which returns the
// slot's vnode array as is — a Fragment in the browser — while on the server
// `NuxtLink` unwraps a slot of exactly one vnode into the vnode itself. The
// server then sends `<a>` and the client expects a Fragment: "Hydration
// completed but contains mismatches" (found by the smoke run, #143). So the
// link never renders as a single vnode there; the trailing comment is the
// second one. This project has no `pages/`, which is the case that matters.
describe('Link hydration', () => {
  it('renders an internal link as the anchor and one more vnode', async () => {
    const wrapper = await mountSuspended(Link, { props: { to: '/' } })

    expect(wrapper.element.parentElement?.innerHTML).toMatch(/<a [^>]*>[\s\S]*<\/a><!----><\/div>$/)
  })

  it('adds nothing to an external link', async () => {
    const wrapper = await mountSuspended(Link, { props: { to: 'https://example.com' } })

    expect(wrapper.element.parentElement?.innerHTML).not.toContain('<!---->')
  })
})
