import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const home = readFileSync('docs/app/pages/index.vue', 'utf8')

it('links the banner to the live filter on the homepage and its documentation', () => {
  const banner = readFileSync('docs/app/components/Banner.vue', 'utf8')
  const filter = readFileSync('docs/app/components/home/HomeFilter.vue', 'utf8')
  const guide = readFileSync('docs/content/docs/2.components/filter.md', 'utf8')

  expect(banner).toContain('/#filter')
  expect(home).toContain('<HomeFilter />')
  expect(filter).toContain('id="filter"')
  expect(filter).toContain('name="filter-workspace-example"')
  expect(filter).not.toContain('iframe')
  expect(filter).toContain('to="/docs/components/filter/#demo"')
  expect(guide).toContain('{#demo}')
})

it('keeps existing /#promo-modal links working on the homepage', () => {
  expect(home).toContain('<HomePromoModal />')
  expect(readFileSync('docs/app/components/home/HomePromoModal.vue', 'utf8')).toContain('id="promo-modal"')
})
