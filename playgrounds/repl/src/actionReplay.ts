import { replayFiles, compileReplayFiles } from './projectReplay'
import { confirmationCopy } from './confirmationEdit'
import compact from '../../../docs/app/components/content/examples/modal/ModalConfirmExample.vue?raw'
import decision from '../../../docs/app/components/content/examples/modal/ModalDecisionExample.vue?raw'
import illustrated from '../../../docs/app/components/content/examples/modal/ModalIllustratedExample.vue?raw'
import { confirmationSource } from '../../../docs/shared/playConfirmation'

export function replayRequest(text: string) {
  if (/^проверь отмену[.!]?$/iu.test(text)) return { action: 'cancel' }
  if (/^проверь подтверждение[.!]?$/iu.test(text)) return { action: 'confirm' }
  const pair = /^проверь кнопки «([^»]{1,80})»\s*:([^→\n]{1,102})→\s*«([^»]{1,80})»\s*:\s*(.{1,100})$/iu.exec(text)
  if (pair && pair[1] !== pair[3] && pair[2]!.trim() && pair[4]!.trim()) {
    return { action: 'button', label: pair[1], expected: pair[2]!.trim(), next: { label: pair[3]!, expected: pair[4]!.trim() } }
  }
  const button = /^проверь кнопку «([^»]{1,80})»\s*:\s*(.{1,100})$/iu.exec(text)
  if (button) return { action: 'button', label: button[1], expected: button[2] }
}

type Request = NonNullable<ReturnType<typeof replayRequest>>

// Only replay complete, known local programs. Never click in the user's
// preview, use its import map, or run code received via postMessage.
export function replayKind(source: string, task: Request) {
  const code = source.trim()
  if (task.action === 'button') {
    const simple = code.replace(/<template>\s*<div(?: class="space-y-4 p-4")?>([\s\S]*)<\/div>\s*<\/template>$/, '<template>$1</template>')
    const match = /^<script setup(?: lang="ts")?>\s*import \{ ref \} from 'vue'\s+const ([a-z]\w*) = ref\(false\)\s*<\/script>\s*<template>\s*<B24Button label="([^"<>{}]+)" @click="\1 = true" \/>\s*<p v-if="\1">[^<>{}]+<\/p>\s*<\/template>$/.exec(simple)
    const card = /^<script setup lang="ts">\s*import \{ ref \} from 'vue'\s+const done = ref\(false\)\s*<\/script>\s*<template>\s*<div class="p-6">\s*<B24Card>\s*<template #header>\s*<h2 class="text-xl font-semibold">[^<>{}]+<\/h2>\s*<\/template>\s*(?:<p class="mb-4">[^<>{}]+<\/p>\s*)*<B24Button label="([^"<>{}]+)" @click="done = true" \/>\s*<div role="status">\s*<p v-if="done" class="mt-3">[^<>{}]+<\/p>\s*<\/div>\s*<\/B24Card>\s*<\/div>\s*<\/template>$/.exec(code)
    const escaped = task.label?.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('{', '&#123;').replaceAll('}', '&#125;')
    if (match && match[2] === escaped) return 'button'
    if (card && card[1] === escaped) return 'card'
    return
  }
  const copy = confirmationCopy(code)
  if (!copy) return
  for (const [name, original] of Object.entries({ compact, decision, illustrated })) {
    if (copy.shape === confirmationCopy(original.trim())?.shape) return name
  }
  const risk = /#risk>([^<]+)</.exec(code)?.[1]
  const fields = { title: 'A', description: 'B', label: 'C', alternative: 'D', trigger: 'E', first: 'F', second: 'G', risk }
  try {
    const kind = risk ? 'decision' : code.includes('<B24PageFeature') ? 'illustrated' : 'compact'
    for (const warning of [true, false]) {
      if (confirmationCopy(confirmationSource(kind, fields, warning))?.shape === copy.shape) return 'generated'
    }
  } catch { /* The code no longer matches an approved demo. */ }
}

// Serialized into a fresh opaque iframe. Only one numeric verdict leaves it.
async function exercise(kind: string, action: string, expected: string, port: MessagePort) {
  const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
  const dialog = () => document.querySelector('[role="dialog"],[role="alertdialog"]')
  const status = () => document.querySelector('[role="status"]')?.textContent?.trim()
  if (kind === 'sequence') {
    const steps: { label: string, expected: string }[] = JSON.parse(expected)
    for (const step of steps) {
      const buttons = Array.from(document.querySelectorAll('button')).filter(b => b.textContent?.trim() === step.label)
      const button = buttons[0]
      const result = () => document.querySelector('p')?.textContent?.trim()
      if (buttons.length !== 1 || !button || button.disabled || dialog() || result() === step.expected) return port.postMessage(0)
      button.click()
      await wait(450)
      if (result() !== step.expected) return port.postMessage(0)
    }
    return port.postMessage(1)
  }
  const trigger = document.querySelector('button')
  if (!trigger || trigger.disabled || dialog() || (kind !== 'project' && status())) return port.postMessage(0)
  const resultText = () => document.querySelector(kind === 'card' ? '[role="status"] p' : 'p')?.textContent?.trim()
  if (action === 'button' && resultText() === expected) return port.postMessage(0)
  trigger.click()
  await wait(450)
  if (action === 'button') return port.postMessage(resultText() === expected ? 1 : 0)
  const buttons = Array.from(dialog()?.querySelectorAll<HTMLButtonElement>('[data-slot="footer"] button') ?? [])
  const calls = () => Reflect.get(window, '__calls')
  const cancel = buttons.find(button => button.dataset.slot === 'cancel')
  const primary = buttons.find(button => button.dataset.slot === 'confirm')
  if (!cancel || !primary || primary === cancel || cancel.disabled || primary.disabled) return port.postMessage(0)
  const retry = kind === 'compact' || kind === 'decision'
  if (action === 'cancel') {
    cancel.click()
    await wait(1050)
    return port.postMessage(!dialog() && !status() && calls() === 0 ? 1 : 0)
  }
  primary.click()
  if (retry) {
    await wait(1100)
    if (!dialog()?.querySelector('[role="alert"]') || primary.disabled || !primary.isConnected) return port.postMessage(0)
    primary.click()
  }
  await wait(1450)
  const result = kind === 'compact' ? !status() : status() === (kind === 'decision' ? 'Копия сохранена' : kind === 'illustrated' ? 'Удаление подтверждено только в примере.' : 'Подтверждено')
  port.postMessage(!dialog() && result && calls() === (retry ? 2 : 1) ? 1 : 0)
}

export async function replay(source: string, task: Request, compile: (source: string) => Promise<string>, signal: AbortSignal) {
  if (task.next) throw new Error('Для двух шагов нужен проект с дочерним компонентом.')
  const kind = replayKind(source, task)
  if (!kind) throw new Error('Не запускал действие. Поддерживаются три примера подтверждения B24Modal, созданные Play подтверждения и простая кнопка с ref(false) и v-if.')
  let instrumented = source.trim()
  for (const { start, end, handler } of confirmationCopy(instrumented)?.events.reverse() ?? []) {
    const call = handler === 'confirm' || handler === 'removeCopy' ? handler + '()' : handler
    instrumented = instrumented.slice(0, start) + 'recordCall(); ' + call + instrumented.slice(end)
  }
  const js = await compile(task.action === 'button' ? source.trim() : instrumented.replace('import { ref } from \'vue\'', 'import { ref } from \'vue\'\nfunction recordCall() { Reflect.set(window, \'__calls\', Reflect.get(window, \'__calls\') + 1) }'))
  return runFrame(js, kind, task, signal)
}

export async function replayProject(files: Record<string, string>, task: Request, compile: (source: string, name?: string) => Promise<string>, signal: AbortSignal) {
  if (!task.label || task.action !== 'button') throw new Error('Укажите кнопку и ожидаемый результат.')
  const snapshot = replayFiles(files, task.label, task.next?.label)
  const js = await compileReplayFiles(snapshot, compile)
  if (task.next) {
    const expected = JSON.stringify([{ label: task.label, expected: task.expected }, task.next])
    return runFrame(js, 'sequence', { ...task, expected }, signal)
  }
  return runFrame(js, 'project', task, signal)
}

async function runFrame(js: string, kind: string, task: Request, signal: AbortSignal) {
  signal.throwIfAborted()
  const frame = document.createElement('iframe')
  frame.setAttribute('sandbox', 'allow-scripts')
  frame.setAttribute('aria-hidden', 'true')
  frame.inert = true
  frame.style.cssText = 'position:fixed;left:-2000px;width:840px;height:720px;pointer-events:none'
  const { port1, port2 } = new MessageChannel()
  const module = 'data:text/javascript;charset=utf-8,' + encodeURIComponent(js)
  const imports = { vue: 'https://esm.sh/vue@3/dist/vue.esm-browser.js', ui: new URL('./bitrix24-b24ui.js', location.href).href }
  const nonce = crypto.randomUUID().replaceAll('-', '')
  frame.srcdoc = '<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'nonce-' + nonce + '\' data: https://esm.sh ' + location.origin + '; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">'
    + '<div id="app"></div><script nonce="' + nonce + '" type="importmap">' + JSON.stringify({ imports }) + '</script>'
    + '<script nonce="' + nonce + '">window.process={env:{NODE_ENV:"production"}};for(const k of ["localStorage","sessionStorage"])Object.defineProperty(window,k,{value:{getItem(){return null},setItem(){},removeItem(){}}})</script>'
    + '<script nonce="' + nonce + '" type="module">window.__calls=0;async function run(e){if(e.source!==parent||!e.ports[0]||!Array.isArray(e.data)||e.data.length!==3)return;removeEventListener("message",run);await new Promise(r=>setTimeout(r,80));'
    + 'const [{createApp,h},{default:ui},{default:Root}]=await Promise.all([import("vue"),import("ui"),import("' + module + '")]);'
    + 'const app=createApp({render:()=>h(app.component("B24App"),null,{default:()=>h(Root)})});app.use(ui);app.mount("#app");'
    + 'await new Promise(r=>setTimeout(r,120));await (' + exercise.toString() + ')(...e.data,e.ports[0])}addEventListener("message",run)</script>'
  try {
    return await new Promise<boolean>((resolve, reject) => {
      const stop = () => {
        clearTimeout(timer)
        signal.removeEventListener('abort', abort)
      }
      const abort = () => {
        stop()
        reject(new Error('Проверка прервана.'))
      }
      const timer = setTimeout(() => {
        stop()
        reject(new Error('За 12 секунд не удалось проверить действие.'))
      }, 12000)
      signal.addEventListener('abort', abort, { once: true })
      port1.onmessage = (event) => {
        stop()
        resolve(event.data === 1)
      }
      frame.onload = () => frame.contentWindow?.postMessage([kind, task.action, task.expected], '*', [port2])
      document.body.append(frame)
    })
  } finally {
    frame.remove()
    port1.close()
    port2.close()
  }
}
