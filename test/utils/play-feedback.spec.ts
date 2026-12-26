import { randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { z } from 'zod'
import { fields, reportFor } from '../../docs/server/feedback/report'
import { claimFeedback, createPlayFeedback, observePlaySearch } from '../../docs/server/utils/playFeedback'

const feedback = 'b24-ui-agent-feedback'
const search = 'b24-ui-search-documentation'
function server(mode: string, claim: ReturnType<typeof claimFeedback> = async () => randomUUID()) {
  const requests: Record<string, any>[] = []
  const transport = vi.fn(async (url: string | URL | Request, options?: RequestInit) => {
    const { method, id, params } = JSON.parse(String(options!.body))
    requests.push({ method, params, id, body: options!.body, headers: options!.headers, url, credentials: options!.credentials, redirect: options!.redirect })
    const ok = (result: unknown) => Response.json({ result, id, jsonrpc: '2.0' })
    if (mode === 'offline') throw new Error('No MCP')
    if (method === 'initialize') return ok({
      protocolVersion: '2025-06-18', capabilities: { tools: {} },
      instructions: mode === 'silent' ? '' : mode === 'denied policy' ? 'Never use ' + feedback : 'Если заметил проблему или хочешь предложить улучшение MCP, отправь обезличенный отзыв через b24-ui-agent-feedback. Одно замечание отправляй только один раз. Не передавай код, переписку, данные клиентов и секреты.'
    })
    if (method === 'notifications/initialized') return new Response(null, { status: 202 })
    if (method === 'tools/list') {
      const names = {
        feedbackId: { type: 'string', format: 'uuid', pattern: mode === 'bad uuid' ? '^0$' : '^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$' },
        kind: { enum: ['suggestion', 'problem'] }, tool: { enum: [search] },
        expected: { enum: mode === 'incompatible' ? ['other'] : ['batch_search', 'search'] },
        result: { enum: ['error', 'missing'] }
      }
      if (mode === 'constraint') Object.assign(names.expected, { not: { const: 'batch_search' } })
      const tools: any[] = [{ name: search, inputSchema: { properties: mode === 'supported' ? { queries: {} } : { search: { type: 'string' } } } }]
      if (mode !== 'absent') tools.push({ name: feedback, inputSchema: mode === 'catalogue'
        ? z.toJSONSchema(z.strictObject(fields))
        : {
            type: 'object', properties: names, required: [...Object.keys(names), ...(mode === 'extra' ? ['comment'] : [])]
          } })
      return ok({ tools })
    }
    if (mode === 'retry' && requests.length === 4) throw new Error('transport failed')
    if (mode === 'denied') return new Response(null, { status: 403 })
    if (mode === 'busy') return new Response(null, { status: 503 })
    if (mode === 'unknown') return ok({ structuredContent: { status: 'unknown' } })
    if (mode === 'broken stream') return new Response('data: {', { headers: { 'content-type': 'text/event-stream' } })
    if (mode === 'malformed') return new Response('{')
    if (mode === 'large') return new Response(' '.repeat(512001))
    if (mode === 'stream') {
      const data = JSON.stringify({ jsonrpc: '2.0', id, result: { structuredContent: { status: 'sent', issueNumber: 123 } } })
      return new Response('data: {"jsonrpc":"2.0","method":"notifications/message"}\n\ndata: ' + data + '\n\n', { headers: { 'content-type': 'text/event-stream' } })
    }
    if (mode === 'no number') return ok({ structuredContent: { status: 'sent' } })
    return ok({ content: [{ type: 'text', text: JSON.stringify({ status: 'sent', issueNumber: 123 }) }] })
  })
  return { send: createPlayFeedback(transport as typeof fetch, claim), requests }
}

it.each(['absent', 'bad uuid', 'silent', 'constraint', 'supported', 'incompatible', 'extra', 'offline', 'denied policy'])('sends nothing without feedback capabilities (%s)', async (mode) => {
  const { send, requests } = server(mode)
  await Promise.all([send('batch'), send('batch')])
  await send('batch')
  expect(requests.map(r => r.method)).toEqual(mode === 'offline' ? ['initialize'] : ['initialize', 'notifications/initialized', 'tools/list'])
})

it.each(['sent', 'retry', 'busy', 'unknown', 'no number', 'denied', 'stream', 'large', 'malformed', 'broken stream'])('keeps feedback bounded, anonymous and idempotent (%s)', async (mode) => {
  const { send, requests } = server(mode)
  expect(await send('batch')).toBe(['sent', 'retry', 'stream'].includes(mode) ? 'sent' : undefined)
  await send('batch')
  const calls = requests.filter(r => r.method === 'tools/call')
  expect(calls).toHaveLength(['retry', 'busy'].includes(mode) ? 2 : 1)
  expect(calls[0]!.params).toEqual({ name: feedback, arguments: {
    feedbackId: expect.stringMatching(/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/),
    kind: 'suggestion', tool: search, expected: 'batch_search', result: 'missing'
  } })
  expect(new Set(calls.map(call => JSON.stringify(call.params))).size).toBe(1)
  expect(new Set(calls.map(call => call.id)).size).toBe(calls.length)
  for (const request of requests) {
    expect(request.url).toBe('https://b24-ui.bx-shef.by/mcp/')
    expect(request.credentials).toBe('omit')
    expect(request.redirect).toBe('error')
    expect(JSON.stringify(request)).not.toMatch(/authorization|cookie|private.test|github|prompt|history/i)
  }
})

it('does not connect on a single observation and starts only after the reply', async () => {
  const tasks: (() => void)[] = []
  const send = vi.fn(async () => undefined)
  const observe = observePlaySearch(task => tasks.push(task), send)
  observe('success')
  observe('failure')
  expect(tasks).toHaveLength(0)
  observe('failure')
  observe('failure')
  expect(tasks).toHaveLength(1)
  expect(send).not.toHaveBeenCalled()
  tasks[0]!()
  expect(send).toHaveBeenCalledExactlyOnceWith('failed')
})

it('retains an unknown observation across workers and allocates a new UUID for a different one', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'play-feedback-'))
  try {
    const claim = claimFeedback(dir)
    const first = server('unknown', claim)
    const next = server('sent', claim)
    await first.send('batch')
    await next.send('batch')
    expect(next.requests.some(r => r.method === 'tools/call')).toBe(false)
    const other = server('sent', claim)
    expect(await other.send('failed')).toBe('sent')
    const original = await readFile(join(dir, 'batch.id'), 'utf8')
    expect(original).toBe(first.requests.at(-1)!.params.arguments.feedbackId)
    expect(original).not.toBe(other.requests.at(-1)!.params.arguments.feedbackId)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

it.each(['batch', 'failed'] as const)('matches the published MCP catalogue for %s', async (observation) => {
  const { send, requests } = server('catalogue')
  expect(await send(observation)).toBe('sent')
  const input = requests.find(request => request.method === 'tools/call')?.params.arguments
  expect(reportFor(input, [])?.data).toEqual(input)
  expect(input.expected).toBe(observation === 'batch' ? 'batch_search' : 'search')
})
