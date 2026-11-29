import { createRequire } from 'node:module'
import { describe, it, expect } from 'vitest'
import { BX24_COLLECTION_VERSION, getBx24Icon, searchBx24Icons } from '../../docs/server/utils/bx24Icons'

const require = createRequire(import.meta.url)
const installed = (require('@bxshefby/icons-json/package.json') as { version: string }).version

describe('MCP иконок: collectionVersion', () => {
  it('версия — установленного @bxshefby/icons-json', () => {
    expect(BX24_COLLECTION_VERSION).toBe(installed)
    expect(BX24_COLLECTION_VERSION).toMatch(/^\d+\.\d+\.\d+/)
  })

  it('b24-ui-search-icons отдаёт collectionVersion', () => {
    expect(searchBx24Icons('trash').collectionVersion).toBe(installed)
  })

  it('b24-ui-get-icon отдаёт collectionVersion', () => {
    const name = searchBx24Icons('trash').icons[0]!.name
    expect(getBx24Icon(name)!.collectionVersion).toBe(installed)
  })
})
