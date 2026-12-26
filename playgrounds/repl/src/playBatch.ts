import { type Suggestion, UnchangedEdit } from './playEditor'
import { readDocument } from './projectDocument'
import { companionRequest, projectSnapshot } from './playProject'

type Files = Record<string, string>
type Step = { name: string, query: string }
export type Batch = { marker?: string, canRepair?: boolean, edits: (Step & { before: string, after: string, create?: boolean, remove?: boolean })[], original: string, updated: string }

export function privateRequest(text: string) {
  return /локально|не\s+(?:отправ|переда|показыва|посыла|высыла|рассыл|загружа)|без\s+(?:отправ|передач|модел|ai|ии)|offline|do not send/iu.test(text)
}

export function batchRequest(text: string) {
  const lines = text.trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  if (lines.length < 2 || !lines.some(line => /^в\s+\S+\.(?:vue|ts)/i.test(line))) return
  if (lines.length > 3 || privateRequest(text)) return []
  const plan: Step[] = []
  for (const line of lines) {
    const name = companionRequest(line)
    const query = line.replace(/^в \S+\s+/iu, '')
    if (!name || plan.some(step => step.name === name) || !/^(?:измени|замени|переименуй|задай|установи|исправь)\s/i.test(query)
      || /\?|\.(?:vue|ts)\b/i.test(query)) return []
    plan.push({ name, query })
  }
  return plan
}

export function checkedSnapshot(files: Files) {
  const snapshot = projectSnapshot(files)
  readDocument(new TextEncoder().encode('["b24-play/1",' + snapshot + ']'))
  return snapshot
}

export function batchFiles(files: Files, batch: Batch, undo: boolean) {
  if (checkedSnapshot(files) !== (undo ? batch.updated : batch.original)) throw new Error('Проект изменился. Ручные правки сохранены.')
  const next = { ...files }
  for (const edit of batch.edits) {
    if (undo ? edit.create : edit.remove) Reflect.deleteProperty(next, edit.name)
    else next[edit.name] = undo ? edit.before : edit.after
  }
  if (checkedSnapshot(next) !== (undo ? batch.original : batch.updated)) throw new Error('Проверьте состав проекта.')
  return next
}

export function possibleSecret(text: string) {
  return /-----BEGIN [\w ]*PRIVATE KEY-----|\bBearer\s+[\w.-]+|(?:api[_-]?key|password|secret|token)['"]?\s*[:=]\s*['"]?[^\s'"]+|\b(?:sk-|ghp_|github_pat_|glpat-)[\w-]{12,}/i.test(text)
}

export async function prepareBatch(plan: Step[], files: Files, signal: AbortSignal, current: () => boolean,
  prepare: (code: string, patch: Suggestion, step: Step) => Promise<string>, progress: (message: string) => void, tags?: (source: string) => string[]) {
  const original = checkedSnapshot(files)
  const next = { ...files }
  const edits: Batch['edits'] = []
  const check = () => {
    signal.throwIfAborted()
    if (!current()) throw new Error('Проект изменился. Ручные правки сохранены.')
  }
  // Preflight every target before sending even the first one.
  for (const { name, query } of plan) {
    if (!Object.hasOwn(files, name) || !files[name] || files[name]!.length > 20000) throw new Error('Проверьте наличие и размер файла ' + name)
    if (possibleSecret(query + '\n' + files[name])) {
      throw new Error('Возможный секрет в запросе или ' + name + '. Запросы не отправлены.')
    }
  }
  let retry = true
  for (const step of plan) {
    const before = next[step.name]!
    let correction = ''
    for (;;) {
      check()
      progress('Шаг ' + (edits.length + 1) + ' из ' + plan.length + ' · ' + step.name + (correction ? ' · повтор' : ''))
      const response = await fetch('../api/ai/play', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: step.query + correction, code: before, tags: tags?.(before), initial: false, explain: false }),
        signal
      })
      if (!response.ok) throw new Error('Ответ недоступен для ' + step.name + '. Проект не изменён.')
      const result = await response.json()
      check()
      if (result?.confirm) throw new Error('Нужна отдельная проверка ' + step.name + '. Проект не изменён.')
      let after: string
      try {
        if (!result || result.code || result.append || result.declarations
          || (!result.ops && !result.changes) || (result.ops && (!Array.isArray(result.ops) || result.ops.some((op: { op: string }) => op.op !== 'set')))) {
          throw new Error('Нужна точечная правка.')
        }
        after = await prepare(before, { ops: result.ops, changes: result.changes }, step)
      } catch (cause) {
        if (cause instanceof UnchangedEdit) throw new Error('В ' + step.name + ' уже есть эта правка. Проект не изменён.', { cause })
        correction = '\nОшибка проверки. Верни точечную правку через ops.set или changes. Проверь индекс и имя свойства.'
        if (!retry || step.query.length + correction.length > 2000) throw new Error('Не прошла проверка ' + step.name + '. Проект не изменён.', { cause })
        retry = false
        continue
      }
      check()
      if (before === after) throw new Error('Правка не меняет ' + step.name + '. Проект не изменён.')
      edits.push({ ...step, before, after })
      next[step.name] = after
      break
    }
  }
  return { edits, original, updated: checkedSnapshot(next) }
}
