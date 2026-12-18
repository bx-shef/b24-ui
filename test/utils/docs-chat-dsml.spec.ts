import { describe, it, expect } from 'vitest'
import { NO_ANSWER_TEXT, createDsmlFilter, dsmlStripTransform, toolIntroTransform } from '../../docs/server/utils/chatSteps'

/** Вызов инструмента, записанный текстом (DeepSeek DSML, bx-shef/b24-ui#116): в ответ пользователю не попадает. */

const CALL = '<｜｜DSML｜｜ calls>\n<｜｜DSML｜｜ invoke name="b24-ui-get-example">\n<｜｜DSML｜｜ parameter name="exampleName" string="true">TableFetchExample</｜｜DSML｜｜ parameter>\n</｜｜DSML｜｜ invoke>\n</｜｜DSML｜｜ calls>'

function run(chunks: string[]) {
  const filter = createDsmlFilter()
  return chunks.map(chunk => filter.push(chunk)).join('') + filter.flush()
}

function chunked(text: string, size: number) {
  return Array.from({ length: Math.ceil(text.length / size) }, (_, i) => text.slice(i * size, (i + 1) * size))
}

describe('фильтр вызовов DSML', () => {
  const answer = 'Сначала уточню API по всем трём частям. '.repeat(8)

  it('вырезает целый блок вызова после длинного текста', () => {
    expect(run([`${answer}\n\n${CALL}`])).toBe(`${answer}\n\n`)
  })

  it('режет при любой разбивке на чанки, включая метку пополам', () => {
    for (const size of [1, 2, 3, 5, 7, 40]) {
      expect(run(chunked(`${answer}${CALL}`, size)), `size ${size}`).toBe(answer)
    }
  })

  it('короткий текст с вызовом и вызов без текста — запасная фраза', () => {
    expect(run([`Сначала уточню API…\n\n${CALL}`])).toBe(`Сначала уточню API…\n\n\n\n${NO_ANSWER_TEXT}`)
    expect(run(chunked(CALL, 3))).toBe(NO_ANSWER_TEXT)
  })

  it('другие формы меток', () => {
    expect(run([`${answer}<｜tool▁calls▁begin｜><｜tool▁call▁begin｜>f<｜tool▁calls▁end｜>`])).toBe(answer)
    expect(run([`${answer}<|DSML|calls>x</|DSML|calls>`])).toBe(answer)
  })

  it('обычный текст с «<» не трогается', () => {
    const text = 'Если a < b, то `<B24Button label="ok" />` и <div> и a <- b; 2 </ 3; |x|, ｜ и <'
    expect(run([text])).toBe(text)
    expect(run(chunked(text, 1))).toBe(text)
    expect(run(['цикл: i <', ' n'])).toBe('цикл: i < n')
  })
})

describe('поток: фильтр на text-delta по блокам', () => {
  async function pipe(parts: any[]) {
    const out: any[] = []
    const stream = new ReadableStream({ start(c) {
      parts.forEach(p => c.enqueue(p))
      c.close()
    } }).pipeThrough(dsmlStripTransform()()).pipeThrough(toolIntroTransform()())
    const reader = stream.getReader()
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      out.push(value)
    }
    return out
  }

  const block = (text: string) => [
    { type: 'text-start', id: 'a' },
    ...chunked(text, 2).map(delta => ({ type: 'text-delta', id: 'a', text: delta })),
    { type: 'text-end', id: 'a' }
  ]

  it.each(['tool-call', 'tool-input-start'])('скрывает вводную только перед %s', async (type) => {
    const intro = block('I\'ll look at the PromoModal documentation and its examples.')
    const rest = [{ type, id: 'call' }, { type: 'finish-step' }, ...block('Пример для Vue')]
    const start = intro[0]
    const end = intro.at(-1)
    expect(await pipe([...intro, ...rest])).toEqual([start, end, ...rest])
    expect(await pipe([...intro.slice(0, -1), rest[0], end])).toEqual([start, rest[0], end])
    const newline = { type: 'text-delta', id: 'a', text: '\n' }
    expect(await pipe([...intro.slice(0, -1), newline, end, ...rest])).toEqual([start, end, ...rest])
    expect(await pipe(intro)).toEqual(intro)
    expect(await pipe([...intro, { type: 'finish-step' }])).toEqual([...intro, { type: 'finish-step' }])
  })

  it.each(['Итоги поиска', 'Let me check. Here is the answer.', 'I will check `foo`', 'I will find ' + 'a'.repeat(250)])('сохраняет содержательный ответ %s', async (text) => {
    const parts = [...block(text), { type: 'tool-call' }]
    expect(await pipe(parts)).toEqual(parts)
  })

  it('чужие части идут как есть, текст чистится, запасная фраза — перед text-end', async () => {
    const out = await pipe([
      { type: 'text-start', id: 't1' },
      { type: 'text-delta', id: 't1', text: 'Сейчас проверю.\n' },
      { type: 'text-delta', id: 't1', text: CALL },
      { type: 'text-end', id: 't1' },
      { type: 'tool-call', toolName: 'x' },
      { type: 'text-start', id: 't2' },
      { type: 'text-delta', id: 't2', text: 'Готово: a < b' },
      { type: 'text-end', id: 't2' }
    ])
    expect(out.map(p => p.type)).toEqual(['text-start', 'text-delta', 'text-delta', 'text-end', 'tool-call', 'text-start', 'text-delta', 'text-end'])
    expect(out[1].text).toBe('Сейчас проверю.\n')
    expect(out[2].text).toBe(`\n\n${NO_ANSWER_TEXT}`)
    expect(out[6].text).toBe('Готово: a < b')
    expect(JSON.stringify(out)).not.toContain('DSML')
  })
})
