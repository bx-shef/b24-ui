import type { Suggestion } from './playEditor'

// Inspect the compiled draft, never the live editor or the untrusted iframe.
// One corrective patch and a final inspection. A failed patch cannot replace
// the last compilable draft, and no intermediate revision enters undo history.
export async function reviewDraft(initial: string, task: string, signal: AbortSignal, current: () => boolean, prepare: (code: string, change: Suggestion) => Promise<string>, draftTags?: (code: string) => string[]) {
  let code = initial
  let completed = false
  const notes: string[] = []
  const targets: string[] = []
  for (let step = 0; step < 2; step++) {
    if (signal.aborted || !current()) break
    try {
      const tags = draftTags?.(code) ?? []
      const response = await fetch('../api/ai/play', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: task, code, tags, verify: true }),
        signal: AbortSignal.any([signal, AbortSignal.timeout(45000)])
      })
      if (!response.ok) throw new Error('Review unavailable')
      const result = await response.json()
      if (signal.aborted || !current()) break
      if (typeof result.message !== 'string') throw new Error('Invalid review')
      notes.push(result.message)
      if (result.ops === undefined || (Array.isArray(result.ops) && !result.ops.length)) {
        completed = true
        break
      }
      if (step) {
        notes.push('Остались замечания. Лимит автоматических исправлений исчерпан.')
        break
      }
      const ops: NonNullable<Suggestion['ops']> = result.ops
      if (!Array.isArray(ops) || ops.some(op => op.op !== 'set')) throw new Error('Invalid operation')
      code = await prepare(code, { ops })
      targets.push(...ops.map(op => op.component))
    } catch {
      notes.push('Проверку UX не удалось завершить. Сохранён последний скомпилированный вариант.')
      break
    }
  }
  return { code, targets, notes, completed }
}
