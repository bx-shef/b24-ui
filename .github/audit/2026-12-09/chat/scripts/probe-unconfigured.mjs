// Что отвечает сервер без кода оператора. Создаёт один анонимный диалог, запрашивает ответ модели, удаляет диалог.
// Запуск: node scripts/probe-unconfigured.mjs <origin> <chat|chat-vue> ; код оператора не передаётся.
import { randomUUID } from 'node:crypto'
const [origin, kind] = process.argv.slice(2)
const cookies = new Map()
let csrf
const out = []
async function request(path, method = 'GET', body) {
  const headers = { cookie: [...cookies].map(p => p.join('=')).join('; ') }
  if (csrf) { headers['csrf-token'] = csrf; headers['x-csrf-token'] = csrf }
  if (body) headers['content-type'] = 'application/json'
  const r = await fetch(origin + path, { method, headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(30000) })
  for (const item of r.headers.getSetCookie()) { const pair = item.split(';', 1)[0]; const i = pair.indexOf('='); cookies.set(pair.slice(0, i), pair.slice(i + 1)) }
  const text = await r.text()
  const keep = ['content-type', 'cache-control', 'www-authenticate', 'retry-after', 'x-robots-tag']
  const record = { request: method + ' ' + path, status: r.status, statusText: r.statusText, headers: Object.fromEntries(keep.filter(k => r.headers.get(k)).map(k => [k, r.headers.get(k)])), body: text.startsWith('<!') ? '<html…>' : text.slice(0, 700) }
  out.push(record)
  return { r, text }
}
const settingsPath = kind === 'chat' ? '/api/model' : '/api/provider'
await request(settingsPath)
if (kind === 'chat-vue') await request('/api/session')
const page = await request('/')
csrf = kind === 'chat' ? page.text.match(/name="csrf-token" content="([^"]+)"/)?.[1] : cookies.get('csrf-token')
const id = randomUUID()
const message = { id: randomUUID(), role: 'user', parts: [{ type: 'text', text: 'Проверка приёмки: ответ не ожидается' }] }
const created = await request('/api/chats', 'POST', kind === 'chat' ? { id, message } : { input: message.parts[0].text })
if (created.r.ok) {
  const base = '/api/chats/' + (kind === 'chat' ? id : JSON.parse(created.text).id)
  await request(base, 'POST', { model: undefined, trigger: 'regenerate-message', webSearch: false, reasoning: false })
  await request(base, 'DELETE')
}
await request('/api/chats/' + randomUUID(), 'POST', { trigger: 'regenerate-message' })
if (kind === 'chat') await request('/api/transcription/token', 'POST', {})
console.log(JSON.stringify({ origin, checkedAt: new Date().toISOString(), csrfFound: Boolean(csrf), exchanges: out }, null, 2))
