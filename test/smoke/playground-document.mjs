import { createServer, get } from 'node:http'
import { once } from 'node:events'

// A Playwright-fulfilled document has no loopback peer. Chromium can then
// deny its opaque iframe access to the local Air stylesheet. Serve only
// the reviewed HTML over a real loopback socket. Never forward requests.
export async function servePlayDocument(port = 3000) {
  const request = get({
    hostname: '127.0.0.1', port, path: '/play/', agent: false, signal: AbortSignal.timeout(15000)
  })
  const [response] = await once(request, 'response')
  const type = response.headers['content-type']
  if (response.statusCode !== 200 || !/^text\/html(?:;|$)/i.test(type || '') || response.headers['content-encoding']) {
    response.destroy()
    throw new Error('Expected local Play HTML')
  }
  const chunks = []
  let length = 0
  for await (const chunk of response) {
    length += chunk.length
    if (length > 1024 * 1024) throw new Error('Oversized Play HTML')
    chunks.push(chunk)
  }
  const html = Buffer.concat(chunks)
  const headers = { 'content-type': type, 'cache-control': 'no-store' }
  for (const name of ['content-security-policy', 'permissions-policy', 'referrer-policy', 'x-content-type-options', 'cross-origin-opener-policy', 'cross-origin-embedder-policy']) {
    if (response.headersDistinct[name]) headers[name] = response.headersDistinct[name]
  }
  const server = createServer((req, res) => {
    if (req.method !== 'GET' || req.url !== '/play/') return res.writeHead(404).end()
    res.writeHead(200, headers).end(html)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  server.unref()
  return {
    url: `http://127.0.0.1:${server.address().port}/play/`,
    close: () => server.close()
  }
}
