/**
 * Шаги цикла чата (bx-shef/b24-ui#116): на сложном вопросе модель тратила все шаги на инструменты
 * и отвечала фразой «Сейчас проверю…». Последний шаг — без инструментов и с указанием ответить сейчас.
 *
 * Шагов 8 (7 с инструментами + ответ): вопрос «таблица сделок через SDK + B24Table + иконка» уходит в 8 вызовов
 * (по три библиотеки), при 6 модель не успевала. Расход держит правило промпта «4–5 обращений к одной библиотеке»
 * и предел SDK (`SDK_MAX_CALLS`), а не только число шагов.
 */
export const CHAT_TOOL_STEPS = 7
export const CHAT_MAX_STEPS = CHAT_TOOL_STEPS + 1

export const FINAL_STEP_NOTE = 'Инструменты больше недоступны: ответь сейчас по найденному, коротко, с кодом и ссылками из результатов; не пиши вызовы инструментов.'

/** `prepareStep` агента: с шага `CHAT_TOOL_STEPS` (счёт с нуля) — ни инструментов, ни выбора инструмента, плюс указание ответить. */
export function createPrepareChatStep(instructions: string) {
  return ({ stepNumber }: { stepNumber: number }) => stepNumber >= CHAT_TOOL_STEPS
    ? { toolChoice: 'none' as const, activeTools: [] as never[], instructions: `${instructions}\n\n${FINAL_STEP_NOTE}` }
    : undefined
}

export const NO_ANSWER_TEXT = 'Не успел собрать ответ — уточните вопрос или разбейте на части.'

// DeepSeek иногда пишет вызов инструмента текстом: `<｜｜DSML｜｜ calls>`, `<｜tool▁calls▁begin｜>` (полноширинная «｜»).
const MARKERS = ['<｜', '</｜', '<|DSML', '</|DSML', '<|tool', '</|tool']
const FALLBACK_BELOW = 200

function heldTail(text: string) {
  let keep = 0
  for (const marker of MARKERS) {
    for (let n = Math.min(marker.length - 1, text.length); n > keep; n--) {
      if (marker.startsWith(text.slice(text.length - n))) {
        keep = n
        break
      }
    }
  }
  return keep
}

/**
 * Потоковый фильтр текста: с первой метки вызова и до конца этого текста всё отбрасывается (вызовы идут в хвосте),
 * хвост, который может оказаться началом метки (`<`, `</`), ждёт следующий кусок. Обычный `<` не трогается.
 * Если вызов вырезан и видимого текста мало — добавляется `NO_ANSWER_TEXT`.
 */
export function createDsmlFilter() {
  let held = ''
  let dropping = false
  let dropped = false
  let visible = 0

  return {
    push(chunk: string): string {
      if (dropping) return ''
      const text = held + chunk
      held = ''
      let cut = -1
      for (const marker of MARKERS) {
        const at = text.indexOf(marker)
        if (at !== -1 && (cut === -1 || at < cut)) cut = at
      }
      if (cut !== -1) {
        dropping = true
        dropped = true
        const out = text.slice(0, cut)
        visible += out.trim().length
        return out
      }
      const keep = heldTail(text)
      held = keep ? text.slice(text.length - keep) : ''
      const out = text.slice(0, text.length - keep)
      visible += out.trim().length
      return out
    },
    /** Конец текстового блока: отложенный хвост — обычный текст; если вырезали вызов — запасная фраза. */
    flush(): string {
      const rest = dropping ? '' : held
      held = ''
      visible += rest.trim().length
      const tail = dropped && visible < FALLBACK_BELOW ? `${visible ? '\n\n' : ''}${NO_ANSWER_TEXT}` : ''
      dropping = false
      dropped = false
      visible = 0
      return rest + tail
    }
  }
}

/** `experimental_transform` для `streamText`/агента: фильтр на каждый текстовый блок (по `id`). */
export function dsmlStripTransform() {
  return () => {
    const filters = new Map<string, ReturnType<typeof createDsmlFilter>>()
    const of = (id: string) => {
      let filter = filters.get(id)
      if (!filter) filters.set(id, filter = createDsmlFilter())
      return filter
    }
    return new TransformStream<any, any>({
      transform(part, controller) {
        if (part?.type === 'text-delta') {
          const text = of(part.id).push(part.text)
          if (text) controller.enqueue({ ...part, text })
        } else if (part?.type === 'text-end') {
          const text = of(part.id).flush()
          filters.delete(part.id)
          if (text) controller.enqueue({ type: 'text-delta', id: part.id, text })
          controller.enqueue(part)
        } else {
          controller.enqueue(part)
        }
      }
    })
  }
}

/**
 * Иногда перед поиском DeepSeek выдаёт отдельную английскую реплику.
 * Пропускаем её только перед реальным вызовом. Обычный ответ идёт сразу,
 * даже если он начинается с имени компонента или с фрагмента кода.
 */
export function toolIntroTransform() {
  return () => {
    let pending: any[] = []
    let text = ''
    const send = (controller: TransformStreamDefaultController) => {
      for (const part of pending) controller.enqueue(part)
      pending = []
      text = ''
    }
    return new TransformStream<any, any>({
      transform(part, controller) {
        if (part.type === 'text-start') {
          send(controller)
          pending.push(part)
          return
        }
        if (pending.length && part.id === pending[0].id) {
          if (part.type === 'text-delta') {
            pending.push(part)
            text += part.text
            if (text.length > 240 || pending.length > 256 || !/^\s*(?:[IL]|$)/.test(text) || /[\p{Script=Cyrillic}`]/u.test(text)) send(controller)
            return
          }
          if (part.type === 'text-end') {
            pending.push(part)
            return
          }
        }
        if ((part.type === 'tool-input-start' || part.type === 'tool-call')
          && /^(?:I['’]ll|I will|I need to|Let me) (?:look|check|search|fetch|find|read|get|review|inspect|verify)\b[^.!?\r\n]*[.!]?$/.test(text.trim())) {
          // DeepSeek может завершить блок текста после tool-input-start. Сохраняем парные границы.
          pending = pending.filter(chunk => chunk.type !== 'text-delta')
        }
        send(controller)
        controller.enqueue(part)
      },
      flush: send
    })
  }
}
