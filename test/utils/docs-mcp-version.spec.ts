import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

// serverInfo.version MCP сайта — версия пакета (контракт знаний #116), не захардкоженная «1.0.0».
describe('docs MCP: serverInfo.version', () => {
  it('берётся из package.json', () => {
    const config = readFileSync(resolve(process.cwd(), 'docs/nuxt.config.ts'), 'utf-8')
    const mcp = config.slice(config.indexOf('mcp: {'), config.indexOf('mcp: {') + 400)
    expect(mcp).toMatch(/version: pkg\.version/)
    expect(mcp).not.toMatch(/version: '\d+\.\d+\.\d+'/)
  })
})
