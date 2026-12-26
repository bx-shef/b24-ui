import { refactor, refactorRequest } from './projectRefactor'
import { parse, babelParse } from 'vue/compiler-sfc'
import { type Batch, checkedSnapshot, possibleSecret, privateRequest } from './playBatch'
import { checkProject } from './playProject'
import { fileChanges, type Operation, planFiles, requireFree } from './projectOperations'

export class PartRenderError extends Error {}

type Task = Exclude<ReturnType<typeof refactorRequest>, false | undefined> | Operation | { kind: 'component', name: string, description: string }
export function projectTask(prompt: string): Task | false | undefined {
  const text = prompt.trim().replace(/^пожалуйста,?\s+/iu, '')
  const edit = refactorRequest(text)
  if (edit !== undefined) return edit
  if (!/^(?:создай|добавь|удали|переименуй)\s+(?:файл\s|(?:компонент\s+)?\S+\.(?:vue|ts)\b)/iu.test(text)) return
  const create = /^(?:создай|добавь)\s+(?:файл\s+|компонент\s+)?([a-z][\w-]{0,63}\.(?:vue|ts))(?:\s+и\s+подключи(?:\s+в\s+App\.vue)?)?(?:\s*[:—]\s*(\S.*))?$/iu.exec(text)
  if (create) {
    const name = create[1]!
    const description = create[2]
    if (!description) return /\sподключи/iu.test(text) ? false : { kind: 'create', name }
    if (!name.endsWith('.vue') || !description.trim() || /\.(?:ts|vue)\b/i.test(description) || privateRequest(description)) return false
    return { kind: 'component', name, description }
  }
  const remove = /^удали\s+(?:файл\s+)?([a-z][\w-]{0,63}\.(?:vue|ts))\.?$/iu.exec(text)
  if (remove) return { kind: 'remove', name: remove[1]! }
  const rename = /^переименуй\s+(?:файл\s+)?([a-z][\w-]{0,63}\.(?:vue|ts))\s+в\s+([a-z][\w-]{0,63}\.(?:vue|ts))\.?$/iu.exec(text)
  if (rename) return { kind: 'rename', name: rename[1]!, to: rename[2]! }
  return false
}

function connect(app: string, name: string, marker: string) {
  const { descriptor, errors } = parse(app)
  const { template, scriptSetup } = descriptor
  if (errors.length || !template || template.lang || template.src || descriptor.script || scriptSetup?.src) throw new Error('Нужен App.vue с обычным template и без классического script.')
  let n = 1
  while (app.includes('PlayAdded' + n) || app.includes('play-added' + n)) n++
  const alias = 'PlayAdded' + n
  const statement = '\nimport ' + alias + ' from \'./' + name + '\'\n'
  const mount = '\n  <div data-play-part="' + marker + '"><' + alias + ' /></div>\n'
  const insertions = [
    { at: template.loc.end.offset, text: mount },
    scriptSetup ? { at: scriptSetup.loc.start.offset, text: statement } : { at: 0, text: '<script setup>' + statement + '</script>\n' }
  ]
  for (const { at, text } of insertions.sort((a, b) => b.at - a.at)) app = app.slice(0, at) + text + app.slice(at)
  return app
}

export async function planTask(task: Task, files: Record<string, string>, signal: AbortSignal, current: () => boolean,
  verify: (batch: Batch) => Promise<void>, progress: (status: string) => void, afterRenderFailure = false): Promise<Batch> {
  const original = checkedSnapshot(files)
  function check() {
    signal.throwIfAborted()
    if (!current() || checkedSnapshot(files) !== original) throw new Error('Проект изменился. Ручные правки сохранены.')
  }
  check()
  if (task.kind !== 'component') {
    const batch = task.kind === 'block' || task.kind === 'data' ? refactor(files, task) : planFiles(files, task)
    await verify(batch)
    check()
    return batch
  }
  requireFree(files, task.name)
  const marker = crypto.randomUUID()
  const app = connect(files['App.vue']!, task.name, marker)
  const prompt = 'Собери самостоятельный компонент B24 UI без внешних зависимостей. ' + task.description
  if (possibleSecret(prompt) || prompt.length > 1800) throw new Error('Сократите описание и удалите возможные секреты. Запрос не отправлен.')
  let correction = afterRenderFailure ? '\nПосле сборки элемент не отобразился. Покажи содержимое сразу, без условий и скрытых элементов.' : ''
  for (let attempt = afterRenderFailure ? 1 : 0; attempt < 2; attempt++) {
    check()
    progress(attempt ? 'Исправляю компонент после проверки' : 'Создаю ' + task.name)
    const response = await fetch('../api/ai/play', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal,
      body: JSON.stringify({ prompt: prompt + correction, initial: true, code: '<template><div /></template>' })
    })
    if (!response.ok) throw new Error('Не удалось получить компонент. Проект не изменён.')
    const result = await response.json()
    check()
    progress('Проверяю компонент и сборку проекта')
    correction = '\nВерни полный Vue-компонент с видимым элементом B24 UI в template.'
    try {
      if (typeof result?.code !== 'string' || result.code.length > 20000 || !/<B24[A-Z]/.test(result.code)) continue
      correction = '\nОшибка сборки. Упрости шаблон, проверь синтаксис Vue и не используй внешние модули.'
      // The model may not introduce a link to any private sibling.
      checkProject({ parse, babelParse }, { 'App.vue': result.code }, false)
      const batch = fileChanges(files, { ...files, 'App.vue': app, [task.name]: result.code })
      await verify(batch)
      check()
      return { ...batch, marker, canRepair: attempt === 0 }
    } catch {
      check()
    }
  }
  throw new Error('Компонент не прошёл проверку за две попытки. Проект не изменён.')
}
