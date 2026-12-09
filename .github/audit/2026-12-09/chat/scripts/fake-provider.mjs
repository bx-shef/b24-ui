// ЗАГЛУШКА провайдера (OpenAI Chat Completions). Не модель: ответы детерминированы, служит только для
// проверки серверного контура шаблонов. Запуск: node scripts/fake-provider.mjs  (порт 4659, loopback)
// Адреса: http://127.0.0.1:4659/<app>/v1/chat/completions, тела запросов пишутся в data/provider-requests-<app>.jsonl
import { createServer } from 'node:http'
import { appendFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const data = join(dirname(fileURLToPath(import.meta.url)), '..', 'data')
mkdirSync(data, { recursive: true })
const once = new Set()
let seq = 0

const MARKDOWN = `**Разметка из заглушки**

Список:
- первый пункт с \`inline-кодом\`
- второй пункт со [ссылкой](https://example.com)

1. шаг один
2. шаг два

\`\`\`ts
export function useCounter(start = 0) {
  const count = ref(start)
  const inc = () => count.value++
  return { count, inc }
}
\`\`\`

| Модель | Запросов | Статус |
| --- | ---: | --- |
| stub-model-a | 12 | готово |
| stub-model-b | 7 | в работе |

> Цитата: это ответ заглушки, а не языковой модели.
`

function textOf(content) {
  if (typeof content === 'string') return content
  if (Array.isArray(content)) return content.map(part => part.text || '[' + part.type + ']').join(' ')
  return ''
}

function sse(res, model, delta, finish = null) {
  res.write('data: ' + JSON.stringify({
    id: 'stub', object: 'chat.completion.chunk', created: 1, model,
    choices: [{ index: 0, delta, finish_reason: finish }]
  }) + '\n\n')
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

createServer(async (req, res) => {
  const app = req.url.split('/')[1]
  let raw = ''
  for await (const chunk of req) raw += chunk
  let body = {}
  try { body = JSON.parse(raw) } catch { /* not json */ }
  const messages = body.messages || []
  const last = messages.at(-1) || {}
  const lastUser = [...messages].reverse().find(m => m.role === 'user')
  const prompt = textOf(lastUser?.content)
  const n = ++seq
  appendFileSync(join(data, 'provider-requests-' + app + '.jsonl'), JSON.stringify({
    n, time: new Date().toISOString(), method: req.method, path: req.url,
    authorization: req.headers.authorization ? 'Bearer <передан>' : '<нет>',
    body
  }) + '\n')
  const fail = (status, type, message) => {
    res.writeHead(status, { 'content-type': 'application/json', ...(status === 429 && { 'retry-after': '1' }) })
    res.end(JSON.stringify({ error: { message, type, code: type } }))
  }
  if (!req.url.endsWith('/chat/completions')) return fail(404, 'not_found', 'stub: unknown path')

  // Заголовок беседы (не поток)
  if (!body.stream) {
    return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({
      id: 'title', object: 'chat.completion', created: 1, model: body.model,
      choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: 'Заглушка: ' + prompt.slice(0, 18) } }],
      usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 }
    }))
  }

  const onceKey = tag => {
    const key = app + tag + prompt
    if (once.has(key)) return false
    once.add(key)
    return true
  }
  if (prompt.includes('#401')) return fail(401, 'invalid_api_key', 'Incorrect API key provided: sk-stub-SECRET-LEAK-PROBE')
  if (prompt.includes('#429')) return fail(429, 'rate_limit_exceeded', 'Rate limit reached for stub-model')
  if (prompt.includes('#500once') ? onceKey('500') : prompt.includes('#500')) return fail(500, 'server_error', 'The server had an error')
  if (prompt.includes('#hang')) return // соединение остаётся открытым без ответа

  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' })
  const model = body.model
  sse(res, model, { role: 'assistant', content: '' })

  if (last.role !== 'tool' && /#weather|погода/i.test(prompt)) {
    sse(res, model, { tool_calls: [{ index: 0, id: 'call_weather_' + n, type: 'function', function: { name: 'weather', arguments: JSON.stringify({ location: 'Бордо' }) } }] })
    sse(res, model, {}, 'tool_calls')
    return res.end('data: [DONE]\n\n')
  }
  if (last.role !== 'tool' && /#chart|диаграмм/i.test(prompt)) {
    const args = {
      title: 'Продажи по месяцам', type: 'bar', xKey: 'month', yLabel: 'тыс. руб.',
      data: [{ month: 'Янв', sales: 120, plan: 100 }, { month: 'Фев', sales: 90, plan: 110 }, { month: 'Мар', sales: 150, plan: 120 }, { month: 'Апр', sales: 170, plan: 130 }],
      series: [{ key: 'sales', name: 'Факт', color: '#3b82f6' }, { key: 'plan', name: 'План', color: '#10b981' }]
    }
    sse(res, model, { tool_calls: [{ index: 0, id: 'call_chart_' + n, type: 'function', function: { name: 'chart', arguments: JSON.stringify(args) } }] })
    sse(res, model, {}, 'tool_calls')
    return res.end('data: [DONE]\n\n')
  }

  let text
  if (last.role === 'tool') text = 'Карточка инструмента построена (заглушка). Сообщений в запросе: ' + messages.length + '.'
  else if (prompt.includes('#markdown')) text = MARKDOWN
  else if (prompt.includes('#long')) text = Array.from({ length: 120 }, (_, i) => 'Слово' + (i + 1)).join(' ') + ' КОНЕЦ-ДЛИННОГО-ОТВЕТА'
  else {
    const users = messages.filter(m => m.role === 'user').map(m => textOf(m.content).slice(0, 40))
    text = 'Ответ заглушки. Модель: ' + model + '. Сообщений в запросе: ' + messages.length
      + '. Реплики пользователя: ' + users.join(' | ') + '.'
  }
  const chunks = text.match(/[\s\S]{1,12}/g) || []
  const delay = prompt.includes('#long') ? 120 : 40
  let closed = false
  res.on('close', () => { closed = true })
  for (let i = 0; i < chunks.length; i++) {
    if (closed) {
      appendFileSync(join(data, 'provider-requests-' + app + '.jsonl'), JSON.stringify({ n, event: 'client-aborted', sentChunks: i, totalChunks: chunks.length }) + '\n')
      return
    }
    if (prompt.includes('#cut') && i === 3) return res.destroy() // обрыв потока
    sse(res, model, { content: chunks[i] })
    await sleep(delay)
  }
  sse(res, model, {}, 'stop')
  res.write('data: ' + JSON.stringify({ id: 'stub', object: 'chat.completion.chunk', created: 1, model, choices: [], usage: { prompt_tokens: 10, completion_tokens: chunks.length, total_tokens: 10 + chunks.length } }) + '\n\n')
  res.end('data: [DONE]\n\n')
}).listen(4659, '127.0.0.1', () => console.log('fake provider on 127.0.0.1:4659'))
