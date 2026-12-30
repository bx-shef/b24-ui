import { mountSuspended } from '@nuxt/test-utils/runtime'
import { expect, it } from 'vitest'
import ShowcaseLinks from '../../docs/app/components/ShowcaseLinks.vue'
import B24Button from '../../src/runtime/components/Button.vue'
import { registerBuiltInIcons } from '../utils/registerBuiltInIcons'

registerBuiltInIcons('i-bx24-outline-link')

it('renders the approved rel on both destinations and revokes it on a changed submission', async () => {
  const item = { id: 'ai-connect', url: 'https://aiconnect.bx-shef.by/', repository: 'https://github.com/bx-shef/aiconnect', repositoryHost: 'github.com' }
  const wrapper = await mountSuspended(ShowcaseLinks, { props: { item }, global: { components: { B24Button } } })
  const links = () => wrapper.findAll('a').map(a => [a.attributes('target'), a.attributes('rel')])
  expect(links()).toEqual(Array(2).fill(['_blank', 'noopener noreferrer']))
  await wrapper.setProps({ item: { ...item, repository: 'https://github.com/example/demo' } })
  expect(links()).toEqual(Array(2).fill(['_blank', 'ugc nofollow noopener noreferrer']))
})
