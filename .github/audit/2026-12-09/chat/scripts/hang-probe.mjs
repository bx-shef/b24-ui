// Провайдер-заглушка не отвечает (#hang): сколько сервер шаблона держит поток и чем заканчивает. node scripts/hang-probe.mjs <chat|chat-vue> <сек>
import { randomUUID } from 'node:crypto'
const [kind, limit = '135'] = process.argv.slice(2)
const origin = kind === 'chat' ? 'http://127.0.0.1:4651' : 'http://127.0.0.1:4652'
const cookies = new Map(); let csrf
async function request(path, method = 'GET', body, extra = {}) {
  const headers = { cookie: [...cookies].map(p => p.join('=')).join('; '), ...extra }
  if (csrf) { headers['csrf-token'] = csrf; headers['x-csrf-token'] = csrf }
  if (body) headers['content-type'] = 'application/json'
  const r = await fetch(origin + path, { method, headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(Number(limit) * 1000) })
  for (const item of r.headers.getSetCookie()) { const pair = item.split(';', 1)[0]; const i = pair.indexOf('='); cookies.set(pair.slice(0, i), pair.slice(i + 1)) }
  return r
}
const html = await (await request('/')).text()
csrf = kind === 'chat' ? html.match(/name="csrf-token" content="([^"]+)"/)?.[1] : cookies.get('csrf-token')
const auth = kind === 'chat' ? { authorization: 'Bearer local-operator' } : {}
if (kind === 'chat-vue') await request('/api/operator', 'POST', { token: 'local-operator' })
const id = randomUUID()
const text = 'Проверка таймаута #hang'
const created = await (await request('/api/chats', 'POST', kind === 'chat' ? { id, message: { id: randomUUID(), role: 'user', parts: [{ type: 'text', text }] } } : { input: text })).json()
const t0 = Date.now(); let result
try {
  const r = await request('/api/chats/' + created.id, 'POST', { model: 'stub-model-a', trigger: 'regenerate-message', webSearch: false, reasoning: false }, auth)
  const body = await r.text()
  result = { status: r.status, seconds: Math.round((Date.now() - t0) / 1000), events: body.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(0, 200)) }
} catch (e) { result = { clientGaveUpAfterSeconds: Math.round((Date.now() - t0) / 1000), error: e.name } }
await request('/api/chats/' + created.id, 'DELETE').catch(() => {})
console.log(JSON.stringify({ kind, ...result }, null, 2))
