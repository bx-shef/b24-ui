import { parse } from 'vue/compiler-sfc'

import { checkedSnapshot, batchFiles, type Batch } from './playBatch'

type Files = Record<string, string>
export function scriptsForCheck(files: Files) {
  checkedSnapshot(files)
  const scripts: Files = {}
  for (const [name, code] of Object.entries(files)) {
    if (name.endsWith('.ts')) {
      scripts[name] = code
      continue
    }
    const { descriptor: d, errors } = parse(code)
    if (errors.length || d.script || d.scriptSetup?.src || (d.scriptSetup?.lang && !['ts', 'js'].includes(d.scriptSetup.lang))) {
      throw new Error('Для проверки нужен обычный script setup или script setup lang="ts" в ' + name)
    }
    const setup = d.scriptSetup
    // Separate module scopes. Preserve original line and column numbers.
    const prefix = setup ? code.slice(0, setup.loc.start.offset).replace(/[^\r\n]/g, ' ') : ''
    scripts[name] = prefix + (setup?.content ?? '') + '\nexport default {}'
  }
  return scripts
}

export async function checkTypes(files: Files, signal: AbortSignal, original?: Files) {
  signal.throwIfAborted()
  const scripts = scriptsForCheck(files)
  const worker = new Worker(new URL('./typeCheck.worker.ts', import.meta.url), { type: 'module' })
  const stop = AbortSignal.any([signal, AbortSignal.timeout(18000)])
  try {
    return await new Promise<string[]>((resolve, reject) => {
      const abort = () => reject(new Error('Проверка типов остановлена или превысила 18 секунд.'))
      const fail = () => reject(new Error('Не удалось проверить типы. Проверьте поддержку файлов и доступность компилятора.'))
      stop.addEventListener('abort', abort, { once: true })
      worker.onerror = worker.onmessageerror = fail
      worker.onmessage = ({ data }) => {
        stop.removeEventListener('abort', abort)
        if (Array.isArray(data) && data.every(item => typeof item === 'string')) resolve(data)
        else fail()
      }
      worker.postMessage({ scripts, before: original && scriptsForCheck(original) })
    })
  } finally {
    worker.terminate()
  }
}

export async function checkDraft(files: Files, batch: Batch, signal: AbortSignal) {
  const problems = await checkTypes(batchFiles(files, batch, false), signal, files)
  if (problems.length) throw new Error('Изменения не применены. ' + problems.join('\n'))
}
