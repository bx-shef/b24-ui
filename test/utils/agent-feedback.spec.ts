import { randomUUID } from 'node:crypto'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fields } from '../../docs/server/feedback/report'

const fetchMock = vi.fn<typeof fetch>()
const components = ['Button']
const report = () => ({
  feedbackId: randomUUID(),
  kind: 'problem',
  expected: 'prevent_duplicate_click',
  component: 'Button',
  result: 'duplicate_click'
})

async function send(data: object, address = 'client') {
  const { agentFeedback } = await import('../../docs/server/feedback/service')
  return agentFeedback(data, components, address)
}

describe('MCP agent feedback', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.stubEnv('FEEDBACK_DATABASE', ':memory:')
    vi.stubEnv('FEEDBACK_ENABLED', 'true')
    vi.stubEnv('FEEDBACK_GITHUB_TOKEN', 'private-test-value')
    vi.stubEnv('FEEDBACK_GITHUB_REPOSITORY', 'bx-shef/b24-ui')
    vi.stubGlobal('fetch', fetchMock.mockReset())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('keeps the closed tool catalogue in sync', () => {
    expect(fields.tool.unwrap().options.slice().sort()).toEqual(readdirSync('docs/server/mcp/tools')
      .filter(name => name !== 'b24-ui-agent-feedback.ts' && name.endsWith('.ts'))
      .map(name => name.slice(0, -3)).sort())
  })

  it.each([
    ['FEEDBACK_ENABLED', 'false'], ['FEEDBACK_ENABLED', ''], ['FEEDBACK_GITHUB_REPOSITORY', 'other/repo'],
    ['FEEDBACK_GITHUB_TOKEN', '']
  ])('requires the complete server configuration including %s', async (name, value) => {
    const { feedbackEnabled } = await import('../../docs/server/feedback/service')
    expect(feedbackEnabled()).toBe(true)
    vi.stubEnv(name, value)
    expect(feedbackEnabled()).toBe(false)
    expect(await send(report())).toEqual({ status: 'disabled' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects free text, foreign destinations and unknown catalogue values', async () => {
    for (const unsafe of [{ query: 'private' }, { repository: 'other/repo' }, { code: 'RAW' }, { component: 'Secret' },
      { tool: 'https://example.org' }, { expected: 'log' }, { result: 'customer' }, { feedbackId: 'raw' }, { component: undefined }]) {
      expect(await send({ ...report(), ...unsafe })).toEqual({ status: 'invalid' })
    }
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('creates one issue per ID, even for identical reports, and rejects modified retries', async () => {
    fetchMock.mockImplementation(async () => Response.json({ number: fetchMock.mock.calls.length }, { status: 201 }))
    const data = report()
    expect(await send(data)).toEqual({ status: 'sent', issueNumber: 1 })
    expect(await send({ ...data, kind: 'suggestion' })).toEqual({ status: 'conflict' })
    expect(await send(data)).toEqual({ status: 'sent', issueNumber: 1 })
    expect(await send(report())).toEqual({ status: 'sent', issueNumber: 2 })
    expect(await send({ feedbackId: randomUUID(), kind: 'suggestion', tool: 'b24-ui-search-documentation', expected: 'batch_search', result: 'missing' })).toEqual({ status: 'sent', issueNumber: 3 })
    expect(fetchMock.mock.calls[2]![1]?.body).toContain('искать сразу по нескольким компонентам')
    expect(await send(report())).toEqual({ status: 'rate_limited' })
    expect(fetchMock).toHaveBeenCalledTimes(3)
    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe('https://api.github.com/repos/bx-shef/b24-ui/issues')
    expect(init).toMatchObject({ method: 'POST', redirect: 'error' })
    expect(init?.body).toContain('Button')
    for (const value of [data.feedbackId, 'private-test-value']) expect(init?.body).not.toContain(value)
  })

  it('reconciles a lost response across restarts, concurrent calls and closed issues', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'mcp-feedback-'))
    try {
      vi.stubEnv('FEEDBACK_DATABASE', join(dir, 'feedback.sqlite'))
      const data = report()
      fetchMock.mockRejectedValueOnce(new Error('secret')).mockResolvedValueOnce(Response.json([]))
      const attempts = await Promise.all([send(data), send(data)])
      expect(attempts).toEqual([{ status: 'unknown' }, { status: 'unknown' }])
      const { title, body } = JSON.parse(String(fetchMock.mock.calls[0]![1]!.body))
      vi.resetModules()
      fetchMock.mockResolvedValueOnce(Response.json([
        { title, body, user: { id: 2 }, number: 43 },
        { title: 'changed', body, user: { id: 1 }, number: 44 },
        { title, body, user: { id: 1 }, state: 'closed', number: 42 }
      ])).mockResolvedValueOnce(Response.json({ id: 1 }))
      expect(await send(data)).toEqual({ status: 'sent', issueNumber: 42 })
      vi.resetModules()
      expect(await send(data)).toEqual({ status: 'sent', issueNumber: 42 })
      expect(fetchMock.mock.calls[1]![0]).toContain('state=all')
      expect(fetchMock.mock.calls.filter(call => call[1]?.method === 'POST')).toHaveLength(1)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('persists the rolling daily cap across restarts', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'mcp-feedback-'))
    try {
      vi.stubEnv('FEEDBACK_DATABASE', join(dir, 'feedback.sqlite'))
      fetchMock.mockImplementation(async () => Response.json({ number: fetchMock.mock.calls.length }, { status: 201 }))
      for (let i = 0; i < 20; i++) {
        if (i % 8 === 0) vi.resetModules()
        expect(await send(report(), String(i))).toMatchObject({ status: 'sent' })
      }
      vi.resetModules()
      expect(await send(report())).toEqual({ status: 'rate_limited' })
      expect(fetchMock).toHaveBeenCalledTimes(20)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('allows retry only after an explicit refusal', async () => {
    const data = report()
    fetchMock.mockResolvedValueOnce(new Response('private', { status: 403 }))
    expect(await send(data)).toEqual({ status: 'rejected', http: 403 })
    fetchMock.mockResolvedValueOnce(Response.json({ number: 9 }, { status: 201 }))
    expect(await send(data)).toEqual({ status: 'sent', issueNumber: 9 })
  })
})
