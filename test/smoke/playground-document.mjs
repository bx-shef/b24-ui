import { createServer } from 'node:http'
import { once } from 'node:events'

// A Playwright-fulfilled document has no loopback peer. Chromium can then
// deny its opaque iframe access to the local Air stylesheet. Serve only
// the reviewed HTML over a real loopback socket. Never forward requests.
export async function servePlayDocument() {
  const response = await fetch('http://127.0.0.1:3000/play/', { redirect: 'error', signal: AbortSignal.timeout(15000) })
  if (response.status !== 200 || !/^text\/html(?:;|$)/i.test(response.headers.get('content-type') || '')) {
    throw new Error('Expected local Play HTML')
  }
  const html = Buffer.from(await response.arrayBuffer())
  const headers = { 'content-type': response.headers.get('content-type'), 'cache-control': 'no-store' }
  for (const name of ['content-security-policy', 'permissions-policy', 'referrer-policy', 'x-content-type-options', 'cross-origin-opener-policy', 'cross-origin-embedder-policy']) {
    if (response.headers.has(name)) headers[name] = response.headers.get(name)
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
