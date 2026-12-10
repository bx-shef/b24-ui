// Подставной OpenAI-совместимый провайдер для локальной сборки chat-vue (порт 4642). Только для снимков.
import { createServer } from 'node:http'
const MD = `Bitrix24 UI — библиотека компонентов для Vue и Nuxt. Ниже короткий обзор.

**Что входит:**
- более 100 компонентов: формы, навигация, оверлеи;
- светлая и тёмная темы на общих токенах;
- типизация свойств и событий.

1. Установите пакет.
2. Подключите стили.
3. Используйте компоненты.

\`\`\`ts
import b24ui from '@bxshefby/b24ui-nuxt/vue-plugin'
createApp(App).use(b24ui).mount('#app')
\`\`\`

| Компонент | Назначение | Размеры |
| --- | --- | --- |
| Button | Действие | xs–xl |
| Input | Ввод строки | xs–xl |
| Modal | Диалог | — |

> Совет: начните с \`B24App\` — он подключает локаль и оверлеи.

Подробности — в [документации](https://b24-ui.bx-shef.by/). Встроенный код: \`npm run dev\`.`
const sse = (res, chunks, delay = 15) => { res.writeHead(200, { 'Content-Type': 'text/event-stream' }); let i = 0; const t = setInterval(() => { if (i >= chunks.length) { res.write('data: [DONE]\n\n'); res.end(); clearInterval(t); return } res.write('data: ' + JSON.stringify(chunks[i++]) + '\n\n') }, delay) }
const ch = (delta, finish = null) => ({ id: 'c', object: 'chat.completion.chunk', created: 1, model: 'first-model', choices: [{ index: 0, delta, finish_reason: finish }] })
createServer(async (req, res) => {
  let raw = ''; for await (const c of req) raw += c
  const body = raw ? JSON.parse(raw) : {}
  if (!body.stream) return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ id: 't', created: 1, model: body.model, choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: 'Обзор Bitrix24 UI' } }] }))
  const msgs = body.messages
  const lastUser = [...msgs].reverse().find(m => m.role === 'user')
  const text = typeof lastUser.content === 'string' ? lastUser.content : lastUser.content.map(p => p.text || '').join(' ')
  const afterTool = msgs.at(-1).role === 'tool'
  if (/ошибк/i.test(text)) return res.writeHead(500, { 'Content-Type': 'application/json' }).end(JSON.stringify({ error: { message: 'upstream failure' } }))
  if (/медленно/i.test(text)) { res.writeHead(200, { 'Content-Type': 'text/event-stream' }); setTimeout(() => sse2(), 600000); function sse2() { res.end() } return }
  if (afterTool) return sse(res, [ch({ role: 'assistant', content: 'Готово. Это демонстрационные данные, ' }), ch({ content: 'а не настоящий прогноз или отчёт.' }), ch({}, 'stop')])
  if (/погод/i.test(text)) return sse(res, [ch({ role: 'assistant', tool_calls: [{ index: 0, id: 'call_w', type: 'function', function: { name: 'weather', arguments: JSON.stringify({ location: 'Бордо' }) } }] }), ch({}, 'tool_calls')])
  if (/диаграмм|график/i.test(text)) return sse(res, [ch({ role: 'assistant', tool_calls: [{ index: 0, id: 'call_c', type: 'function', function: { name: 'chart', arguments: JSON.stringify({ title: 'Продажи по месяцам', type: 'bar', xKey: 'month', data: [{ month: 'Янв', a: 120, b: 80 }, { month: 'Фев', a: 150, b: 95 }, { month: 'Мар', a: 170, b: 110 }, { month: 'Апр', a: 140, b: 130 }, { month: 'Май', a: 210, b: 150 }], series: [{ key: 'a', name: 'Онлайн', color: '#3b82f6' }, { key: 'b', name: 'Розница', color: '#10b981' }], yLabel: 'тыс. ₽' }) } }] }), ch({}, 'tool_calls')])
  const words = MD.split(/(?<=\s)/)
  sse(res, [ch({ role: 'assistant', content: '' }), ...words.map(w => ch({ content: w })), ch({}, 'stop')], /поток/i.test(text) ? 120 : 8)
}).listen(4642, '127.0.0.1', () => console.log('fake provider 4642'))
