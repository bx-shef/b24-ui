import { afterEach, expect, it, vi } from 'vitest'
import { readTemplateAiStatus } from '../../docs/server/utils/templateAiStatus'

afterEach(() => {
  vi.unstubAllGlobals()
})

const urls = {
  'chat': 'https://chat.templates.bx-shef.by/api/model',
  'chat-vue': 'https://chat-vue.templates.bx-shef.by/api/provider',
  'editor': 'https://editor.templates.bx-shef.by/api/provider'
}

it('returns only the connection flags of the three demos', async () => {
  const replies = new Map([
    [urls.chat, Response.json({ configured: true, model: 'example' })],
    [urls['chat-vue'], Response.json({ configured: false })],
    [urls.editor, Response.json({ enabled: true, extraField: 'ignored' })]
  ])
  const fetchDemo = vi.fn(async (url: string) => replies.get(url))
  vi.stubGlobal('fetch', fetchDemo)

  expect(await readTemplateAiStatus()).toEqual({ 'chat': true, 'chat-vue': false, 'editor': true })
  expect(fetchDemo).toHaveBeenCalledTimes(3)
  for (const url of Object.values(urls)) {
    expect(fetchDemo).toHaveBeenCalledWith(url, expect.objectContaining({
      redirect: 'error',
      signal: expect.any(AbortSignal)
    }))
  }
})

it('keeps an unavailable demo distinct from a disconnected provider', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url === urls.chat) return Response.json({ configured: false })
    if (url === urls['chat-vue']) return Response.json({ configured: 'true' })
    throw new Error('timeout')
  }))

  expect(await readTemplateAiStatus()).toEqual({ 'chat': false, 'chat-vue': null, 'editor': null })
})

it('ignores positive flags in HTTP errors and malformed responses', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url === urls.chat) return Response.json({ configured: true }, { status: 503 })
    if (url === urls.editor) return Response.json({ enabled: true }, { status: 502 })
    return new Response('<html>Unavailable</html>')
  }))

  expect(await readTemplateAiStatus()).toEqual({ 'chat': null, 'chat-vue': null, 'editor': null })
})
