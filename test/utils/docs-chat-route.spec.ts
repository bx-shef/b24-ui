import { readFileSync } from 'node:fs'
import { parse } from 'vue/compiler-sfc'
import { describeExample } from '../../playgrounds/repl/src/playExample'
import { resolve } from 'node:path'
import { Readable } from 'node:stream'
import ts from 'typescript'
import { beforeEach, describe, it, expect, vi } from 'vitest'

/**
 * Сам маршрут чата, а не только его кирпичи: ловит «лимит в маршруте выключен», «чат включён без ключа»,
 * «ключ в ответе status» и «ключ в public runtimeConfig». h3, runtime и AI SDK подменены, провайдер не вызывается.
 */

const state = vi.hoisted(() => ({ config: {} as Record<string, unknown>, provider: vi.fn(), responses: [] as unknown[] }))

const metadata = vi.hoisted(() => vi.fn())
vi.mock('../../docs/server/utils/componentMeta', () => ({
  fetchComponentMetadata: metadata,
  fallbackSurface: (tag: string) => tag === 'B24Card' ? { props: [{ name: 'title', type: 'string', required: true }], slots: [], emits: [] } : undefined,
  playComponentNames: () => ['App', 'Toast', 'Alert', 'ProseH1', 'ProseH2', 'SidebarBody', 'Chip', 'PromoModal', 'Button', 'PageCTA', 'Card', 'Form', 'Input', 'Textarea', 'Modal', 'Badge', 'Switch', 'Checkbox']
}))
const sdkSearch = vi.hoisted(() => vi.fn().mockResolvedValue({ data: 'SDK result' }))
vi.mock('../../docs/server/utils/sdkDocs', () => ({ callSdkTool: sdkSearch, SDK_HOST: 'b24-js-sdk.bx-shef.by', SDK_TOOLS: { search: 'search', get: 'get' } }))
const search = vi.hoisted(() => vi.fn().mockResolvedValue('B24Button'))
const mockTools = vi.hoisted(() => ({
  'b24-ui-search-components': { inputSchema: {}, execute: search },
  'request_development': { inputSchema: {}, execute: vi.fn() }
}))
vi.mock('../../docs/server/utils/chatTools', () => ({ chatTools: mockTools }))
vi.mock('../../docs/server/utils/chatSdkTools', () => ({ createSdkTools: () => ({ 'b24-jssdk-search-documentation': { inputSchema: {}, execute: vi.fn() } }) }))
vi.mock('../../docs/server/utils/chatModel', () => ({
  createChatModel: (options: unknown) => {
    state.provider(options)
    return {}
  }
}))
vi.mock('../../docs/server/utils/chatAvailability', async () => {
  const { resolveChatConfig, resolvePlayConfig } = await import('../../docs/server/utils/chatConfig')
  const { visionConfig } = await import('../../docs/server/utils/playAssistant')
  return { playFeedbackEnabled: () => state.config.playAgentFeedbackEnabled === true, playChatConfig: () => resolvePlayConfig(state.config), playSkills: () => ({ nuxt: 'Nuxt skill', review: 'Design review', air: state.config.air, screens: state.config.screens }), playEnabled: () => state.config.playAiEnabled !== false, chatConfig: () => resolveChatConfig(state.config), playVisionConfig: () => visionConfig(state.config) }
})
vi.mock('ai', () => ({
  asSchema: () => ({ jsonSchema: { type: 'object' }, validate: (args: { search: string }) => ({ success: typeof args.search === 'string', value: args }) }),
  ToolLoopAgent: vi.fn(),
  createAgentUIStreamResponse: (options: unknown) => {
    state.responses.push(options)
    return 'STREAM'
  },
  dynamicTool: (tool: unknown) => tool,
  jsonSchema: (schema: unknown) => schema,
  smoothStream: () => undefined,
  isStepCount: (count: number) => ({ count }),
  consumeStream: () => undefined,
  APICallError: { isInstance: () => false }
}))
// Нитро подставляет эти функции сам (автоимпорт h3 и рантайма), поэтому в маршрутах их нет в import
vi.stubGlobal('defineEventHandler', (handler: unknown) => handler)
vi.stubGlobal('createError', (input: { statusCode: number, message?: string }) => Object.assign(new Error(input.message), input))
vi.stubGlobal('getRequestHeader', (event: any, name: string) => event.headers[name.toLowerCase()])
vi.stubGlobal('setResponseHeader', (event: any, name: string, value: unknown) => {
  event.responseHeaders[name] = value
})

import { resolveChatConfig } from '../../docs/server/utils/chatConfig'
import { CHAT_MAX_STEPS, CHAT_TOOL_STEPS, FINAL_STEP_NOTE } from '../../docs/server/utils/chatSteps'
import { ToolLoopAgent } from 'ai'

// Маршруты грузятся по пути из переменной: иначе корневой vue-tsc втянул бы их в свою программу,
// а автоимпортов Nitro (defineEventHandler, createError, …) там нет — их проверяет `nuxt typecheck docs`.
const loadRoute = (path: string) => import(/* @vite-ignore */ path)
const { default: handler } = await loadRoute('../../docs/server/api/ai.post')
const { default: statusHandler } = await loadRoute('../../docs/server/api/ai/status.get')

let counter = 0
function makeEvent(body: string | AsyncIterable<Buffer>, headers: Record<string, string> = {}) {
  counter++
  const req = Object.assign(Readable.from(typeof body === 'string' ? [Buffer.from(body)] : body), { socket: { remoteAddress: `10.0.0.${counter}`, on: vi.fn() } })
  const res = { on: vi.fn(), off: vi.fn(), writableFinished: false }
  return { headers, responseHeaders: {} as Record<string, unknown>, node: { req, res } } as any
}

const ok = JSON.stringify({ messages: [{ id: '1', role: 'user', parts: [{ type: 'text', text: 'hi' }] }] })

async function status(event: unknown) {
  try {
    await (handler as any)(event)
    return 200
  } catch (error: any) {
    return error.statusCode as number
  }
}

beforeEach(() => {
  state.config = { deepseekApiKey: 'sk-test-key', deepseekModel: '', deepseekBaseUrl: '', public: {} }
  metadata.mockReset().mockResolvedValue(null)
  state.provider.mockClear()
  state.responses.length = 0
})

describe('docs chat route', () => {
  it('texts for the model do not carry stale facts (bx-shef/b24-ui#116)', () => {
    for (const file of ['docs/server/api/ai.post.ts', 'docs/server/utils/bx24Icons.ts', 'docs/server/mcp/tools/b24-ui-get-icon.ts']) {
      const source = readFileSync(resolve(process.cwd(), file), 'utf-8')
      expect(source, file).not.toMatch(/b24-ui#69/)
    }
    expect(readFileSync(resolve(process.cwd(), 'docs/server/api/ai.post.ts'), 'utf-8')).toContain('@bxshefby/b24ui-nuxt')
  })

  it.each(['nuxt', 'vue'])('grounds %s answers in the project and verified example names', async (framework) => {
    vi.mocked(ToolLoopAgent).mockClear()
    const body = JSON.stringify({ ...JSON.parse(ok), framework })
    expect(await status(makeEvent(body))).toBe(200)
    const { instructions } = vi.mocked(ToolLoopAgent).mock.calls[0]![0]
    const vue = 'плагин Vite, Vue Router и vite.config.ts'
    const nuxt = 'модули Nuxt, автоимпорт, app.config.ts'
    expect(instructions).toContain(framework === 'vue' ? vue : nuxt)
    expect(instructions).not.toContain(framework === 'vue' ? nuxt : vue)
    expect(instructions).toContain('bx-shef/b24-ui')
    expect(instructions).toContain('@bxshefby/b24ui-nuxt')
    expect(instructions).toContain('с первого слова отвечай по-русски')
    expect(instructions).toContain('b24-ui-list-examples')
    expect(instructions).toContain('только подтверждённое имя')
    expect(instructions).toContain('версию источника документации')
    expect(instructions).toContain('#character')
  })

  it('the last step has no tools, so a long tool run still ends with text (bx-shef/b24-ui#116)', async () => {
    vi.mocked(ToolLoopAgent).mockClear()
    expect(await status(makeEvent(ok))).toBe(200)
    const options: any = vi.mocked(ToolLoopAgent).mock.calls[0]![0]
    expect(options.stopWhen).toEqual({ count: CHAT_MAX_STEPS })
    expect(typeof options.prepareStep).toBe('function')
    expect(CHAT_MAX_STEPS).toBe(CHAT_TOOL_STEPS + 1)
    // шаги 0..N-1 — с инструментами, шаг N (последний из CHAT_MAX_STEPS) — toolChoice none
    for (let step = 0; step < CHAT_TOOL_STEPS; step++) expect(options.prepareStep({ stepNumber: step })).toBeUndefined()
    const last = options.prepareStep({ stepNumber: CHAT_MAX_STEPS - 1 })
    expect(last.toolChoice).toBe('none')
    expect(last.activeTools).toEqual([])
    expect(last.instructions).toContain(options.instructions)
    expect(last.instructions).toContain(FINAL_STEP_NOTE)
    // в потоке — фильтр разметки вызовов перед сглаживанием
    expect(state.responses.at(-1)).toMatchObject({ experimental_transform: [expect.any(Function), expect.any(Function), undefined] })
  })

  it.each(['', '   ', undefined])('is off without a key (%j): 404 and the provider is never built', async (key) => {
    state.config.deepseekApiKey = key

    expect(await status(makeEvent(ok))).toBe(404)
    expect(state.provider).not.toHaveBeenCalled()
  })

  it('answers with the stream when the key is set, defaulting the model and the address', async () => {
    expect(await status(makeEvent(ok))).toBe(200)
    expect(state.provider).toHaveBeenCalledWith({ enabled: true, apiKey: 'sk-test-key', model: 'deepseek-chat', baseURL: 'https://api.deepseek.com' })
  })

  it('calls the rate limiter: the 21st request from one address is a 429 with Retry-After', async () => {
    const headers = { 'x-forwarded-for': '203.0.113.50' }
    const codes: number[] = []
    for (let i = 0; i < 21; i++) codes.push(await status(makeEvent(ok, headers)))

    expect(codes.slice(0, 20).every(code => code === 200)).toBe(true)
    expect(codes[20]).toBe(429)

    const refused = makeEvent(ok, headers)
    await expect((handler as any)(refused)).rejects.toMatchObject({ statusCode: 429, data: { retryAfter: expect.any(Number) } })
    expect(refused.responseHeaders['retry-after']).toBeGreaterThan(0)
  })

  it('refuses a body over the limit without Content-Length (chunked) with 413', async () => {
    async function* endless() {
      for (let i = 0; i < 4; i++) {
        yield Buffer.alloc(1024 * 1024)
      }
    }

    expect(await status(makeEvent(endless(), { 'x-forwarded-for': '203.0.113.60' }))).toBe(413)
  })

  it('refuses an announced oversize body, an empty body, empty parts and empty text with 4xx, never 500', async () => {
    expect(await status(makeEvent(ok, { 'x-forwarded-for': '203.0.113.61', 'content-length': String(10 * 1024 * 1024) }))).toBe(413)
    expect(await status(makeEvent('', { 'x-forwarded-for': '203.0.113.62' }))).toBe(400)
    expect(await status(makeEvent(JSON.stringify({ messages: [{ id: '1', role: 'user', parts: [] }] }), { 'x-forwarded-for': '203.0.113.63' }))).toBe(400)
    expect(await status(makeEvent(JSON.stringify({ messages: [{ id: '1', role: 'user', parts: [{ type: 'text', text: '  ' }] }] }), { 'x-forwarded-for': '203.0.113.64' }))).toBe(400)
  })

  it('aborts the provider call when the response closes before it finished', async () => {
    const event = makeEvent(ok, { 'x-forwarded-for': '203.0.113.70' })
    await (handler as any)(event)

    const signal = (state.responses[0] as { abortSignal: AbortSignal }).abortSignal
    expect(signal.aborted).toBe(false)

    const close = event.node.res.on.mock.calls.find(([name]: [string]) => name === 'close')![1]
    event.node.res.writableFinished = true
    close()
    expect(signal.aborted).toBe(false)

    event.node.res.writableFinished = false
    close()
    expect(signal.aborted).toBe(true)
  })
})

describe('chat config', () => {
  it.each([undefined, null, '', '   ', '\n\t'])('is disabled for the key %j', (key) => {
    expect(resolveChatConfig({ deepseekApiKey: key }).enabled).toBe(false)
  })

  it('is enabled by a real key, trims it, and falls back to the default model and address', () => {
    expect(resolveChatConfig({ deepseekApiKey: '  sk-1  ', deepseekModel: '  ', deepseekBaseUrl: '' }))
      .toEqual({ enabled: true, apiKey: 'sk-1', model: 'deepseek-chat', baseURL: 'https://api.deepseek.com' })
    expect(resolveChatConfig({ deepseekApiKey: 'k', deepseekModel: 'deepseek-reasoner', deepseekBaseUrl: 'http://stub' }))
      .toMatchObject({ model: 'deepseek-reasoner', baseURL: 'http://stub' })
  })
})

describe('GET /api/ai/status', () => {
  it('says exactly {enabled} and nothing else, with a key', () => {
    const result = (statusHandler as any)({ responseHeaders: {}, headers: {} })

    expect(result).toEqual({ enabled: true })
    expect(Object.keys(result)).toEqual(['enabled'])
    expect(JSON.stringify(result)).not.toContain('sk-test-key')
  })

  it.each(['', '  ', undefined])('says {enabled:false} without a key (%j)', (key) => {
    state.config.deepseekApiKey = key

    expect((statusHandler as any)({ responseHeaders: {}, headers: {} })).toEqual({ enabled: false })
  })
})

describe('nuxt.config runtimeConfig', () => {
  const source = ts.createSourceFile('nuxt.config.ts', readFileSync(resolve(process.cwd(), 'docs/nuxt.config.ts'), 'utf-8'), ts.ScriptTarget.Latest, true)

  function objectProperty(node: ts.ObjectLiteralExpression, name: string) {
    return node.properties.find((property): property is ts.PropertyAssignment =>
      ts.isPropertyAssignment(property) && (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) && property.name.text === name)
  }

  function findRuntimeConfig(): ts.ObjectLiteralExpression {
    let found: ts.ObjectLiteralExpression | undefined
    const visit = (node: ts.Node) => {
      if (ts.isPropertyAssignment(node) && ts.isIdentifier(node.name) && node.name.text === 'runtimeConfig' && ts.isObjectLiteralExpression(node.initializer)) found = node.initializer
      ts.forEachChild(node, visit)
    }
    visit(source)
    return found!
  }

  it('keeps every private key out of runtimeConfig.public, names and initialisers alike', () => {
    const runtimeConfig = findRuntimeConfig()
    const publicBlock = objectProperty(runtimeConfig, 'public')!.initializer as ts.ObjectLiteralExpression

    const privateKeys = runtimeConfig.properties.map(property => (property.name as ts.Identifier).text).filter(name => name !== 'public')
    const publicKeys = publicBlock.properties.map(property => (property.name as ts.Identifier).text)

    expect(privateKeys).toEqual(expect.arrayContaining(['deepseekApiKey', 'deepseekModel']))
    expect(publicKeys.filter(key => privateKeys.includes(key))).toEqual([])
    expect(publicKeys).toContain('aiChat')

    const words: string[] = []
    const collect = (node: ts.Node) => {
      if (ts.isIdentifier(node)) words.push(node.text)
      if (ts.isStringLiteralLike(node)) words.push(node.text)
      ts.forEachChild(node, collect)
    }
    for (const property of publicBlock.properties) {
      // `baseUrl,` без значения — тоже ссылка на переменную
      if (ts.isShorthandPropertyAssignment(property)) words.push(property.name.text)
      else collect((property as ts.PropertyAssignment).initializer)
    }

    // aiChat смотрит на env-переменную ключа, но значение — булево; сам ключ и приватные имена в public не попадают
    expect(words.filter(word => privateKeys.includes(word))).toEqual([])
    const aiChat = objectProperty(publicBlock, 'aiChat')!.initializer
    expect(ts.isCallExpression(aiChat) && ts.isIdentifier(aiChat.expression) && aiChat.expression.text === 'Boolean').toBe(true)

    // Ни одно другое значение public не читает переменные DeepSeek — ключ под чужим именем тоже не уйдёт в клиент
    const leaks: string[] = []
    for (const property of publicBlock.properties) {
      if (ts.isPropertyAssignment(property) && (property.name as ts.Identifier).text === 'aiChat') continue
      const seen: string[] = []
      const grab = (node: ts.Node) => {
        if (ts.isIdentifier(node) || ts.isStringLiteralLike(node)) seen.push(node.text)
        ts.forEachChild(node, grab)
      }
      grab(ts.isShorthandPropertyAssignment(property) ? property.name : (property as ts.PropertyAssignment).initializer)
      leaks.push(...seen.filter(word => /deepseek/i.test(word)))
    }
    expect(leaks).toEqual([])
  })

  it('ships no key value', () => {
    const runtimeConfig = findRuntimeConfig()
    const key = objectProperty(runtimeConfig, 'deepseekApiKey')!.initializer

    expect(ts.isStringLiteral(key) && key.text).toBe('')
  })
})

describe('docs chat tools', () => {
  it('cuts every MCP tool result before the model sees it', () => {
    const source = readFileSync(resolve(process.cwd(), 'docs/server/utils/chatTools.ts'), 'utf-8')

    expect(source).toMatch(/return truncateToolResult\(await def\.handler\(parsed\.data, \{\}\)\)/)
  })
})

describe('Play assistant', () => {
  beforeEach(() => {
    vi.stubGlobal('$fetch', vi.fn().mockRejectedValue(new Error('Page not found')))
  })
  const play = async (body: unknown) => {
    const { default: post } = await loadRoute('../../docs/server/api/ai/play.post')
    return post(makeEvent(JSON.stringify(body), { 'content-type': 'application/json' }))
  }
  const input = { prompt: 'Окно', code: '<template />' }
  const image = 'data:image/jpeg;base64,' + Buffer.from('ffd8ffc0000b080001000101011100ffda0008010100003f0000ffd9', 'hex').toString('base64')

  it('renders modal copy through the constrained illustrated route', async () => {
    const content = JSON.stringify({ title: 'Удалить?', trigger: 'Открыть', label: 'Удалить', description: 'Необратимо', first: 'Раз', second: 'Два' })
    const provider = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({ choices: [{ message: { content } }] }))
    try {
      const response = await play({ ...input, initial: true, prompt: 'Собери иллюстрированное подтверждение удаления' })
      expect(response.code).toContain('B24PageFeature')
      expect(response.code).toContain('warning: true')
      expect(response.code).not.toContain('B24PromoModal')
      expect(response.confirm).toBe(true)
    } finally {
      provider.mockRestore()
    }
  })

  it('resolves only registered tags and repairs unsupported props using the real route', async () => {
    const { resolveCatalog } = await loadRoute('../../docs/server/utils/playDocs')
    const signal = new AbortController().signal
    const reply = (title: unknown) => Response.json({ choices: [{ message: { content: JSON.stringify({ message: 'OK', items: [{ component: 'B24Card', props: { title } }] }) } }] })
    const provider = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(reply(false)).mockResolvedValueOnce(reply('Карточка'))
    try {
      metadata.mockResolvedValue(null)
      const api = await resolveCatalog(JSON.stringify({ items: [{ component: 'B24Card' }, { component: 'B24Unknown' }] }), signal)
      expect([...api.keys()]).toEqual(['B24Card'])
      expect(api.get('B24Card')?.props[0]?.required).toBe(true)
      metadata.mockResolvedValue({ pascalName: 'B24Card', props: [{ name: 'title', type: 'string' }], slots: [{ name: 'footer' }], emits: [] })
      const primary = await resolveCatalog(JSON.stringify({ items: [{ component: 'B24Card' }] }), signal)
      expect(primary.get('B24Card')?.slots).toEqual([{ name: 'footer' }])
      const result = await play(input)
      expect(result.code).toContain('<B24Card title="Карточка"')
      expect(provider).toHaveBeenCalledTimes(2)
    } finally {
      provider.mockRestore()
    }
  })

  it.each(['off', 'single', 'duplicate', 'errors', 'enabled'])('only schedules MCP discovery after distinct searches when enabled (%s)', async (mode) => {
    const chatTools: Record<string, unknown> = mockTools
    const { default: post } = await loadRoute('../../docs/server/api/ai/play.post')
    state.config.playAgentFeedbackEnabled = mode !== 'off'
    const name = 'b24-ui-search-documentation'
    chatTools[name] = { inputSchema: {}, execute: vi.fn().mockResolvedValue(mode === 'errors' ? { error: '[503] private error' } : 'private document') }
    const terms = mode === 'single' ? ['first'] : ['first', mode === 'duplicate' ? ' FIRST ' : 'second']
    const completion = (message: unknown) => Response.json({ choices: [{ message }] })
    const provider = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(completion({ tool_calls: terms.map(term => ({ id: term, type: 'function', function: { name, arguments: JSON.stringify({ search: term }) } })) }))
      .mockResolvedValueOnce(completion({ content: '{"message":"OK"}' }))
      .mockResolvedValue(new Response(null, { status: 503 }))
    try {
      const event = makeEvent(JSON.stringify({ ...input, explain: true }), { 'content-type': 'application/json' })
      event.node.res.once = vi.fn()
      expect(await post(event)).toMatchObject({ message: 'OK' })
      expect(provider).toHaveBeenCalledTimes(2)
      const finish = event.node.res.once.mock.calls.filter(([type]: string[]) => type === 'finish')
      expect(finish).toHaveLength(['enabled', 'errors'].includes(mode) ? 1 : 0)
      if (mode === 'enabled') {
        finish[0][1]()
        expect(provider.mock.calls[2]![0]).toBe('https://b24-ui.bx-shef.by/mcp/')
        expect(String(provider.mock.calls[2]![1]!.body)).not.toMatch(/private|first|second|template|Окно/)
      }
    } finally {
      Reflect.deleteProperty(chatTools, name)
      provider.mockRestore()
    }
  })

  it('limits tools, reuses results and keeps SDK conditional', async () => {
    const call = { type: 'function', function: { name: 'b24-ui-search-components', arguments: '{"search":"button"}' } }
    const answer = { content: '{"message":"Подпись","changes":[{"component":"B24Button","field":"label","from":"A","value":"B"}]}' }
    const completion = (message: unknown) => Response.json({ choices: [{ message }] })
    const provider = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(completion({ tool_calls: ['a', 'b', 'c', 'd'].map(id => ({ ...call, id })) }))
      .mockResolvedValueOnce(completion(answer))
      .mockResolvedValueOnce(completion(answer))
    try {
      const result = await play(input)
      expect(result.changes[0].value).toBe('B')
      const payload = (index: number) => JSON.parse(String(provider.mock.calls[index]![1]!.body))
      expect(payload(0).tools.map((t: any) => t.function.name)).toEqual(['b24-ui-search-components'])
      expect(payload(0).messages[0].content).toContain('Nuxt skill')
      expect(payload(0).messages[0].content).not.toContain('Design review')
      expect(payload(1).tools).toBeUndefined()
      expect(payload(1).messages.filter((m: any) => m.role === 'tool')).toHaveLength(3)
      expect(search).toHaveBeenCalledTimes(1)
      await play({ ...input, prompt: 'Проверь интеграцию JS SDK' })
      expect(payload(2).tools).toBeUndefined()
      expect(sdkSearch).toHaveBeenCalledWith('search', { query: 'B24Frame', limit: 3 }, expect.anything())
      expect(payload(2).messages[0].content).toContain('SDK result')
      expect(payload(2).messages[0].content).toContain('Design review')
    } finally {
      provider.mockRestore()
    }
  })

  it('keeps the SDK version, migration snippet and link alongside a long page', async () => {
    const sourceUrl = 'https://b24-js-sdk.bx-shef.by/docs/migration/v1#callbatch'
    const hit = { results: [{ snippet: 'callBatch → batch.make' + 'x'.repeat(1400), sourceUrl }], version: '3.7.0' }
    sdkSearch.mockResolvedValueOnce({ data: JSON.stringify(hit) })
      .mockResolvedValueOnce({ data: '[callBatch](#callbatch)\n' + 'Начало'.repeat(800) + '\n### callBatch\ncallBatch: устарело' })
    const provider = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ choices: [{ message: { content: '{"message":"OK"}' } }] }))
    try {
      await play({ ...input, prompt: 'Как использовать callBatch?', explain: true })
      const system = JSON.parse(String(provider.mock.calls[0]![1]!.body)).messages[0].content
      const reference = JSON.parse(system.split('\n').at(-1))
      expect(reference.hit).toEqual({ sourceUrl, version: '3.7.0', snippet: expect.stringContaining('batch.make') })
      expect(reference.hit.snippet).toHaveLength(650)
      expect(reference.excerpt).toContain('callBatch: устарело')
      expect(sdkSearch).toHaveBeenLastCalledWith('get', { path: '/docs/migration/v1' }, expect.anything())
    } finally {
      provider.mockRestore()
    }
  })

  it('rejects invalid tool arguments and charges follow-up completions', async () => {
    search.mockClear()
    const headers = { 'x-forwarded-for': '203.0.113.66', 'content-type': 'application/json' }
    for (let i = 0; i < 19; i++) expect(await status(makeEvent(ok, headers))).toBe(200)
    const { default: post } = await loadRoute('../../docs/server/api/ai/play.post')
    const message = { tool_calls: [{ id: 'a', function: { name: 'b24-ui-search-components', arguments: '{}' } }] }
    const provider = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ choices: [{ message }] }))
    try {
      await expect(post(makeEvent(JSON.stringify(input), headers))).rejects.toMatchObject({ statusCode: 429 })
      expect(search).not.toHaveBeenCalled()
      expect(provider).toHaveBeenCalledTimes(1)
    } finally {
      provider.mockRestore()
    }
  })

  it('stops the model loop when the browser disconnects during a tool call', async () => {
    const { default: post } = await loadRoute('../../docs/server/api/ai/play.post')
    const event = makeEvent(JSON.stringify(input), { 'content-type': 'application/json' })
    const message = { tool_calls: [{ id: 'a', function: { name: 'b24-ui-search-components', arguments: '{"search":"abc"}' } }] }
    const provider = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ choices: [{ message }] }))
    try {
      search.mockImplementationOnce(() => event.node.res.on.mock.calls[0][1]())
      await expect(post(event)).rejects.toMatchObject({ statusCode: 502 })
      expect(provider).toHaveBeenCalledTimes(1)
    } finally {
      provider.mockRestore()
    }
  })

  it('can disable Play independently of documentation', async () => {
    state.config.playAiEnabled = false
    await expect(play(input)).rejects.toMatchObject({ statusCode: 404 })
    expect(await status(makeEvent(ok))).toBe(200)
  })

  it.each([false, true])('charges a single retry for invalid live operations, exhausted=%s', async (exhausted) => {
    const headers = { 'x-forwarded-for': exhausted ? '203.0.113.162' : '203.0.113.163', 'content-type': 'application/json' }
    const { default: post } = await loadRoute('../../docs/server/api/ai/play.post')
    if (exhausted) {
      for (let i = 0; i < 19; i++) expect(await status(makeEvent(ok, headers))).toBe(200)
    }
    const event = makeEvent(JSON.stringify({ liveForm: '0000-name00-phone00-comment00', prompt: 'Нужен ИНН вслед за названием' }), headers)
    const reply = (op: string) => Response.json({ choices: [{ message: { content: JSON.stringify({ ops: [op] }) } }] })
    const provider = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(reply('add tax after name'))
      .mockResolvedValueOnce(Response.json({ choices: [{ message: { content: '{"order":["name","tax","phone","comment"]}' } }] }))
    try {
      if (exhausted) {
        await expect(post(event)).rejects.toMatchObject({ statusCode: 429 })
        expect(event.responseHeaders['retry-after']).toBeGreaterThan(0)
        expect(provider).toHaveBeenCalledTimes(1)
      } else {
        await expect(post(event)).resolves.toEqual({ ops: ['after tax name'], source: 'model', retried: true })
        expect(JSON.parse(String(provider.mock.calls[1]![1]!.body)).messages.at(-1).content).toContain('плюс id нового поля при вставке')
        expect(provider).toHaveBeenCalledTimes(2)
      }
    } finally {
      provider.mockRestore()
    }
  })

  it('shares the documentation budget and stops before calling the model', async () => {
    const headers = { 'x-forwarded-for': '203.0.113.65', 'content-type': 'application/json' }
    const { default: post } = await loadRoute('../../docs/server/api/ai/play.post')
    for (let i = 0; i < 20; i++) expect(await status(makeEvent(ok, headers))).toBe(200)
    const event = makeEvent(JSON.stringify(input), headers)
    const provider = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected model call'))
    try {
      await expect(post(event)).rejects.toMatchObject({ statusCode: 429 })
      expect(event.responseHeaders['retry-after']).toBeGreaterThan(0)
      expect(provider).not.toHaveBeenCalled()
    } finally {
      provider.mockRestore()
    }
  })

  it('offers only a trusted matching recipe for a fresh example', async () => {
    const recipe = { id: 'sidepanel', title: 'Панель правил', keys: ['sidepanel'], components: [], code: '<template>Trusted example</template>', contract: 'Keep draft' }
    state.config.air = JSON.stringify({ patterns: [recipe] })
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const reply = () => Response.json({ choices: [{ message: { content: JSON.stringify({ message: 'OK', recipe: recipe.id }) } }] })
    const provider = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => reply())
    try {
      const request = { ...input, prompt: 'Собери SidePanel с подписью кнопки Закрыть' }
      await expect(play({ ...request, initial: true })).resolves.toEqual({ message: 'OK', code: recipe.code })
      const instructions = JSON.parse(String(provider.mock.calls[0]![1]!.body)).messages[0].content
      expect(instructions).toContain('Keep draft')
      expect(instructions).not.toContain('Trusted example')
      await expect(play(request)).rejects.toMatchObject({ statusCode: 502 })
      expect(warning).toHaveBeenCalledWith('[play] response failed', 'validation', { timeout: false })
      await expect(play({ ...request, explain: true })).resolves.toEqual({ message: 'OK' })
    } finally {
      warning.mockRestore()
      provider.mockRestore()
    }
  })

  it('serves a named Air starter locally and distinguishes an incomplete custom request', async () => {
    const recipe = { id: 'sidepanel', title: 'Панель правил', keys: ['sidepanel'], components: [], code: '<template>Trusted</template>' }
    state.config.air = JSON.stringify({ patterns: [recipe] })
    const provider = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ choices: [{ message: { content: '{' } }] }))
    try {
      const start = { ...input, prompt: 'Собери пример Air SidePanel', initial: true }
      await expect(play(start)).resolves.toMatchObject({ code: recipe.code })
      expect(provider).not.toHaveBeenCalled()
      const fallback = await play({ ...start, prompt: start.prompt + ' с сортировкой' })
      expect(provider).toHaveBeenCalledTimes(2)
      expect(fallback.confirm).toBe(true)
      expect(fallback.code).toBe(recipe.code)
      expect(fallback.message).toContain('без дополнительных правок')
    } finally {
      provider.mockRestore()
    }
  })

  it.each(['{', '', '{"message":"Краткий ответ на русском до 800 символов."}'])('keeps read-only retry context for %s', async (broken) => {
    const message = 'Подробная проверка. '.repeat(80)
    const reply = (content: string) => Response.json({ choices: [{ message: { content } }] })
    const provider = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(reply(broken))
      .mockResolvedValueOnce(reply(JSON.stringify({ message, recipe: 'sidepanel', items: [] })))
    try {
      const sample = { width: 559, height: 755, rows: ['B24Button#0 covered'], overflow: false }
      await expect(play({ ...input, tags: ['B24Card'], sample, explain: true })).resolves.toEqual({ message })
      expect(provider).toHaveBeenCalledTimes(2)
      const retry = JSON.parse(String(provider.mock.calls[1]![1]!.body))
      expect(retry).not.toHaveProperty('tools')
      expect(JSON.stringify(retry.messages)).not.toContain('currentApp')
      expect(retry.messages[0].content).toContain('не придумывай размеры')
      expect(JSON.parse(retry.messages[1].content)).toMatchObject({ prompt: input.prompt, draft: broken, sample, api: [{ name: 'B24Card' }] })
    } finally {
      provider.mockRestore()
    }
  })

  it('retains verified defaults and simple listener names without replaying the file', async () => {
    metadata.mockImplementation(async tag => ({
      pascalName: 'B24' + tag,
      props: tag === 'Chip'
        ? [{ name: 'show', default: 'true' }, { name: 'hideZero', default: false }]
        : [{ name: 'type', default: '\'button\'' }, { name: 'loading', default: '() => dangerous()' }],
      slots: [],
      emits: []
    }))
    const reply = (content: string) => Response.json({ choices: [{ message: { content } }] })
    const provider = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(reply('')).mockResolvedValueOnce(reply('{"message":"OK"}'))
    try {
      const code = '<template><B24Chip><B24Button @click="addToCalendar" @focus="log(privateValue)" /></B24Chip></template>'
      await play({ ...input, code, tags: ['B24Chip', 'B24Button', 'B24PromoModal'], explain: true })
      const request = JSON.parse(String(provider.mock.calls[0]![1]!.body))
      const refs = JSON.parse(request.messages[0].content.split('\n').at(-1))
      expect(refs[0].defaults).toEqual({ show: 'true', hideZero: false })
      expect(refs[1].defaults).toEqual({ type: '\'button\'' })
      expect(refs[2].check).toContain('closeOnClick=false')
      expect(refs[2].check).toContain('B24Button не закрывает окно автоматически')
      expect(refs[2].check).toContain('onClick необязателен')
      const retry = JSON.parse(String(provider.mock.calls[1]![1]!.body))
      const context = JSON.parse(retry.messages[1].content)
      expect(context.listeners).toEqual([['click', 'addToCalendar']])
      expect(context.api[0].defaults).toEqual(refs[0].defaults)
      expect(context.api[2].check).toContain('B24Button не закрывает окно автоматически')
      expect(retry.messages[1].content).not.toMatch(/privateValue|dangerous|currentApp/)
    } finally {
      provider.mockRestore()
    }
  })

  it('explains the current file without returning replacement code', async () => {
    const code = '<template><B24Button label="Создать" /></template>'
    const content = JSON.stringify({ message: 'Кнопка', items: [{ type: 'button', label: 'Удалить' }] })
    const provider = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ choices: [{ message: { content } }] }))
    try {
      await expect(play({ ...input, explain: true, image })).rejects.toMatchObject({ statusCode: 400 })
      await expect(play({ ...input, explain: 'true' })).rejects.toMatchObject({ statusCode: 400 })
      expect(provider).not.toHaveBeenCalled()
      await expect(play({ ...input, code, explain: true, history: 'previous image' })).resolves.toEqual({ message: 'Кнопка' })
      const { messages } = JSON.parse(String(provider.mock.calls[0]![1]!.body))
      expect(messages[0].content).toContain('Объясни пример')
      expect(JSON.parse(messages[1].content)).not.toHaveProperty('history')
      expect(JSON.parse(messages[1].content).currentApp).toBe(code)
    } finally {
      provider.mockRestore()
    }
  })

  it('distinguishes partial API from grouped documentation and keeps late event names', async () => {
    const { playDocs } = await loadRoute('../../docs/server/utils/playDocs')
    const raw = vi.fn().mockResolvedValue('# Раздел\n> Описание\n## Заголовки\nТекст примера\n## Устаревшие подкомпоненты\n| `B24SidebarBody` | слот #default у DashboardSidebar |')
    vi.stubGlobal('$fetch', raw)
    metadata.mockImplementation(async tag => tag === 'Form'
      ? { pascalName: 'B24Form', props: [], slots: [], emits: Array.from({ length: 15 }, (_, i) => ({ name: 'event' + i, type: 'T'.repeat(140) })) }
      : null)
    const result = await playDocs(['B24Card', 'B24SidebarBody'], 'b24Form proseH1 ProseH2', new AbortController().signal)
    expect(result.docs[0]).toMatchObject({ api: 'metadata', events: expect.stringContaining('event14'), check: expect.stringContaining('loadingAuto') })
    expect(result.docs[1]?.usage).toMatch(/^## Заголовки\nТекст примера/)
    expect(result.docs[4]?.usage).toContain('слот #default')
    expect(result.docs[3]).toMatchObject({ api: 'partial', name: 'B24Card', required: ['title'] })
    expect(result.docs[4]).toMatchObject({ api: 'page', slug: 'sidebar-layout', check: expect.stringContaining('DashboardSidebar') })
    expect(result.sources.filter(entry => entry.slug === 'headers-and-text').map(entry => entry.name)).toEqual(['ProseH1', 'ProseH2'])
    expect(raw).toHaveBeenCalledWith('/raw/docs/typography/headers-and-text.md', expect.anything())
  })

  it.each([[], ['B24Card', 'B24Chip', 'B24Button']].map(tags => ({ tags })))('keeps the Alert event distinct from a visibility model on retry after $tags', async ({ tags }) => {
    metadata.mockImplementation(async tag => ({ pascalName: 'B24' + tag, props: [{ name: 'close' }], emits: [{ name: 'update:open' }], slots: [] }))
    const reply = (content: string) => Response.json({ choices: [{ message: { content } }] })
    const provider = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(reply('{')).mockResolvedValueOnce(reply('{"message":"OK"}'))
    try {
      await play({ ...input, code: '<template><B24Alert /></template>', prompt: 'Скроется ли оповещение?', tags: [...tags, 'B24Alert'], explain: true })
      expect(provider).toHaveBeenCalledTimes(2)
      for (const [, request] of provider.mock.calls) {
        const { messages } = JSON.parse(String(request!.body))
        expect(messages[0].content).toContain('Не выводи предупреждение Vue')
      }
      const retry = JSON.parse(String(provider.mock.calls[1]![1]!.body))
      const { api } = JSON.parse(retry.messages[1].content)
      expect(api[tags.length]).toMatchObject({ name: 'B24Alert', models: [] })
      if (tags.length) expect(api[tags.length]).not.toHaveProperty('props')
      else expect(api[0].events).toContain('update:open')
      expect(api[tags.length].check).toContain('По умолчанию встроенной кнопки B24Alert нет')
      expect(api[tags.length].check).toContain('update:open со значением false')
      const first = JSON.parse(String(provider.mock.calls[0]![1]!.body))
      const docs = JSON.parse(first.messages[0].content.split('\n').at(-1))
      const alert = docs.find((entry: { name: string }) => entry.name === 'B24Alert')
      for (const hint of [alert.check, api[tags.length].check]) {
        expect(hint).toContain('const visible = ref(true)')
        expect(hint).toContain('<B24Alert v-if="visible" close @update:open="visible = $event" />')
        expect(hint).toContain('Не связывай флаг с экземпляром')
      }
    } finally {
      provider.mockRestore()
    }
  })

  it('includes the actual built-in Alert close payload in follow-up context', async () => {
    const { playDocs } = await loadRoute('../../docs/server/utils/playDocs')
    metadata.mockResolvedValue(null)
    vi.stubGlobal('$fetch', vi.fn().mockResolvedValue('## Использование'))
    const { docs } = await playDocs(['B24Alert'], 'Какое значение придёт при закрытии?', new AbortController().signal)
    expect(docs[0]?.check).toContain('update:open со значением false')
    expect(docs[0]?.check).toContain('v-if="visible" close @update:open="visible = $event"')
  })

  it('looks up Toast for an imperative example with only a button in the template', async () => {
    const { playDocs } = await loadRoute('../../docs/server/utils/playDocs')
    metadata.mockResolvedValue(null)
    vi.stubGlobal('$fetch', vi.fn().mockResolvedValue('## Использование\nУведомления'))
    const code = '<script setup>const toast = useToast()</script><template><B24Button @click="toast.add({ title: label })" /></template>'
    const { docs } = await playDocs(['B24Button'], 'Что делает кнопка?', new AbortController().signal, code)
    expect(docs[0]).toMatchObject({ name: 'B24Toast', slug: 'toast', check: expect.stringContaining('update(id') })
    expect(docs[0]?.check).toContain('const { id } = toast.add')
    expect(docs[1]?.name).toBe('B24Button')
    const provider = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ choices: [{ message: { content: '{"message":"OK"}' } }] }))
    try {
      await play({ code, prompt: 'App Chip PromoModal Button PageCTA Card Form Input Textarea Modal Badge', explain: true })
      const request = JSON.parse(String(provider.mock.calls[0]![1]!.body))
      const refs = JSON.parse(request.messages[0].content.split('\n').at(-1))
      expect(refs).toHaveLength(10)
      expect(refs.at(-1).name).toBe('B24Toast')
    } finally {
      provider.mockRestore()
    }
  })

  it('keeps required types at the end of long property lists', async () => {
    const { playDocs } = await loadRoute('../../docs/server/utils/playDocs')
    const props = Array.from({ length: 20 }, (_, i) => ({ name: 'prop' + i, type: 'T'.repeat(120) }))
    metadata.mockResolvedValue({ pascalName: 'B24Form', props: [...props, { name: 'state', type: 'object', required: true }], slots: [], emits: [] })
    const { docs } = await playDocs(['B24Form'], '', new AbortController().signal)
    expect(docs[0]?.propTypes).toContain('state: object')
    expect(docs[0]?.propTypes?.length).toBeLessThanOrEqual(1200)
    expect(docs[0]?.props).toHaveLength(21)
  })

  it('only proposes models that have both a prop and an update event', async () => {
    const { playDocs } = await loadRoute('../../docs/server/utils/playDocs')
    metadata.mockResolvedValue({
      pascalName: 'B24Chip', props: [{ name: 'show' }], slots: [], emits: [{ name: 'update:show' }, { name: 'update:open' }]
    })
    const result = await playDocs(['B24Chip'], '', new AbortController().signal)
    expect(result.docs[0]?.models).toEqual(['show'])
  })

  it.each(['Chip', 'B24Chip', 'b24-chip', 'b24chip', 'b24Chip'])('prioritizes %s.text over unrelated tags and ignores client model overrides', async (name) => {
    metadata.mockImplementation(async tag => tag === 'Chip'
      ? { pascalName: 'B24Chip', props: [{ name: 'text', type: 'string | number' }], slots: [], emits: [] }
      : null)
    state.config.deepseekModel = 'docs-only'
    const provider = vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      Response.json({ model: 'deepseek-v4-pro', choices: [{ message: { content: '{"message":"OK"}' } }] }))
    try {
      const body = { ...input, tags: ['B24App', 'B24Button', 'B24Input', 'B24Card'], prompt: name + '.text?', explain: true, model: 'override' }
      await play(body)
      const request = JSON.parse(String(provider.mock.calls[0]![1]!.body))
      expect(request.model).toBe('deepseek-v4-pro')
      expect(JSON.parse(request.messages[0].content.split('\n').at(-1))[0]).toMatchObject({ name: 'B24Chip', props: ['text'], propTypes: 'text: string | number' })
      state.config.playModel = 'deepseek-flash'
      await play(body)
      expect(JSON.parse(String(provider.mock.calls[1]![1]!.body)).model).toBe('deepseek-flash')
    } finally {
      provider.mockRestore()
    }
  })

  it('checks linked Play components against local API and usage, without trusting model links', async () => {
    const code = '<style>.a{content:"<B24Input>"}</style><template><!-- <B24Card /> --><b24-promo-modal primary-label="OK" @primary="go"><B24Button /></b24-promo-modal></template><custom><template><B24Modal/></template></custom>'
    metadata.mockImplementation(async name => name === 'PromoModal'
      ? { pascalName: 'B24PromoModal', props: [{ name: 'actions', type: 'ButtonProps[]' }], slots: [{ name: 'actions', type: '{ close: () => void }' }], emits: [{ name: 'update:open' }] }
      : null)
    const raw = vi.fn().mockResolvedValueOnce('## Использование\nКнопка открывает окно из основного слота.\n## Примеры\nЗадайте `onClick` у кнопки, чтобы выполнить действие перед закрытием окна.\n## Тема\nСкрытая тема')
    raw.mockRejectedValue(new Error('Page not found'))
    vi.stubGlobal('$fetch', raw)
    const content = JSON.stringify({ message: 'Используйте actions', sources: [{ slug: 'https://example.com' }] })
    const provider = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ choices: [{ message: { content } }] }))
    try {
      const result = await play({ prompt: 'Объясни B24PromoModal', code, tags: [...describeExample(parse(code))!.tags, 'B24Card/../fake'], explain: true })
      expect(result.sources).toEqual([{ name: 'B24PromoModal', slug: 'promo-modal' }])
      expect(metadata.mock.calls.map(args => args[0])).toEqual(['PromoModal', 'Button'])
      expect(raw).toHaveBeenCalledWith('/raw/docs/components/promo-modal.md', expect.objectContaining({ retry: 0 }))
      const { messages } = JSON.parse(String(provider.mock.calls[0]![1]!.body))
      const reference = JSON.parse(messages[0].content.split('\n').at(-1))
      expect(reference).toEqual([expect.objectContaining({
        props: ['actions'], propTypes: 'actions: ButtonProps[]', slots: 'actions: { close: () => void }', events: 'update:open',
        notes: expect.stringContaining('onClick'),
        usage: expect.stringContaining('основного слота')
      })])
      expect(messages[0].content).toContain('Не придумывай API')
      expect(messages[0].content).toContain('Vue fallthrough')
      expect(messages[0].content).toContain('перенести обе кнопки в слот #actions')
      expect(messages[0].content).not.toContain('primary-label')
      expect(messages[0].content).not.toContain('Скрытая тема')
    } finally {
      provider.mockRestore()
    }
  })

  it('bounds documentation lookups and keeps working without metadata', async () => {
    metadata.mockRejectedValue(new Error('Unavailable'))
    const provider = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ choices: [{ message: { content: '{"message":"Нет сведений"}' } }] }))
    try {
      const code = '<template><b24-page-cta title="a" title="b"/><B24App/><B24Button/><B24PromoModal/><B24Card/><B24Form/><B24Input/><B24Textarea/><B24Modal/><B24Badge/><B24Switch/><B24Checkbox/></template>'
      await expect(play({ code, tags: describeExample(parse(code))?.tags, prompt: 'B24Button B24PromoModal B24Card B24Form B24Input B24Textarea B24Modal B24Badge B24Switch B24Checkbox', explain: true })).resolves.toEqual({ message: 'Нет сведений' })
      expect(metadata).toHaveBeenCalledTimes(10)
      expect(metadata.mock.calls.slice(0, 2).map(args => args[0])).toEqual(['Button', 'PromoModal'])
      expect(provider).toHaveBeenCalledTimes(1)
    } finally {
      provider.mockRestore()
    }
  })

  it('keeps a documentation page when the generated API is missing', async () => {
    vi.stubGlobal('$fetch', vi.fn().mockResolvedValue('## Использование\nОписание из документации'))
    const provider = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ choices: [{ message: { content: '{"message":"Проверено"}' } }] }))
    try {
      const result = await play({ ...input, prompt: 'Объясни b24-page-cta' })
      expect(result.sources).toEqual([{ name: 'B24PageCTA', slug: 'page-cta' }])
      const { messages } = JSON.parse(String(provider.mock.calls[0]![1]!.body))
      expect(messages[0].content).toContain('Описание из документации')
    } finally {
      provider.mockRestore()
    }
  })

  it.each([true, false])('preserves the example on a damaged frame with only background, initial=%s', async (initial) => {
    const result = (value: unknown) => Response.json({ choices: [{ message: { content: JSON.stringify(value) } }] })
    const broken = { role: 'Карточка', text: 'Компания', box: [500, 0, 600, 400] }
    const frame = { regions: [{ role: 'Фон страницы', text: 'Портал', box: [0, 0, 1000, 1000] }, broken] }
    const provider = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(result(frame))
      .mockResolvedValueOnce(result(frame))
      .mockResolvedValueOnce(result({ message: 'Аудит' }))
    try {
      const request = { ...input, initial, image, prompt: initial ? 'Собери интерфейс по кадру' : 'Измени по кадру' }
      await expect(play(request)).resolves.toEqual({ message: expect.stringContaining('Обрежьте') })
      expect(provider).toHaveBeenCalledOnce()
      await expect(play({ ...request, prompt: 'Проверь UX' })).resolves.toMatchObject({ message: 'Аудит' })
      expect(provider).toHaveBeenCalledTimes(3)
    } finally {
      provider.mockRestore()
    }
  })

  it('reports only bounded reason codes for rejected generations', async () => {
    const reply = (content: string) => Response.json({ choices: [{ message: { content } }] })
    const provider = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(reply('private broken JSON'))
      .mockResolvedValueOnce(reply(JSON.stringify({ message: 'Ответ', items: [{ type: 'feed', label: 'private' }] })))
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const { default: post } = await loadRoute('../../docs/server/api/ai/play.post')
      const event = makeEvent(JSON.stringify({ ...input, initial: true, prompt: 'Собери чат' }), { 'content-type': 'application/json' })
      await expect(post(event)).rejects.toMatchObject({ statusCode: 502 })
      expect(event.responseHeaders).toMatchObject({ 'x-play-validation': 'json', 'x-play-validation-retry': 'feed' })
      expect(JSON.stringify(event.responseHeaders)).not.toContain('private')
    } finally {
      warning.mockRestore()
      provider.mockRestore()
    }
  })

  it.each([true, false])('supports a local history with and without a reference frame (%s)', async (shot) => {
    const result = (value: unknown) => Response.json({ choices: [{ message: { content: JSON.stringify(value) } }] })
    const provider = vi.spyOn(globalThis, 'fetch')
    if (shot) provider.mockResolvedValueOnce(result({ regions: [{ role: 'форма', text: 'Сообщение Отправить', box: [0, 0, 900, 800] }] }))
    provider.mockResolvedValueOnce(result({ message: 'История', items: [
      { type: 'feed', entries: ['Первая запись'], label: 'Сообщение', action: 'Отправить' }
    ] }))
    try {
      const response = await play({ ...input, initial: true, image: shot ? image : undefined, prompt: shot ? 'Собери по кадру' : 'Собери чат с локальной историей' })
      expect(JSON.parse(String(provider.mock.calls.at(-1)![1]!.body)).messages[0].content).toContain('"type":"feed"')
      expect(response.code).toContain('role="log"')
      expect(response.code).toContain('Первая запись')
    } finally {
      provider.mockRestore()
    }
  })

  it('retries a screenshot confirmation where the primary action only pulses', async () => {
    const result = (value: unknown) => Response.json({ choices: [{ message: { content: JSON.stringify(value) } }] })
    const draft = (close: boolean) => result({
      message: 'Подтверждение', items: [{ type: 'modal', label: 'Открыть', title: 'Подтвердить?', items: [
        { type: 'button', label: 'Да', pulse: true, close }, { type: 'button', label: 'Нет', close: true }
      ] }]
    })
    const provider = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(result({ regions: [{ role: 'Окно', text: 'Подтвердить? Да Нет', box: [0, 0, 900, 800] }] }))
      .mockResolvedValueOnce(draft(false))
      .mockResolvedValueOnce(draft(true))
    try {
      const response = await play({ ...input, initial: true, image, prompt: 'Собери окно по кадру' })
      expect(response.code.match(/@click="open1 = false"/g)).toHaveLength(2)
      expect(provider).toHaveBeenCalledTimes(3)
      expect(JSON.parse(String(provider.mock.calls[2]![1]!.body)).messages.at(-1).content).toContain('close:true')
    } finally {
      provider.mockRestore()
    }
  })

  it('passes the recognized standalone table layout through to the renderer', async () => {
    const result = (value: unknown) => Response.json({ choices: [{ message: { content: JSON.stringify(value) } }] })
    state.config.screens = { table: readFileSync('docs/server/play/table.vue.txt', 'utf8') }
    const region = { role: 'Список', text: 'Клиенты Имя Город Север Минск', box: [0, 0, 900, 800] }
    const provider = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(result({ kind: 'table', standaloneTable: true, regions: [region] }))
      .mockResolvedValueOnce(result({ message: 'Список', title: 'Клиенты', placeholder: 'Поиск', headers: ['Имя', 'Город'], rows: [['Север', 'Минск']] }))
    try {
      const response = await play({ ...input, initial: true, image, prompt: 'Собери таблицу' })
      expect(response.code).toContain('const standalone = true')
      expect(provider).toHaveBeenCalledTimes(2)
    } finally {
      provider.mockRestore()
    }
  })

  it('routes recognized frame labels to interactive Air screens without a text fallback', async () => {
    const result = (value: unknown) => Response.json({ choices: [{ message: { content: JSON.stringify(value) } }] })
    const frame = (text: string) => result({ kind: 'other', regions: [{ role: 'Окно', text, box: [0, 0, 600, 500] }] })
    state.config.screens = Object.fromEntries(['office', 'catalog'].map(name => [name, readFileSync('docs/server/play/' + name + '.vue.txt', 'utf8')]))
    const provider = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(frame('Создать офис. Офисы на карте. Кто на месте. Офис в профиле'))
      .mockResolvedValueOnce(result({ message: 'Промо', title: 'Офисы', action: 'Создать офис', benefits: [['Карта', 'Адрес'], ['Коллеги', 'На месте'], ['Профиль', 'Офис']] }))
      .mockResolvedValueOnce(frame('Вайбкод. Приложений коллег пока нет. Создать приложение'))
      .mockResolvedValueOnce(result({ message: 'Каталог', title: 'Вайбкод', empty: 'Приложений коллег пока нет', placeholder: 'Поиск', apps: [] }))
    try {
      const request = { ...input, initial: true, image, prompt: 'Собери интерфейс по кадру' }
      const promo = await play(request)
      expect(promo.code).toContain('#character')
      expect(promo.code).toContain('created = true; close()')
      const catalog = await play(request)
      expect(catalog.code).toContain('populated = true; find()')
      expect(catalog.code).toContain('const apps = ["Почта","Календарь"]')
      expect(provider).toHaveBeenCalledTimes(4)
    } finally {
      delete state.config.screens
      provider.mockRestore()
    }
  })

  it('rescues the complete office promo after two invalid structures only', async () => {
    const result = (value: unknown) => Response.json({ choices: [{ message: { content: JSON.stringify(value) } }] })
    const regions = ['Офисы', 'Офисы на карте; Адрес', 'Кто на месте; Люди', 'Офис в профиле; Карта', 'Создать офис']
      .map(text => ({ role: 'текст', box: [0, 0, 300, 100], text }))
    state.config.screens = { office: readFileSync('docs/server/play/office.vue.txt', 'utf8') }
    const provider = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(result({ kind: 'other', regions }))
      .mockResolvedValueOnce(result({ message: 'Неполное промо' }))
      .mockResolvedValueOnce(result({ message: 'Без структуры' }))
    try {
      const draft = await play({ ...input, initial: true, image, prompt: 'Собери интерфейс по кадру' })
      expect(draft.code).toContain('created = true; close()')
      expect(draft.confirm).toBe(true)
      expect(provider).toHaveBeenCalledTimes(3)
    } finally {
      delete state.config.screens
      provider.mockRestore()
    }
  })

  it('returns a structured name only for UX questions and no frame geometry for text', async () => {
    const fix = { component: 'B24Input', index: 0, name: 'Поиск' }
    const answer = { message: 'Проверьте подпись', fix }
    const provider = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ choices: [{ message: { content: JSON.stringify(answer) } }] }))
    try {
      const question = { ...input, code: '<template><B24Input /></template>', explain: true }
      expect(await play({ ...question, prompt: 'Проверь UX' })).toEqual(answer)
      const audit = JSON.parse(String(provider.mock.calls[0]![1]!.body)).messages[0].content
      expect(audit).toContain('B24Textarea Enter')
      expect(audit).toContain('не дефект доступности')
      expect(await play({ ...question, prompt: 'Что это?' })).toEqual({ message: answer.message })
    } finally {
      provider.mockRestore()
    }
  })

  it('keeps only numeric reference geometry and a surface kind on a frame audit retry', async () => {
    const box = [10, 20, 750, 510]
    const frame = { regions: [{ role: 'карточка', box, text: 'PrivateOCR' }] }
    const reply = (content: string) => Response.json({ choices: [{ message: { content } }] })
    const provider = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(reply(JSON.stringify(frame)))
      .mockResolvedValueOnce(reply('{'))
      .mockResolvedValueOnce(reply('{"message":"OK"}'))
    try {
      await play({ ...input, initial: true, image, prompt: 'Проверь положение карточки' })
      const retry = JSON.parse(String(provider.mock.calls[2]![1]!.body))
      const content = retry.messages[1].content
      expect(JSON.parse(content).referenceBox).toEqual({ kind: 'B24Card', box, width: 1, height: 1 })
      expect(content).not.toMatch(/PrivateOCR|currentApp|data:image/)
    } finally {
      provider.mockRestore()
    }
  })

  it.each(['selected', 'draft', 'uncertain', 'text-only', 'approximate', 'outside', 'missing', 'imprecise', 'renamed'])('keeps an explicit local result separate from image text on a card (%s)', async (mode) => {
    const result = (data: unknown) => Response.json({ choices: [{ message: { content: JSON.stringify(data) } }] })
    const ordinary = { message: 'Абзац', items: [{ type: 'text', label: 'Начало' }] }
    const frame = { uncertain: mode === 'uncertain' ? 'Не видна ссылка' : '', regions: [
      { role: 'карточка', box: [0, 0, 900, 800] },
      { role: 'заголовок', text: 'Календарь', box: [20, 10, 500, 100] },
      { role: 'текст', text: 'Начало в 10:00', box: [20, 200, 500, 100] },
      { role: 'кнопка', text: 'Записаться', box: [20, 350, 300, 100] }
    ] }
    const renamed = {
      message: 'Новая карточка',
      state: { status: '' },
      items: [{ component: 'B24Card', items: [
        { component: 'B24Button', props: { label: 'Готово' }, events: { click: { state: 'status', value: 'Вы записаны' } } },
        { component: 'B24Badge', bind: { label: 'status' } }
      ] }]
    }
    if (['approximate', 'imprecise', 'renamed'].includes(mode)) frame.regions.shift()
    if (mode === 'outside') frame.regions[0]!.box[0] = 25
    if (mode === 'missing') frame.regions[1]!.box = []
    const provider = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(result(frame))
      .mockResolvedValueOnce(result(mode === 'imprecise' ? { useFeedbackCard: true } : mode === 'approximate' ? ordinary : { useFeedbackCard: true, extra: true }))
      .mockResolvedValueOnce(result(mode === 'selected' ? { useFeedbackCard: true } : mode === 'renamed' ? renamed : ['text-only', 'approximate'].includes(mode) ? ordinary : { message: 'Нет кода' }))
    try {
      const { default: post } = await loadRoute('../../docs/server/api/ai/play.post')
      const prompt = 'Собери интерфейс по кадру через B24Card. Сохрани текст, положение, размеры и кнопку. После нажатия должно появиться «Вы записаны».'
      const event = makeEvent(JSON.stringify({ ...input, initial: true, image, prompt }), { 'content-type': 'application/json' })
      const built = await post(event)
      if (['approximate', 'outside', 'missing', 'imprecise', 'renamed'].includes(mode)) {
        expect(provider).toHaveBeenCalledTimes(mode === 'imprecise' ? 2 : 3)
        expect(built.confirm).toBe(true)
        expect(built.bounds).toBeUndefined()
        expect(event.responseHeaders['x-play-review']).toBeUndefined()
        if (mode === 'missing') {
          expect(event.responseHeaders['x-play-card-skip']).toBe('missing')
          expect(built.code).not.toContain('<B24Button')
        } else {
          expect(event.responseHeaders['x-play-card']).toBe('approximate')
          expect(built.code).toContain('<B24Button label="Записаться" @click="done = true"')
          expect(built.code).toContain('Вы записаны')
          expect(built.code).toContain('Начало в 10:00')
          expect(built.code).toContain('Календарь')
        }
        return
      }
      const draft = mode === 'draft' || mode === 'text-only'
      expect(event.responseHeaders['x-play-card']).toBe(mode === 'uncertain' ? undefined : draft ? 'draft' : 'selected')
      if (draft) expect(built.message).toContain('Размеры и положение приблизительные')
      expect(provider).toHaveBeenCalledTimes(3)
      const reader = String(provider.mock.calls[0]![1]!.body)
      expect(reader).toContain('внешний контур без текста')
      expect(reader).not.toContain('Вы записаны')
      const writer = JSON.parse(String(provider.mock.calls[1]![1]!.body))
      expect(writer.response_format).toEqual({ type: 'json_object' })
      expect(writer.messages[0].content).toMatch(/\bJSON\b/i)
      if (mode === 'uncertain') {
        expect(event.responseHeaders['x-play-card-skip']).toBe('uncertain')
        expect(writer.messages[0].content).toContain('events.click.value с точным текстом')
        expect(built.confirm).toBe(true)
        expect(built.code).not.toContain('<B24Button')
        expect(built.code).not.toContain('Вы записаны')
        return
      }
      expect(!!built.confirm).toBe(draft)
      expect(JSON.parse(String(provider.mock.calls[2]![1]!.body)).messages.at(-1).content).toContain('useFeedbackCard')
      expect(writer.tools).toBeUndefined()
      expect(writer.messages[0].content).toContain('useFeedbackCard')
      expect(built.bounds).toMatchObject({ kind: 'B24Card', box: [0, 0, 900, 800] })
      expect(built.code).toContain('<B24Card>')
      expect(built.code).toContain('Начало в 10:00')
      expect(built.code).toContain('label="Записаться" @click="done = true"')
      expect(built.code).toContain('v-if="done" class="mt-3">Вы записаны')
    } finally {
      provider.mockRestore()
    }
  })

  it('retries missing frame code once, keeps audit read-only and recovers invalid review JSON', async () => {
    const result = (value: unknown) => Response.json({ choices: [{ message: { content: JSON.stringify(value) } }] })
    const frame = { kind: 'other', regions: [{ role: 'Окно', box: [0, 0, 500, 400] }] }
    const button = { message: 'Кнопка', items: [{ type: 'button', label: 'Далее' }] }
    const provider = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(result(frame))
      .mockResolvedValueOnce(result({ message: 'Собрал' }))
      .mockResolvedValueOnce(result(button))
      .mockResolvedValueOnce(result(frame))
      .mockResolvedValueOnce(result(button))
      .mockResolvedValueOnce(result({ message: 'Проверка', ops: [{ op: 'remove' }] }))
      .mockResolvedValueOnce(result({ message: 'Проверить подпись' }))
      .mockResolvedValueOnce(result({ message: 'Без замечаний', ops: [] }))
    try {
      const request = { ...input, initial: true, image }
      const built = await play({ ...request, prompt: 'Собери экран' })
      expect(built.code).toContain('Далее')
      expect(built).toMatchObject({ bounds: { kind: 'dialog', box: [0, 0, 500, 400] } })
      const audit = await play({ ...request, prompt: 'Проверь UX' })
      expect(audit.message).toBe('Кнопка')
      expect(audit.code).toBeUndefined()
      expect(await play({ ...input, verify: true })).toMatchObject({ message: 'Проверить подпись' })
      expect(await play({ ...input, verify: true })).toMatchObject({ message: 'Без замечаний' })
      expect(provider).toHaveBeenCalledTimes(8)
      const verifyRetry = JSON.parse(String(provider.mock.calls[6]![1]!.body))
      expect(verifyRetry.messages[0].content).toContain('скомпилированный черновик')
      expect(verifyRetry.messages[0].content).toContain('role="status"')
      expect(verifyRetry.messages[0].content).toContain('h1–h6')
      expect(verifyRetry.messages[1].content).toContain('currentApp')
      expect(verifyRetry.tools).toBeUndefined()
    } finally {
      provider.mockRestore()
    }
  })

  it.each([true, false])('uses the measured panel width and requires confirmation on text recovery, valid=%s', async (valid) => {
    const result = (value: unknown) => Response.json({ choices: [{ message: { content: JSON.stringify(value) } }] })
    const provider = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(result({ kind: 'panel', regions: [{ role: 'Панель', box: [400, 10, 580, 940], text: 'Настройки <script> {{ a }}' }] }))
      .mockResolvedValueOnce(result(valid ? { message: 'Настройки', title: 'Настройки', items: [{ type: 'switch', label: 'Режим' }], actions: [{ label: 'Сохранить' }] } : {}))
      .mockResolvedValueOnce(result({}))
    try {
      const answer = await play({ ...input, prompt: 'Пожалуйста, собери экран', initial: true, image })
      if (valid) {
        expect(answer.code).toContain('md:w-[58vw]')
        expect(answer.code).toContain('B24Slideover')
        expect(provider).toHaveBeenCalledTimes(2)
      } else {
        expect(answer).not.toHaveProperty('bounds')
        expect(answer.confirm).toBe(true)
        expect(answer.code).toContain('Настройки &lt;script&gt;')
        expect(answer.code).not.toContain('{{')
        expect(provider).toHaveBeenCalledTimes(3)
      }
    } finally {
      provider.mockRestore()
    }
  })

  it('does not recover unrelated text when only a fragment was requested', async () => {
    const result = (value: unknown) => Response.json({ choices: [{ message: { content: JSON.stringify(value) } }] })
    const provider = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(result({ kind: 'other', regions: [{ role: 'Фон', box: [0, 0, 900, 800], text: 'Приватная подпись' }] }))
      .mockResolvedValueOnce(result({}))
      .mockResolvedValueOnce(result({}))
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      await expect(play({ ...input, prompt: 'Собери только панель', initial: true, image })).rejects.toMatchObject({ statusCode: 502 })
      expect(warning).toHaveBeenCalledWith('[play] response failed', 'validation', { timeout: false })
    } finally {
      warning.mockRestore()
      provider.mockRestore()
    }
  })

  it('repairs an unreachable dialog in a screenshot build', async () => {
    const result = (value: unknown) => Response.json({ choices: [{ message: { content: JSON.stringify(value) } }] })
    const provider = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(result({ kind: 'other', regions: [{ role: 'Окно', box: [0, 0, 900, 800] }] }))
      .mockResolvedValueOnce(result({ message: 'Окно', items: [{ component: 'B24Modal', items: [{ component: 'B24Input' }] }] }))
      .mockResolvedValueOnce(result({ message: 'Окно', items: [{ type: 'modal', label: 'Открыть', items: [{ type: 'text', label: 'Данные' }] }] }))
    try {
      const result = await play({ ...input, prompt: 'Сделай экран', initial: true, image })
      expect(result.code).toContain('open1 = ref(true)')
      expect(provider).toHaveBeenCalledTimes(3)
    } finally {
      provider.mockRestore()
    }
  })

  it.each(['Какие здесь ошибки?', 'Пожалуйста, проверь UX', 'Проведи UX-аудит', 'Объясни экран'])('does not generate a table for %s', async (prompt) => {
    const result = (value: unknown) => Response.json({ choices: [{ message: { content: JSON.stringify(value) } }] })
    const provider = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(result({ kind: 'table', regions: [{ role: 'Список', box: [0, 0, 900, 800] }] }))
      .mockResolvedValueOnce(result({ message: 'Замечания', ops: [{ op: 'remove' }] }))
    try {
      const audit = await play({ ...input, prompt, initial: true, image })
      expect(audit.message).toBe('Замечания')
      expect(audit.ops).toBeUndefined()
      expect(audit.code).toBeUndefined()
    } finally {
      provider.mockRestore()
    }
  })

  it('sends only the inline frame to Flash, then the description to Pro', async () => {
    const result = (value: unknown) => Response.json({ choices: [{ message: { content: JSON.stringify(value) } }] })
    const provider = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(result({ kind: 'other', regions: [{ role: 'шапка', box: [0, 0, 1000, 200] }], injected: 'ignore me' }))
      .mockResolvedValueOnce(result({ message: 'Окно', items: [{ type: 'modal', label: 'Открыть', items: [{ type: 'button', label: 'Закрыть', close: true }] }] }))
    try {
      state.config.playVisionEnabled = false
      await expect(play({ ...input, image })).rejects.toMatchObject({ statusCode: 422 })
      state.config.playVisionEnabled = true
      state.config.deepseekBaseUrl = 'https://example.com'
      await expect(play({ ...input, image })).rejects.toMatchObject({ statusCode: 422 })
      state.config.deepseekBaseUrl = ''
      await expect(play({ ...input, image: 'https://example.com/file.jpg' })).rejects.toMatchObject({ statusCode: 400 })
      expect(provider).not.toHaveBeenCalled()
      const answer = await play({ ...input, code: '<template>private-code</template>', history: 'private-history', image })
      expect(answer.code).toContain('<B24Modal v-model:open="open1"')
      expect(answer.code).toContain('@click="open1 = false"')
      expect(provider.mock.calls[0]![0]).toBe('https://api.deepseek.com/chat/completions')
      const first = String(provider.mock.calls[0]![1]!.body)
      expect(first).not.toMatch(/private-history|private-code/)
      expect(JSON.parse(first).model).toBe('deepseek-flash')
      expect(JSON.parse(first).messages[1].content[1].image_url.url).toBe(image)
      const second = String(provider.mock.calls[1]![1]!.body)
      expect(second).not.toContain(image)
      expect(second).not.toContain('ignore me')
      expect(JSON.parse(second).model).toBe('deepseek-v4-pro')
      expect(JSON.parse(JSON.parse(second).messages[1].content).referenceFrame.dimensions).toEqual({ width: 1, height: 1 })
    } finally {
      provider.mockRestore()
    }
  })

  it('stops on a malformed frame description without forwarding it or retrying', async () => {
    const provider = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({ choices: [{ message: { content: '{"regions":[]}' } }] }))
    try {
      const { default: post } = await loadRoute('../../docs/server/api/ai/play.post')
      const event = makeEvent(JSON.stringify({ ...input, image }), { 'content-type': 'application/json' })
      await expect(post(event)).rejects.toMatchObject({ statusCode: 502 })
      expect(event.responseHeaders).toMatchObject({ 'x-play-failure': 'image', 'x-play-image-stage': 'regions' })
      expect(provider).toHaveBeenCalledTimes(1)
    } finally {
      provider.mockRestore()
    }
  })
})
