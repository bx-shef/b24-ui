import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { docSearchResult } from '../../docs/server/utils/knowledge'

/**
 * #298: правило адаптива окон (до 768 px — нижняя шторка, проп `sheet`) должно находиться через MCP
 * по словам, которыми его ищет агент: «responsive», «адаптив», «mobile modal», «шторка».
 */
const page = (name: string, title: string) => {
  const source = readFileSync(resolve(process.cwd(), `docs/content/docs/2.components/${name}.md`), 'utf-8')
  const front = source.split('\n---')[0]!
  const keywords = [...front.slice(front.indexOf('keywords:')).matchAll(/^ {2}- (.+)$/gm)].map(match => match[1]!)
  const description = front.match(/^description: (.+)$/m)?.[1] ?? ''
  return { title, description, path: `/docs/components/${name}`, keywords }
}

const pages = [page('modal', 'Modal'), page('slideover', 'Slideover')]
const find = (search: string) => docSearchResult(pages, { baseUrl: '', canonicalUrl: 'https://x', search }).pages.map(item => item.title)

describe('Окна на телефоне находятся поиском документации (#298)', () => {
  it.each(['responsive', 'адаптив', 'mobile', 'шторка', 'bottom sheet'])('«%s» — Modal и Slideover', (search) => {
    expect(find(search)).toEqual(['Modal', 'Slideover'])
  })

  it('«mobile modal» — Modal', () => {
    expect(find('mobile modal')).toEqual(['Modal'])
  })

  it('на странице Modal есть раздел о телефоне с порогом 768 px', () => {
    const modal = readFileSync(resolve(process.cwd(), 'docs/content/docs/2.components/modal.md'), 'utf-8')
    expect(modal).toMatch(/^### На телефоне \{#sheet\}$/m)
    expect(modal).toMatch(/768/)
  })

  it('навык называет то же правило', () => {
    const skill = readFileSync(resolve(process.cwd(), 'skills/b24-ui-nuxt/references/guidelines/component-selection.md'), 'utf-8')
    expect(skill).toMatch(/Телефон \(адаптив, mobile modal\):.*768 CSS px.*`sheet`/)
  })
})
