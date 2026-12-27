import { expect, it, vi } from 'vitest'
import * as compiler from 'vue/compiler-sfc'
import { typeLibraries } from '../../playgrounds/repl/type-libraries'
import { extractProject } from '../../playgrounds/repl/src/playExtract'
import { batchFiles } from '../../playgrounds/repl/src/playBatch'
import { planTask, projectTask } from '../../playgrounds/repl/src/projectAgent'
import { replayFiles, compileReplayFiles } from '../../playgrounds/repl/src/projectReplay'
import { scriptsForCheck } from '../../playgrounds/repl/src/typeCheck'
import { checkScripts } from '../../playgrounds/repl/src/typeProgram'

const app = `<script setup lang="ts">
import { ref } from 'vue'
import { rows } from './data.ts'
const show = ref(false)
const title = 'Пример'
function reveal() { show.value = true }
</script>
<template><main><section><span>{{ title }}</span><B24Button label="Показать" :disabled="show" @click="reveal" /></section>
<p v-if="show">{{ rows[0].name }}</p></main></template>`
const files = { 'App.vue': app, 'data.ts': 'export const rows = [{ name: "Весна", id: -1 }] as const' }

async function move(source = app) {
  const original = { ...files, 'App.vue': source }
  const task = projectTask('Вынеси section в Controls.vue')
  if (!task) throw new Error('Команда')
  const batch = await planTask(task, original, new AbortController().signal, () => true, async () => {}, vi.fn())
  const next = batchFiles(original, batch, false)
  expect(batchFiles(next, batch, true)).toEqual(original)
  return next
}

it('keeps shared state and handlers in the parent, links only declared bindings', async () => {
  const next = await move()
  expect(next['App.vue']).toContain('v-model:show="show"')
  expect(next['App.vue']).toContain('@play-reveal="reveal"')
  expect(next['Controls.vue']).toContain('defineProps<{ title: string }>')
  expect(next['Controls.vue']).toContain('defineModel<boolean>')
  expect(next['Controls.vue']).not.toContain('ref(false)')
  expect(replayFiles(next, 'Показать')).toEqual(next)
  expect(() => replayFiles(next, 'Чужая')).toThrow()
  const js = await compileReplayFiles(next, async (code, filename) => {
    if (filename?.endsWith('.ts')) return code
    const { descriptor, errors } = compiler.parse(code, { filename })
    expect(errors).toEqual([])
    if (!descriptor.scriptSetup) throw new Error('Ожидался script setup в ' + filename)
    return descriptor.scriptSetup.content
  })
  expect(js).toContain('data:text/javascript')
  expect(js).not.toContain('./Controls.vue')
  expect(js).not.toContain('./data.ts')
  for (const patch of [' :innerHTML="innerHTML"', ' :missing="missing"', ' @mouseover="run"']) {
    expect(() => replayFiles({ ...next, 'App.vue': next['App.vue']!.replace('<Controls', '<Controls' + patch) }, 'Показать')).toThrow()
  }
  for (const extra of ['fetch("/")', 'export const obj = run()', 'export function createPlayData() { return run() }']) {
    expect(() => replayFiles({ ...next, 'data.ts': next['data.ts'] + '\n' + extra }, 'Показать')).toThrow()
  }
})

it.each(['show++; show++', '$refs.field.focus()', 'reveal(1)'])('rejects unsafe shared expressions %s', async (expression) => {
  await expect(move(app.replace('click="reveal"', 'click="' + expression + '"'))).rejects.toThrow()
})

it('refuses forwarding unknown event payloads', async () => {
  await expect(move(app.replace('import { ref }', 'import B24Button from \'./MyButton.vue\'\nimport { ref }'))).rejects.toThrow()
  await expect(move(app.replace('click="reveal"', 'click="show++" @click.stop="show++"'))).rejects.toThrow()
  await expect(move(app.replace('B24Button', 'MyButton'))).rejects.toThrow()
})

it.each(['', 'ref', 'reactive'])('accepts generated data factory %s', (wrapper) => {
  const data = '[{ name: "Весна" }]'
  const input = { 'App.vue': app.replace('import { rows } from \'./data.ts\'', 'const rows = ' + (wrapper ? wrapper + '(' + data + ')' : data)).replace('{ ref }', wrapper === 'reactive' ? '{ ref, reactive }' : '{ ref }') }
  const batch = extractProject(compiler, input, { screen: 'Screen.vue', variable: 'rows', module: 'data.ts' })
  const next = batchFiles(input, batch, false)
  expect(next['Screen.vue']).toContain(wrapper ? wrapper + '(createPlayData())' : 'const rows = createPlayData()')
  expect(replayFiles(next, 'Показать')).toEqual(next)
})

it('reports a new cross-module error even with a pre-existing missing dependency', async () => {
  const libs = typeLibraries()
  const scripts = scriptsForCheck(await move())
  expect(checkScripts(scripts, libs)).toEqual([])
  scripts['consumer.ts'] = 'import { rows } from \'./data.ts\'\nconst title: \'Весна\' = rows[0].name\nimport { z } from \'zod\''
  const old = checkScripts(scripts, libs)
  expect(old).toEqual(['Нет деклараций в Play для zod'])
  expect(checkScripts({ ...scripts, 'data.ts': files['data.ts'].replace('Весна', 'Лето') }, libs, scripts)).toEqual([expect.stringContaining('consumer.ts:2:7 TS2322')])
}, 30000)

it('checks explicit JavaScript setup like the plain script setup', async () => {
  const next = await move(app.replace('lang="ts"', 'lang="js"'))
  expect(scriptsForCheck(next)['App.vue']).toContain('function reveal')
  expect(replayFiles(next, 'Показать')).toEqual(next)
})

it('does not cancel equal TypeScript messages at different positions', () => {
  const libs = typeLibraries()
  const scripts = {
    'data.ts': 'export const season = \'Весна\'',
    'consumer.ts': [
      'import { season } from \'./data.ts\'',
      'type SpringOnly = typeof season extends \'Весна\' ? string : number',
      'type SummerOnly = typeof season extends \'Лето\' ? string : number',
      'const summer: SummerOnly = \'ok\'',
      'const spring: SpringOnly = \'ok\''
    ].join('\n')
  }
  const baseline = checkScripts(scripts, libs)
  expect(baseline[0]).toContain('consumer.ts:4:')
  expect(checkScripts({ ...scripts, 'consumer.ts': '\n' + scripts['consumer.ts'] }, libs, scripts)).toEqual([])
  expect(checkScripts({ ...scripts, 'data.ts': 'export const season = \'Лето\'' }, libs, scripts)[0]).toContain('consumer.ts:5:')
}, 30000)
