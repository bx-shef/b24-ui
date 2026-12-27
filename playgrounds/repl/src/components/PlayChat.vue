<script setup lang="ts">
import { checkDraft, checkTypes } from '../typeCheck'
import { changeConfirmation } from '../confirmationEdit'
import { replay, replayProject, replayKind, replayRequest } from '../actionReplay'
import { PartRenderError, planTask, projectTask } from '../projectAgent'
import { type Extraction, extractionRequest } from '../playExtract'
import { type Batch, batchRequest, prepareBatch, privateRequest } from '../playBatch'
import { type CompanionEdit, companionRequest, companionSnapshot, projectSnapshot, wantsEditorAction } from '../playProject'
import { auditFrame } from '../../../../docs/utils/frameIntent'
import { compareReference, describeMeasurement, measurePreview } from '../playMeasure'
import { reviewDraft } from '../playReview'
import type { Target } from '../playTarget'
import { difference, playOffer, type Suggestion, UnchangedEdit } from '../playEditor'
import { computed, onBeforeUnmount, shallowRef, nextTick, ref, useTemplateRef, watch } from 'vue'
import { useEventListener } from '@vueuse/core'
import { useSpeechRecognition } from '../../../../src/runtime/composables/useSpeechRecognition'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ compileReplay?: (source: string, name?: string) => Promise<string>, canStart?: (committed: () => boolean) => Promise<boolean>, proposeName?: (code: string, fix: { component: string, index: number, name: string }) => string | undefined, project?: Record<string, string>, planExtraction?: (task: Extraction) => Batch, checkBatchSource?: () => void, commitBatch?: (batch: Batch, undo: boolean, preview?: boolean) => Promise<void>, commitCompanion?: (edit: CompanionEdit, undo: boolean) => Promise<void>, code: string, preserveResults?: (before: string, after: string) => void, renameHeading?: (code: string, request: string) => string | undefined, planAction?: (before: string, initial: boolean) => { siblings: string, after: string }, commitAction?: (expected: string, next: string, siblings: string, undo: boolean) => Promise<void>, choices?: Target[], compatible?: (before: string, after: string) => boolean, synchronized: () => boolean, prepare: (before: string, result: Suggestion, selected?: Target, reviewBase?: string, audit?: boolean, filename?: string) => Promise<string>, draftTags?: (code: string) => string[], example?: { standalonePromo?: boolean, promo?: string, tags: string[], summary: string, ideas: string[] }, vision: boolean, initial: boolean }>()
const open = defineModel<boolean>('open')
const emit = defineEmits<{ apply: [code: string], preview: [] }>()
const messages = ref<{ user: boolean, text: string, local?: boolean, sources?: { name: string, slug: string }[] }[]>([])
const log = useTemplateRef('log')
const picker = useTemplateRef('picker')
const prompt = ref('')
const types = computed(() => /^(?:проверь|проверить|проверка)\s+(?:типы|типов|typescript|ts\b)/iu.test(prompt.value.trim()))
const scenario = computed(() => replayRequest(prompt.value.trim()))
const operation = computed(() => projectTask(prompt.value))
const extraction = computed(() => extractionRequest(prompt.value))
const plan = computed(() => batchRequest(prompt.value))
const namedFile = computed(() => companionRequest(prompt.value))
const filePrefix = computed(() => /^в\s+(?:\S*\.[a-z0-9]+(?:[,:?\s]|$)|\S*[/\\]|\S*\.vue|\S*\.ts)/i.test(prompt.value.trim()))
const listFiles = computed(() => !image.value && !!props.project && /^(?:покажи |какие )?файлы проекта[?.!]?$/i.test(prompt.value.trim()))
const scopedDraft = computed(() => types.value || !!scenario.value || operation.value !== undefined || extraction.value !== undefined || !!plan.value || !!namedFile.value || filePrefix.value || listFiles.value)
const otherFiles = computed(() => Object.keys(props.project ?? {}).filter(name => name !== 'App.vue' && name.endsWith('.vue')))
const readOnly = ref(false)
const image = ref('')
const busy = ref(false)
const error = ref('')
type Revision = { batch?: Batch, bounds?: unknown, companion?: CompanionEdit, keep?: Target, siblings?: string, measure?: boolean, task?: string, before: string, after: string, restart?: boolean, targets?: string[] }
const past = ref<Revision[]>([])
const future = ref<Revision[]>([])
const undo = computed(() => past.value.at(-1))
const redo = computed(() => future.value.at(-1))
const returning = ref(false)
const picking = defineModel<boolean>('picking')
const selected = ref<Target>()
// An untrusted example can use its port too. Only a parent-side action
// promotes the suggested identifier to an actual editing target.
const candidate = ref<Target>()
const expired = ref(false)
const targetOptions = computed(() => [{ label: 'Весь пример', value: 'all' }, ...(props.choices ?? []).map(t => ({ label: t.label, value: String(t.offset) }))])
function choose(value: string) {
  candidate.value = undefined
  expired.value = false
  selected.value = props.choices?.find(t => String(t.offset) === value)
  suggestion.value = undefined
  error.value = ''
}
let port: MessagePort | undefined
let timer: ReturnType<typeof setTimeout> | undefined
function endPick() {
  clearTimeout(timer)
  port?.postMessage('stop')
  port?.close()
  port = undefined
}
onBeforeUnmount(endPick)
watch(picking, (active) => {
  if (active) return
  endPick()
  returning.value = true
  open.value = true
  focusPicker()
})
async function resolveCandidate(accept: boolean) {
  if (accept && candidate.value) choose(String(candidate.value.offset))
  else candidate.value = undefined
  await focusPicker()
}
async function focusPicker() {
  await nextTick()
  requestAnimationFrame(() => {
    if (!open.value || picking.value) return
    const buttons = document.querySelectorAll<HTMLButtonElement>('[data-play-pick]')
    Array.from(buttons).find(el => el.getClientRects().length)?.focus({ preventScroll: true })
  })
}
watch(open, (visible) => {
  if (!visible) returning.value = false
  if (visible && picking.value) picking.value = false
})
watch(() => props.code, () => {
  if (candidate.value || selected.value || picking.value) expired.value = true
  candidate.value = undefined
  selected.value = undefined
  if (picking.value) picking.value = false
})
useEventListener(window, 'keydown', (event) => {
  if (event.key === 'Escape' && picking.value) picking.value = false
})
async function pick() {
  if (busy.value) return
  if (!props.synchronized()) {
    error.value = 'Сначала сохраните изменения App.vue.'
    return
  }
  error.value = ''
  const version = props.code
  emit('preview')
  await nextTick()
  const frame = document.querySelector<HTMLIFrameElement>('.vue-repl .iframe-container iframe')
  if (!frame?.contentWindow || version !== props.code) {
    error.value = 'Выберите компонент из списка.'
    return
  }
  const channel = new MessageChannel()
  port = channel.port1
  picking.value = true
  open.value = false
  timer = setTimeout(() => {
    picking.value = false
  }, 45000)
  port.onmessage = ({ data }) => {
    if (channel.port1 !== port || !picking.value || version !== props.code) return
    picking.value = false
    if (data === -1) return
    if (!props.synchronized() || typeof data !== 'string' || !props.choices?.some(t => t.id === data)) {
      error.value = 'Не удалось определить компонент. Выберите его из списка.'
      return
    }
    candidate.value = props.choices.find(t => t.id === data)
  }
  frame.contentWindow.postMessage('play:pick', '*', [channel.port2])
}
const reviewing = ref(false)
const request = shallowRef<AbortController>()
const status = ref('')
let disposed = false
onBeforeUnmount(() => {
  disposed = true
  request.value?.abort()
})

async function retryPart(text: string, original: string) {
  const task = projectTask(text)
  error.value = 'Вставка отменена. Не удалось подтвердить отображение.'
  await nextTick()
  const current = () => !disposed && !!props.project && props.synchronized() && projectSnapshot(props.project) === original
  if (!task || task.kind !== 'component' || !props.project || !props.commitBatch || !current()) return
  const controller = new AbortController()
  request.value = controller
  try {
    const batch = await planTask(task, props.project, AbortSignal.any([controller.signal, AbortSignal.timeout(90000)]), current,
      draft => props.commitBatch!(draft, false, true), (message) => {
        status.value = message
      }, true)
    const entry = batch.edits.find(edit => edit.name === 'App.vue')!
    proposal.value = { batch, before: entry.before, after: entry.after, task: text, restart: true, targets: batch.edits.map(edit => edit.name) }
    error.value = ''
    status.value = 'Вставка отменена. Проверьте исправленный вариант.'
  } catch {
    status.value = ''
  } finally {
    request.value = undefined
  }
}

type Direction = 'undo' | 'redo' | 'edit'
async function apply(revision: Revision, direction: Direction = 'edit', confirmed = false) {
  const backwards = direction === 'undo'
  const expected = backwards ? revision.after : revision.before
  const next = backwards ? revision.before : revision.after
  proposal.value = undefined
  if (!props.synchronized() || expected !== props.code) {
    open.value = true
    error.value = 'Код изменился. Повторите запрос.'
    return
  }
  if (!confirmed && (revision.restart || props.compatible?.(expected, next) === false)) {
    proposal.value = { ...revision, restart: true, direction }
    open.value = true
    status.value = 'Нужно подтвердить перезапуск'
    await nextTick()
    log.value?.scrollTo?.(0, log.value.scrollHeight)
    return
  }
  suggestion.value = undefined
  selected.value = undefined
  expired.value = false
  if (revision.batch || revision.siblings !== undefined || revision.companion) {
    const wasBusy = busy.value
    busy.value = true
    try {
      if (revision.batch && props.commitBatch) {
        if (revision.batch.marker && !backwards) status.value = 'Проверяю отображение компонента'
        await props.commitBatch(revision.batch, backwards)
      } else if (revision.companion && props.commitCompanion) await props.commitCompanion(revision.companion, backwards)
      else if (revision.siblings !== undefined && props.commitAction) await props.commitAction(expected, next, revision.siblings, backwards)
      else throw new Error('Действие проекта недоступно.')
    } catch (cause) {
      open.value = true
      status.value = ''
      if (cause instanceof PartRenderError && revision.batch?.canRepair && direction === 'edit' && revision.task) {
        await retryPart(revision.task, revision.batch.original)
        return
      }
      error.value = cause instanceof Error ? cause.message : 'Не удалось изменить проект.'
      return
    } finally {
      busy.value = wasBusy
    }
  } else {
    emit('apply', next)
  }
  await nextTick()
  if (String(props.code) !== next) {
    error.value = 'Редактор не подтвердил изменение.'
    return
  }
  const keep = revision.keep
  if (keep && direction === 'edit') {
    selected.value = props.choices?.find(t => !t.repeated && t.component === keep.component && t.index === keep.index)
    expired.value = !selected.value
  }
  if (backwards) {
    past.value.pop()
    future.value.push(revision)
  } else {
    if (direction === 'redo') future.value.pop()
    else future.value = []
    if (undo.value?.after !== expected) past.value = []
    past.value.push(revision)
    if (past.value.length > 20) past.value.shift()
  }
  if (!backwards && revision.batch?.marker) {
    status.value = 'Компонент отображается в предпросмотре'
    messages.value.push({ user: false, text: 'Новый компонент подключён и отображается. Действия внутри него проверьте в примере.', local: true })
    return
  }
  status.value = backwards ? 'Правка кода отменена' : 'Код обновлён в ' + (revision.batch?.edits.map(edit => edit.name).join(', ') ?? revision.companion?.name ?? 'App.vue')
}
const proposal = ref<Revision & { direction?: Direction }>()
async function measureRevision(revision: Revision) {
  if (disposed || props.code !== revision.after || !props.synchronized()) return
  if (!props.choices?.length) return describeMeasurement(undefined)
  // Each target id includes the source revision. observations rejects a
  // previous render even when the component offsets did not change.
  const choices = props.choices
  for (const delay of [120, 350, 700]) {
    await new Promise(resolve => setTimeout(resolve, delay))
    if (disposed || props.code !== revision.after || !props.synchronized()) return
    const measured = await measurePreview(choices)
    if (disposed || props.code !== revision.after || !props.synchronized()) return
    if (measured) return [describeMeasurement(measured), compareReference(revision.bounds, measured)].filter(Boolean).join('\n')
  }
  return describeMeasurement(undefined)
}
async function reportRevision(revision: Revision) {
  const entry = messages.value.at(-1)
  const note = await measureRevision(revision)
  if (note && entry && !entry.user && entry === messages.value.at(-1)) entry.text += '\n' + note
}
async function accept() {
  const pending = proposal.value
  if (!pending) return
  error.value = ''
  await apply(pending, pending.direction, !!pending.restart)
  if (!pending.measure || pending.direction === 'undo' || pending.direction === 'redo' || error.value || proposal.value) return
  await reportRevision(pending)
}
const canUndo = computed(() => !busy.value && !dictating.value && !proposal.value && !!undo.value && props.code === undo.value.after)
function undoLast() {
  if (canUndo.value && undo.value) return apply(undo.value, 'undo')
}
defineExpose({ canUndo, undoLast })
type Offer = { named?: string, code: string, text: string, artwork: boolean, prepared?: string, badge?: boolean, button?: boolean }
const suggestion = ref<Offer>()
function rejectProposal() {
  proposal.value = undefined
  suggestion.value = undefined
  status.value = 'Код сохранён без изменений'
  messages.value.push({ user: true, text: 'Отклоняю предложенную замену.' })
}

const dictating = ref(false)
const { isAvailable, isListening, start, stop, abort } = useSpeechRecognition({
  lang: 'ru-RU',
  continuous: false,
  interimResults: false
}, {
  onResult({ text }) {
    if (!open.value || !dictating.value) return
    const combined = [prompt.value.trimEnd(), text.trim()].filter(Boolean).join(' ')
    if (combined.length > 2000) {
      error.value = 'Фраза не добавлена. Сократите запрос до 2000 знаков.'
      return
    }
    prompt.value = combined
  },
  onError(reason) {
    if (!dictating.value) return
    cancelDictation()
    if (reason === 'not-allowed' || reason === 'service-not-allowed') error.value = 'Разрешите браузеру доступ к микрофону.'
    else if (reason === 'no-speech') error.value = 'Речь не слышна. Попробуйте ещё раз.'
    else error.value = 'Диктовка недоступна. Повторите позже или введите текст.'
  },
  onEnd() {
    dictating.value = false
  }
})

async function dictate() {
  if (dictating.value) {
    if (isListening.value) await stop()
    else cancelDictation()
    return
  }
  error.value = ''
  dictating.value = true
  if (!await start()) dictating.value = false
}

function cancelDictation() {
  if (!dictating.value) return
  dictating.value = false
  abort()
}

watch(open, (visible) => {
  if (!visible) cancelDictation()
})
useEventListener(document, 'visibilitychange', () => {
  if (document.hidden) cancelDictation()
})

const imageTypes = ['image/png', 'image/jpeg', 'image/webp']
const approve = /^(?:да|давай|делай|примени|принимаю|хочу[ ,—–-]+делай)[.!]?$/i
const decline = /^(?:отмени|отмена|отклони|нет)[.!]?$/i
const deciding = computed(() => !!proposal.value && (approve.test(prompt.value.trim()) || decline.test(prompt.value.trim())))
const blocked = computed(() => !!candidate.value || expired.value || (!!proposal.value && !deciding.value) || busy.value || (image.value ? !props.vision : !prompt.value.trim()))

async function attach(file?: File) {
  if (readOnly.value || !props.vision || !file || busy.value || dictating.value) return
  error.value = ''
  image.value = ''
  if (!imageTypes.includes(file.type) || file.size > 10 * 1024 * 1024) {
    error.value = 'Выберите PNG, JPEG или WebP до 10 МБ.'
    return
  }
  busy.value = true
  try {
    const bitmap = await createImageBitmap(file)
    try {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')!
      // Dense screenshots can exceed the transport limit even after the first resize.
      for (const maxSide of [1600, 1200, 960, 720]) {
        const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
        canvas.width = Math.max(1, Math.round(bitmap.width * scale))
        canvas.height = Math.max(1, Math.round(bitmap.height * scale))
        ctx.fillStyle = 'white'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
        const data = canvas.toDataURL('image/jpeg', 0.85)
        if (data.length <= 800000) {
          image.value = data
          return
        }
      }
      error.value = 'Снимок слишком большой. Обрежьте его и попробуйте снова.'
    } finally {
      bitmap.close()
    }
  } catch {
    error.value = 'Не удалось прочитать изображение.'
  } finally {
    busy.value = false
  }
}

function clear() {
  choose('all')
  messages.value = []
  suggestion.value = undefined
  proposal.value = undefined
  past.value = []
  future.value = []
  status.value = ''
  prompt.value = ''
  image.value = ''
  error.value = ''
}

function paste(event: ClipboardEvent) {
  if (readOnly.value || !props.vision || !event.clipboardData) return
  const file = Array.from(event.clipboardData.files).find(item => imageTypes.includes(item.type))
  if (file) {
    if (!event.clipboardData.getData('text/plain')) event.preventDefault()
    attach(file)
  }
}

function submitImage(event: KeyboardEvent) {
  if (event.key !== 'Enter' || event.isComposing || event.shiftKey || event.altKey) return
  if (event.ctrlKey || event.metaKey || (image.value && !prompt.value.trim())) {
    event.preventDefault()
    send()
  }
}

async function send(question?: string) {
  const draft = prompt.value.trim()
  const command = /^(?:(?:можешь|можете|(?:проанализируй|проверь|разбери)(?: ux| интерфейс| пример)? и) )?(?:замени(?:ть)?|измени(?:ть)?|добав(?:ь|ить)|исправ(?:ь|ить)|сдела(?:й|ть)|соб(?:ери|рать)|переимену(?:й|йте))(?:[\s.!?]|$)/i.test(draft)
  const asking = /^(?:как|зачем|что|почему|где|какие|какой|объясни|расскажи|подскажи|проанализируй|проверь|разбери|ux[- ]аудит|аудит|how|why|what)(?:[ ,.!?]|$)/i.test(draft)
  const frameAudit = !question && !!image.value && auditFrame(draft)
  const explain = frameAudit || !!question || readOnly.value || (!image.value && !command && (asking || draft.endsWith('?')))
  if (question && scopedDraft.value) return
  if (dictating.value || (question ? proposal.value || busy.value : blocked.value)) return
  if (!props.synchronized()) {
    error.value = 'Откройте App.vue и сохраните ручные изменения перед запросом.'
    return
  }
  if (proposal.value && deciding.value && !readOnly.value) {
    error.value = ''
    prompt.value = ''
    if (approve.test(draft)) await accept()
    else rejectProposal()
    return
  }
  if (!image.value && !question && suggestion.value && decline.test(draft)) {
    error.value = ''
    prompt.value = ''
    rejectProposal()
    return
  }
  if (!question && !readOnly.value && !image.value && /^(?:отмени(?:ть)?|верни как было|назад)[.!]?$/i.test(draft)) {
    prompt.value = ''
    if (undo.value) await apply(undo.value, 'undo')
    else status.value = 'Нет изменений для отмены'
    return
  }
  if (expired.value || candidate.value) return
  const focus = selected.value
  const before = props.code
  const repair = /^(?:исправь|исправь это|почини|внеси правку)[.!]?$/i.test(draft)
  const followUp = !explain && !image.value && (approve.test(draft) || repair)
  if (followUp && (!suggestion.value || suggestion.value.code !== before || (suggestion.value.prepared && focus))) {
    error.value = 'Уточните, какую правку применить. Нужен один вариант для текущего кода.'
    return
  }
  const text = question || draft || 'Собери интерфейс по скриншоту'
  const protectNames = (command: string) => followUp || !/^(?:измени|замени|переименуй|добавь|задай|установи|исправь|убери|удали|set|change|replace|remove)\s+(?:только\s+)?(?:aria-label|доступное имя|accessible name)(?:\s|$|[=:.])/i.test(command)
  const localAction = !question && operation.value === undefined && wantsEditorAction(text)
  if (localAction && (focus || image.value || explain || !props.planAction || !props.commitAction)) {
    error.value = 'Для локального действия выберите «Весь пример» и «Изменить» без скриншота. Запрос не отправлен.'
    return
  }
  const baseTask = followUp ? ('Выполни предложение по текущему коду. ' + (suggestion.value!.artwork ? 'Контекст SVG. ' : '') + suggestion.value!.text).slice(0, 1700) : text
  const task = focus ? ('Выбран ' + focus.component + ', index ' + focus.index + ' с нуля среди всех ' + focus.component + (explain ? '. ' : '. Правь только его через одну ops.set, adapt, promoActions или convert с этим index. ') + baseTask) : baseTask
  if (task.length > 2000) {
    error.value = 'Сократите запрос с учётом выбранного компонента.'
    return
  }
  const controller = new AbortController()
  request.value = controller
  status.value = ''
  busy.value = true
  error.value = ''
  try {
    if (!followUp) suggestion.value = undefined
    if (!question && types.value) {
      if (image.value || focus || !props.project) {
        error.value = 'Выберите весь проект без изображения.'
        return
      }
      try {
        const version = projectSnapshot(props.project)
        status.value = 'Проверяю типы в браузере'
        const issues = await checkTypes(props.project, controller.signal)
        if (!props.synchronized() || projectSnapshot(props.project) !== version || controller.signal.aborted) throw new Error('Проект изменился. Повторите проверку.')
        const summary = issues.length
          ? 'Диагностика TypeScript (до четырёх сообщений)\n' + issues.join('\n')
          : 'В модулях TS и script setup ошибок типов не найдено. Шаблоны Vue в эту проверку не входят.'
        messages.value.push({ user: true, text, local: true }, { user: false, text: summary, local: true })
        prompt.value = ''
      } catch (cause) {
        if (!controller.signal.aborted) error.value = cause instanceof Error ? cause.message : 'Не удалось проверить типы.'
      } finally {
        status.value = ''
      }
      return
    }
    if (!question && scenario.value) {
      if (image.value || focus || !props.compileReplay) {
        error.value = 'Выберите весь пример без изображения.'
        return
      }
      const run = scenario.value
      status.value = 'Проверяю действие на отдельной копии проекта'
      try {
        const files = props.project
        const version = files && projectSnapshot(files)
        const passed = files && Object.keys(files).length > 1 && !replayKind(before, run)
          ? await replayProject(files, run, props.compileReplay, controller.signal)
          : await replay(before, run, props.compileReplay, controller.signal)
        if (!props.synchronized() || props.code !== before || (props.project && projectSnapshot(props.project) !== version) || controller.signal.aborted) throw new Error('Проверку прервали или изменили код. Повторите проверку.')
        const result = run.next ? 'Оба нажатия дали ожидаемые результаты по порядку.' : run.action === 'cancel' ? 'Окно закрылось без подтверждения.' : run.action === 'confirm' ? 'Окно закрылось после подтверждения.' : 'После нажатия появился ожидаемый текст.'
        messages.value.push({ user: true, text, local: true }, { user: false, local: true, text: passed ? 'Проверил на отдельной копии. ' + result : 'Действие на копии не дало ожидаемого результата. Проверьте условие и обработчик.' })
        prompt.value = ''
      } catch (cause) {
        if (!controller.signal.aborted) error.value = cause instanceof Error ? cause.message : 'Не удалось проверить действие.'
      } finally {
        status.value = ''
      }
      return
    }
    if (!question && !focus && !image.value && !explain && !followUp) {
      const replacement = changeConfirmation(before, text)
      if (replacement) {
        const after = await props.prepare(before, { code: replacement })
        if (controller.signal.aborted) return
        await apply({ before, after, task: text, restart: props.compatible?.(before, after) === false })
        if (error.value) return
        messages.value.push({ user: true, text, local: true }, { user: false, text: 'Изменение текста проверено. Обработчики и состояние в коде сохранены.', local: true })
        prompt.value = ''
        return
      }
    }
    if (!question && (/^проверь\s+кнопку/iu.test(text) || /^(?:проверь|проверить)\s+(?:(?:обе|две|2)\s+)?кнопки(?:\s*[«“"]|.*→)/iu.test(text) || (/провер/iu.test(text) && privateRequest(text)))) {
      error.value = 'Запрос не отправлен. Напишите «Проверь отмену», «Проверь подтверждение» или «Проверь кнопку «Показать»: Весна». Для двух шагов — «Проверь кнопки «Добавить»: 1 → «Сбросить»: 0».'
      return
    }
    if (!question && operation.value !== undefined && !localAction) {
      if (!operation.value || !props.project || !props.commitBatch || image.value || explain || focus || followUp) {
        error.value = 'Укажите одну операцию в режиме «Изменить» для всего проекта. Например, «Создай Banner.vue: уведомление об успехе» или «В data.ts замени «Весна» на «Лето»». Для локальной диагностики — «Проверь типы». Запрос не отправлен.'
        return
      }
      const snapshot = projectSnapshot(props.project)
      const current = () => !disposed && props.synchronized() && !!props.project && projectSnapshot(props.project) === snapshot
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(120000)])
      try {
        props.checkBatchSource?.()
        const files = props.project
        const typed = operation.value.kind === 'data' || operation.value.kind === 'block'
        const batch = await planTask(operation.value, files, signal, current,
          async (draft) => {
            await props.commitBatch!(draft, false, true)
            if (typed) {
              status.value = 'Проверяю типы перед применением'
              await checkDraft(files, draft, signal)
              status.value = ''
            }
          }, (message) => {
            status.value = message
          })
        const targets = batch.edits.map(edit => edit.name)
        const after = batch.edits.find(edit => edit.name === 'App.vue')?.after ?? before
        await apply({ before, after, batch, task: text, restart: true, targets })
        if (error.value) return
        prompt.value = ''
        messages.value.push({ user: true, text, local: true }, { user: false, local: true, text: (typed ? 'Сборка проверена. Новых ошибок в доступных типах скриптов не найдено. ' : 'Сборка проверена. ') + targets.join(', ') + '. Проверьте изменения перед применением.' })
      } catch (cause) {
        status.value = ''
        if (!controller.signal.aborted) error.value = cause instanceof Error ? cause.message : 'Не удалось подготовить проект.'
      }
      return
    }
    if (!question && listFiles.value && props.project) {
      const names = Object.keys(props.project).sort()
      messages.value.push({ user: true, text, local: true }, { user: false, text: names.join(' · ') + '\n\nЧтобы разделить пример, напишите «Вынеси экран в Companies.vue и данные companies в data.ts». Замените companies именем константы из App.vue. Для одного блока — «Вынеси section в List.vue». Для правки данных — «В data.ts замени «Весна» на «Лето»». Для локальной диагностики — «Проверь типы».', local: true })
      status.value = 'Список файлов получен локально'
      prompt.value = ''
      return
    }
    if (!question && extraction.value !== undefined) {
      if (!extraction.value || !props.planExtraction || !props.commitBatch || image.value || explain || focus || followUp) {
        error.value = 'В режиме «Изменить» выберите весь пример. Например, «Вынеси экран в Companies.vue и данные companies в data.ts». Запрос не отправлен.'
        return
      }
      try {
        const batch = props.planExtraction(extraction.value)
        await props.commitBatch(batch, false, true)
        controller.signal.throwIfAborted()
        const targets = batch.edits.map(edit => edit.name)
        await apply({ before, after: batch.edits[0]!.after, batch, task: text, restart: true, targets })
        if (error.value) return
        prompt.value = ''
        messages.value.push({ user: true, text, local: true }, { user: false, local: true, text: 'Проверил сборку. Создам ' + targets.slice(1).join(' и ') + ' и подключу экран в App.vue. Исходники остались в браузере.' })
      } catch (cause) {
        if (!controller.signal.aborted) error.value = cause instanceof Error ? cause.message : 'Проект не изменён.'
      }
      return
    }
    if (!question && plan.value) {
      if (!plan.value.length || !props.project || !props.commitBatch || image.value || explain || focus || followUp) {
        error.value = 'Выберите «Весь пример» и «Изменить» без вложения. Укажите 2–3 разных файла, по строке «В Имя.vue измени …» для каждого.'
        return
      }
      try {
        const snapshot = projectSnapshot(props.project)
        const current = () => {
          props.checkBatchSource?.()
          return !!props.project && props.synchronized() && props.code === before && projectSnapshot(props.project) === snapshot
        }
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(150000)])
        const batch = await prepareBatch(plan.value, props.project, signal, current,
          (code, patch, step) => props.prepare(code, patch, undefined, undefined, protectNames(step.query), step.name),
          (message) => {
            status.value = message
          }, props.draftTags)
        status.value = 'Проверяю сборку проекта'
        await props.commitBatch(batch, false, true)
        signal.throwIfAborted()
        if (!current()) throw new Error('Проект изменился. Повторите запрос.')
        const after = batch.edits.find(edit => edit.name === 'App.vue')?.after ?? before
        const targets = batch.edits.map(edit => edit.name)
        await apply({ before, after, batch, task: text, restart: true, targets })
        if (error.value) return
        prompt.value = ''
        messages.value.push({ user: true, text, local: true }, { user: false, local: true, text: 'Сборка проверена. ' + targets.join(', ') + ' будут изменены вместе.' })
      } catch (cause) {
        status.value = ''
        if (!controller.signal.aborted) error.value = cause instanceof Error ? cause.message : 'Проект не изменён.'
      }
      return
    }
    if (filePrefix.value && !namedFile.value) {
      error.value = 'Укажите существующий файл Vue без пути, например «В Card.vue измени подпись».'
      return
    }
    const file = !question && namedFile.value
    if (file && file !== 'App.vue') {
      if (!props.project || !props.commitCompanion || image.value || focus || followUp) {
        error.value = 'Для соседнего файла выберите «Весь пример» без вложения.'
        return
      }
      if (!otherFiles.value.includes(file)) {
        error.value = 'В проекте нет файла ' + file
        return
      }
      let source: ReturnType<typeof companionSnapshot>
      try {
        source = companionSnapshot(props.project, file)
      } catch {
        error.value = 'Проверьте имена файлов и размер проекта.'
        return
      }
      const query = text.replace(/^в \S+\s+/iu, '')
      const reading = explain || (protectNames(query) && !/^(?:измени|замени|переименуй|добавь|сделай|исправь|установи)\s/i.test(query))
      const current = () => {
        try {
          return props.synchronized() && props.code === before && props.project && projectSnapshot(props.project) === source.snapshot
        } catch {
          return false
        }
      }
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(95000)])
      let correction = ''
      for (let attempt = 0; attempt < 2; attempt++) {
        const response = await fetch('../api/ai/play', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: text + correction, code: source.before, tags: props.draftTags?.(source.before), explain: reading, initial: false }),
          signal
        })
        if (!response.ok) {
          error.value = response.status === 429 ? 'Слишком много запросов. Попробуйте позже.' : 'Ответ недоступен. Файл сохранён.'
          return
        }
        const result = await response.json()
        signal.throwIfAborted()
        if (!current()) {
          error.value = 'Проект изменился. Повторите запрос.'
          return
        }
        if (reading || !(result.ops || result.changes || result.code || result.append)) {
          status.value = 'Код не изменён'
          prompt.value = ''
          messages.value.push({ user: true, text, local: true }, { user: false, local: true, text: reading ? String(result.message || 'Код не изменён') : 'Не получена точечная правка. Файл сохранён.' })
          return
        }
        if (result.code || result.append || result.declarations || (result.ops && (!Array.isArray(result.ops) || result.ops.some((op: { op: string }) => op.op !== 'set')))) {
          error.value = 'Для соседнего файла доступна точечная правка подписей и свойств.'
          return
        }
        // Never forward a compiler diagnostic. It can include code from another file.
        let after: string | undefined
        try {
          after = await props.prepare(source.before, { ops: result.ops, changes: result.changes }, undefined, undefined, protectNames(query), file)
        } catch (cause) {
          after = cause instanceof UnchangedEdit ? source.before : undefined
        }
        signal.throwIfAborted()
        if (!current()) {
          error.value = 'Файлы изменились. Повторите запрос.'
          return
        }
        if (after === source.before) {
          error.value = 'Предложенная правка не меняет файл.'
          return
        }
        if (!after) {
          const reason = 'Правка не прошла проверку.'
          correction = '\n' + reason + ' Проверь цель и верни только точечную правку через ops.set или changes.'
          if (attempt || text.length + correction.length > 2000) {
            error.value = reason + ' Файл сохранён.'
            return
          }
          continue
        }
        await apply({ before, after: before, companion: { ...source, after }, bounds: undo.value?.after === before ? undo.value.bounds : undefined, task: text, restart: true, targets: [file] })
        if (error.value) return
        prompt.value = ''
        messages.value.push({ user: true, text, local: true }, { user: false, local: true, text: 'Подготовлена правка ' + file })
        return
      }
      return
    }
    if (!question && !explain && !focus && !image.value && !followUp && props.renameHeading) {
      try {
        const code = props.renameHeading(before, text)
        if (code !== undefined) {
          const after = await props.prepare(before, { code })
          controller.signal.throwIfAborted()
          if (props.code !== before || !props.synchronized() || selected.value || candidate.value || picking.value) {
            error.value = 'Код или цель изменились. Повторите запрос.'
            return
          }
          request.value = undefined
          await apply({ before, after, bounds: undo.value?.after === before ? undo.value.bounds : undefined, task: text, targets: ['Заголовок'] })
          if (error.value) return
          prompt.value = ''
          messages.value.push({ user: true, text }, { user: false, text: proposal.value
            ? 'Для смены заголовка нужно перезапустить пример.'
            : 'Заголовок изменён локально.' })
          return
        }
      } catch (cause) {
        if (!controller.signal.aborted) error.value = cause instanceof Error ? cause.message : 'Проверьте заголовок.'
        return
      }
    }
    // A local fix was already compiled for the exact source shown in this audit.
    if (localAction && props.planAction && props.commitAction) {
      try {
        const { siblings, after } = props.planAction(before, props.initial)
        request.value = undefined
        await apply({ before, after, siblings, restart: true, targets: ['B24EditorToolbar'], task: text })
        if (error.value) return
        prompt.value = ''
        messages.value.push({ user: true, text }, { user: false, text: 'Подготовил панель ShortenSelection.vue и обработчик ai-actions.ts. После применения выделите несколько слов в одном абзаце и нажмите «Сократи выделенное». Это локальный пример без вызова AI.' })
      } catch (cause) {
        error.value = cause instanceof Error ? cause.message : 'Не удалось добавить действие.'
      }
      return
    }
    const prepared = followUp && suggestion.value?.prepared
    if (prepared) {
      const badge = suggestion.value?.badge
      const button = suggestion.value?.button
      const named = suggestion.value?.named
      const revision = { before, after: prepared, bounds: undo.value?.after === before ? undo.value.bounds : undefined, task: text, targets: [named ?? (button ? 'B24Button' : badge ? 'B24Badge' : 'B24PromoModal')], measure: true }
      await apply(revision)
      if (error.value) return
      prompt.value = ''
      const done = button
        ? 'Доступное имя добавлено. Проверьте подпись и действие кнопки.'
        : badge
          ? 'Пустая метка скрыта. Проверьте её появление после действия.'
          : 'В #actions добавлены обе кнопки. Проверьте их в открытом окне.'
      const restart = button
        ? 'Для добавления доступного имени нужно перезапустить пример.'
        : badge ? 'Чтобы скрыть метку, нужно перезапустить пример.' : 'Для переноса кнопок нужно перезапустить пример.'
      messages.value.push({ user: true, text }, { user: false, text: proposal.value ? (named ? 'Для изменения доступного имени нужен перезапуск.' : restart) : named ? 'Добавлено доступное имя. Проверьте его при фокусе и повторите действие.' : done })
      if (!proposal.value) void reportRevision(revision)
      await nextTick()
      log.value?.scrollTo?.(0, log.value.scrollHeight)
      return
    }
    const audit = !image.value && /ux|аудит|проанализируй|перекр|обрез|проверь|адаптив|улучш|разбери/i.test(text)
    const promos = props.choices?.filter(t => t.component === 'B24PromoModal')
    const pair = /(?:обе|две|2)\s+кнопки|действия\s+(?:окна|модал|B24PromoModal)|primary-label.*secondary-label/i.test(text)
    const restricted = /только|кроме|не\s+(?:перенос|меня|предлаг|исправ|трог|добав)|без\s+(?:правок|изменений|предложений)/i.test(text)
    const mixed = /контраст|цвет|адаптив|размер|отступ|доступност|шрифт|выравнив|форм[ауые]|таблиц|escape|esc\b|фокус|клавиатур/i.test(text)
    const scoped = !mixed && (props.example?.standalonePromo || /кнопки (?:этого )?(?:окна|промоокна|(?:B24)?PromoModal)|действия (?:окна|модал|B24PromoModal)|primary-label.*secondary-label/i.test(text))
    const pairAudit = explain && !image.value && !focus && pair && scoped && !restricted
      && /сработа|работают|работоспособ|появятся|отображаются|доступны ли|нажати/i.test(text)
    const localPair = pairAudit && !readOnly.value && promos?.length === 1 && !promos[0]?.repeated && !!props.example?.promo
    const measured = audit && !followUp ? await measurePreview(props.choices ?? []) : undefined
    const comparison = measured && undo.value?.after === before ? compareReference(undo.value.bounds, measured) : ''
    const contextualTask = comparison && task.length + comparison.length < 1999 ? task + '\n' + comparison : task
    const sample = measured && { width: measured.width, height: measured.height, overflow: measured.overflow, rows: measured.rows }
    controller.signal.throwIfAborted()
    if (!props.synchronized() || props.code !== before) {
      error.value = 'Код изменился. Повторите запрос.'
      return
    }
    const decisions = undo.value?.after === before ? past.value.filter(item => !item.companion && !item.batch).slice(-4).map(item => item.task?.slice(0, 160)).filter(Boolean) : []
    const history = explain
      ? ''
      : [
          decisions.length ? 'Применённые задачи: ' + decisions.join(' · ') : '',
          messages.value.filter(entry => !entry.local).slice(-6).map(entry => `${entry.user ? 'Пользователь' : 'AI'}: ${entry.text}`).join('\n').slice(-3100)
        ].join('\n').trim()
    let correction = ''
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await fetch('../api/ai/play', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ history, sample, prompt: attempt ? contextualTask.slice(0, 1740) + correction : contextualTask, code: before, tags: props.example?.tags, initial: !focus && (props.initial || (!!image.value && /^(?:создай|собери|замени весь пример|build|create)\s/i.test(text))), explain: explain && !frameAudit, frameAudit: frameAudit || undefined, image: explain && !frameAudit ? undefined : image.value || undefined }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(95000)])
      })
      const offlinePair = response.status === 502 && localPair
      if (!response.ok && !offlinePair) {
        if (image.value && response.status === 502 && !response.headers.get('x-play-reader')) {
          error.value = 'Не удалось разобрать скриншот. Попробуйте обрезать его до одного экрана.'
          return
        }
        error.value = response.status === 429
          ? 'Слишком много запросов. Попробуйте позже.'
          : before.length > 20000 ? 'Сократите App.vue до 20 000 знаков.' : 'Не удалось собрать пример. Уточните запрос или повторите позже.'
        return
      }
      const result = offlinePair ? { message: 'Не удалось разобрать пример. Ответ модели недоступен.' } : await response.json()
      controller.signal.throwIfAborted()
      if (!props.synchronized() || props.code !== before) {
        error.value = 'За время ответа код изменился. Отправьте запрос ещё раз.'
        return
      }
      if (!explain && (result.code || result.changes || result.append || result.ops)) {
        try {
          if (followUp && (result as Suggestion).ops?.some(op => op.op === 'remove' && op.component === 'B24Badge')) {
            throw new Error('Для удаления метки нужен прямой запрос. Сохраните отображение результата.')
          }
          let after = await props.prepare(before, result, focus, undefined, protectNames(text))
          if (result.checkConfirmation) {
            if (!props.compileReplay || !result.code || !result.confirm || replayKind(after, { action: 'cancel' }) !== 'generated') {
              error.value = 'Не удалось распознать сценарий подтверждения. Текущий пример сохранён.'
              return
            }
            status.value = 'Проверяю отмену и подтверждение в отдельных копиях'
            try {
              const cancel = await replay(after, { action: 'cancel' }, props.compileReplay, controller.signal)
              const confirm = cancel && await replay(after, { action: 'confirm' }, props.compileReplay, controller.signal)
              if (!confirm) {
                error.value = cancel ? 'Подтверждение не сработало. Пример сохранён.' : 'Отмена не прошла проверку. Пример сохранён.'
                return
              }
              result.message += ' В отдельных копиях проверил отмену и подтверждение.'
            } catch {
              if (!controller.signal.aborted) error.value = 'Не удалось проверить действия. Текущий пример сохранён.'
              return
            } finally {
              status.value = ''
            }
          }
          let checked = true
          const reviewed: string[] = []
          if (response.headers.get('x-play-review') === '1' && !result.confirm) {
            reviewing.value = true
            const reviewTask = image.value ? 'Проверь только UX и API кода. Изображение для сравнения недоступно. ' + task.slice(0, 1850) : task
            const review = await reviewDraft(after, reviewTask, controller.signal,
              () => props.synchronized() && props.code === before,
              (code, change) => props.prepare(code, change, focus, before), props.draftTags)
            reviewing.value = false
            checked = review.completed
            after = review.code
            reviewed.push(...review.targets)
            if (review.notes.length) result.message += '\n\nПроверка UX по коду\n' + review.notes.join('\n')
          }
          if (followUp) props.preserveResults?.(before, after)
          if (before === after) throw new Error('Черновик совпадает с исходным кодом.')
          const restart = props.compatible && !props.compatible(before, after)
          const edits: Suggestion = result
          const targets = [...new Set([...reviewed, ...[...(edits.changes ?? []), ...(edits.ops ?? [])].map(op => op.component)])]
          const keep = focus && !focus.repeated && !reviewed.length && !restart
            && (edits.changes?.length === 1 || (edits.ops?.length === 1 && ['set', 'adapt'].includes(edits.ops[0]!.op)))
            ? focus
            : undefined
          const bounds = image.value ? result.bounds : undo.value?.after === before ? undo.value.bounds : undefined
          const revision = { before, after, keep, restart, targets, task: text, bounds, measure: !!(bounds || audit || followUp || image.value || response.headers.get('x-play-review')) }
          let committed = false
          const firstBuild = restart && checked && result.code && !result.confirm && !focus && !followUp && props.initial
            && !edits.ops && !edits.changes && !edits.append && /^(?:создай|собери|построй|build|create)\s/i.test(draft)
            && !/(?:^|[^\p{L}])(?:не|пока|сначала|рядом|дополни|сохрани\s+(?:мою|текущую|старую|форму|код|пример)|черновик|подтвержд\p{L}*|без\s+(?:замен|прав|примен|измен)\p{L}*|draft|preview|only|before|beside|keep|not|don['’]t|without)(?!\p{L})|\?/iu.test(draft)
            && await props.canStart?.(() => committed)
          if (controller.signal.aborted) return
          if (!props.synchronized() || props.code !== before) throw new Error('Код изменился. Повторите запрос.')
          if (focus?.repeated || (restart && !firstBuild) || result.confirm || (result.code && !props.initial) || edits.ops?.some(op => ['remove', 'move', 'slot', 'convert', 'promoActions'].includes(op.op))) proposal.value = revision
          else {
            request.value = undefined
            await apply(revision, 'edit', !!firstBuild)
            if (error.value) return
            committed = !proposal.value && props.code === after
          }
          if (proposal.value) status.value = 'Изменение ожидает подтверждения'
          else if (revision.measure) {
            const note = await measureRevision(revision)
            if (note) result.message += '\n' + note
          }
        } catch (cause) {
          if (!attempt && !image.value && props.synchronized() && props.code === before && !controller.signal.aborted) {
            correction = '\nПравка не прошла проверку. Исправь операцию и повтори. ' + (cause instanceof Error ? cause.message.slice(0, 160) : '')
            continue
          }
          error.value = cause instanceof Error ? cause.message.slice(0, 180) : 'Проверьте код.'
          return
        }
      }
      if (!explain && !result.code && !result.changes && !result.append && !result.ops) {
        if (!attempt && followUp) {
          correction = '\nОтвет не изменил App.vue. Выполни согласованную правку из последнего предложения через операцию. Если невозможно, назови причину.'
          continue
        }
        if (followUp) {
          error.value = 'Помощник не вернул правку за две попытки. Код сохранён. Уточните, что изменить.'
          return
        }
        status.value = 'Код не изменён'
      }
      // A read-only provider retry may have lost its draft. Keep the local
      // template summary out of history and never turn it into instructions.
      const missingContext = explain && !image.value && !focus && !!props.example?.tags.length
        && /^(?:черновик пуст|не удалось разобрать пример|(?:пришлите|предоставьте) (?:исходный код|разметку))/i.test(result.message.trim())
      if (missingContext) {
        result.message = 'AI не удалось разобрать код. Проверка по шаблону в редакторе. ' + props.example!.summary
        delete result.fix
      }
      const checkActions = pairAudit || (missingContext && pair && scoped && !restricted)
      let localAudit = missingContext
      const modelOffer = missingContext ? undefined : playOffer(result.message)
      const offer = promos?.length && (pair || /actions/i.test(modelOffer ?? '')) && (restricted || mixed || (pair && !scoped)) ? undefined : modelOffer
      let nextOffer: Offer | undefined = !proposal.value && (explain || status.value === 'Код не изменён') && offer ? { code: before, text: offer, artwork: /svg|иллюстрац|анимац|персонаж|нарис|рисун/i.test(task) } : undefined
      const proposed = offer && /primary-label|secondary-label|@primary/i.test(result.message)
        && /actions/i.test(offer) && !/только|кроме|оставить одну|не перенос/i.test(offer)
        && (/(?:обе|две|2) кнопки/i.test(offer) || (/primary-label/i.test(offer) && /secondary-label/i.test(offer)))
      if (explain && (audit || localPair) && !image.value && !readOnly.value && !focus && !proposal.value && promos?.length === 1 && !promos[0]?.repeated
        && !restricted && (proposed || checkActions)) {
        const prepared = await props.prepare(before, { ops: [{ op: 'promoActions', component: 'B24PromoModal' }] }).catch(() => undefined)
        controller.signal.throwIfAborted()
        if (!props.synchronized() || props.code !== before || selected.value || candidate.value || picking.value) {
          error.value = 'Код или цель изменились. Повторите разбор.'
          return
        }
        if (prepared && prepared !== before) {
          if (checkActions) {
            localAudit = true
            delete result.fix
            result.message = (offlinePair ? 'Модель не ответила. ' : '') + 'Проверка по шаблону в редакторе. ' + (props.example?.promo ?? 'Обе кнопки отсутствуют.')
              + ' Атрибуты primary-label и secondary-label не создают кнопки B24PromoModal.'
              + ' В слоте #actions свои кнопки закрывают окно только при явном вызове close() или изменении состояния open.'
            if (prepared.split('@click="toast.add(').length > before.split('@click="toast.add(').length) result.message += ' Сейчас уведомление по этой кнопке не появится. При переносе сохранится локальный вызов toast.add.'
          }
          const fix = 'Перенести обе подписи в кнопки #actions и сохранить локальные действия'
          nextOffer = { code: before, text: fix, artwork: false, prepared }
          result.message += '\n\nДоступная правка по команде «Исправь» — перенести обе кнопки в #actions с закрытием окна. Правка проверена компилятором.'
        }
      }
      const badgeAdvice = offer && /^Предлагаю убрать пустую метку B24Badge до появления результата/iu.test(offer)
      const hideBadge = offer && /^Предлагаю убрать пустую метку B24Badge до появления результата(?:, отображая её только когда (play_\w{1,49}) непусто)?\.?$/i.exec(offer)
      const match = offer && /^Предлагаю добавить `?aria-label="([^"\n]{1,200})"`? кнопке «([^«»\n]+)»(?:, (?:чтобы|сохранив) .+)?\.?$/i.exec(offer)
      const buttonOffer = !!match
      if (!nextOffer?.prepared && explain && audit && !image.value && !readOnly.value && !focus && !proposal.value && offer && (badgeAdvice || buttonOffer)) {
        const edit: Suggestion | undefined = hideBadge
          ? { hideEmptyBadge: hideBadge[1] || true }
          : match ? { buttonName: { label: match[2]!, value: match[1]! } } : undefined
        const prepared = edit && await props.prepare(before, edit).catch(() => undefined)
        controller.signal.throwIfAborted()
        if (!props.synchronized() || props.code !== before || selected.value || candidate.value || picking.value) {
          error.value = 'Код или цель изменились. Повторите разбор.'
          return
        }
        if (prepared && prepared !== before) {
          nextOffer = { code: before, text: offer, artwork: false, prepared, badge: !!hideBadge, button: !!buttonOffer }
          result.message += buttonOffer
            ? '\n\nПо команде «Исправь» добавлю только доступное имя кнопки. Правка проверена компилятором.'
            : '\n\nПо команде «Исправь» скрою пустую метку. Правка проверена компилятором.'
        } else {
          nextOffer = undefined
          result.message += '\n\nЭто рекомендация для ручной правки. Не удалось подготовить локальную правку.'
        }
      }
      if (!nextOffer?.prepared && result.fix && props.proposeName && audit && explain && !focus && !readOnly.value && !image.value && !proposal.value) {
        let prepared: string | undefined
        try {
          const candidate = props.proposeName(before, result.fix)
          if (candidate && candidate !== before) prepared = await props.prepare(before, { code: candidate })
        } catch {
          // An invalid target leaves the explanation available.
        }
        controller.signal.throwIfAborted()
        if (!props.synchronized() || props.code !== before || selected.value || candidate.value || picking.value) {
          error.value = 'Код или цель изменились. Повторите разбор.'
          return
        }
        if (prepared) {
          const { component, index, name } = result.fix
          const text = 'Добавить доступное имя «' + name + '» элементу ' + component + ' №' + (index + 1)
          nextOffer = { code: before, text, artwork: false, prepared, named: component }
          result.message += '\n\nПо команде «Исправь» выполню одну проверенную правку. ' + text + '.'
        } else {
          nextOffer = undefined
          result.message += '\n\nПроверьте подпись вручную. Не удалось безопасно подготовить правку.'
        }
      }
      suggestion.value = nextOffer
      messages.value.push({ user: true, text: (!explain || frameAudit) && image.value ? `📎 ${text}` : text }, { user: false, text: result.message, sources: result.sources, local: localAudit })
      break
    }
    if (!question) {
      prompt.value = ''
      image.value = ''
    }
    await nextTick()
    log.value?.scrollTo?.(0, log.value.scrollHeight)
  } catch {
    if (!controller.signal.aborted) error.value = 'Нет ответа от помощника. Повторите запрос позже.'
  } finally {
    if (controller.signal.aborted) status.value = 'Генерация остановлена'
    reviewing.value = false
    request.value = undefined
    busy.value = false
  }
}
</script>

<template>
  <B24Sidebar
    v-bind="$attrs"
    v-model:open="open"
    :inert="!open"
    side="right"
    title="Спросить AI"
    rail
    breakpoint="xl"
    :style="{ '--sidebar-width': '26rem' }"
    :b24ui="{ root: 'play-chat base-mode bg-(--ui-color-gray-02) dark:bg-(--ui-color-base-black-fixed)', body: 'overflow-hidden', actions: 'gap-0.5' }"
  >
    <template #actions>
      <B24Tooltip v-if="messages.length || image || prompt" text="Очистить беседу">
        <B24Button
          icon="i-bx24-outline-trashcan"
          size="sm"
          color="air-tertiary"
          aria-label="Очистить беседу"
          :disabled="busy || dictating"
          @click="clear"
        />
      </B24Tooltip>
    </template>
    <template #close>
      <B24Tooltip text="Закрыть" :kbds="['meta', 'i']">
        <B24Button
          icon="i-bx24-outline-close-chat"
          aria-label="Закрыть"
          size="sm"
          color="air-tertiary"
          :b24ui="{ baseLine: '[--ui-btn-icon-size:26px]' }"
          @click="open = false"
        />
      </B24Tooltip>
    </template>
    <div ref="log" role="log" class="min-h-0 flex-1 space-y-3 overflow-y-auto text-sm wrap-anywhere">
      <p>{{ example?.summary || 'Могу разобрать текущий App.vue или собрать новый интерфейс.' }}</p>
      <B24Button
        label="Разобрать пример с AI"
        size="sm"
        color="air-secondary-no-accent"
        :disabled="scopedDraft || busy || dictating || !!proposal || !code.trim()"
        @click="send('Объясни текущий пример и предложи улучшения')"
      />
      <div v-if="example && !messages.length" class="flex flex-wrap gap-2">
        <B24Button
          v-for="idea in example.ideas"
          :key="idea"
          :label="idea"
          size="sm"
          color="air-tertiary"
          :disabled="scopedDraft || busy || dictating"
          @click="send(idea)"
        />
      </div>
      <div v-for="(entry, index) in messages" :key="index">
        <p class="whitespace-pre-line" :class="entry.user && 'rounded-lg bg-elevated p-3'">
          {{ entry.text }}
        </p>
        <div v-if="entry.sources?.length" class="mt-2 flex flex-wrap gap-2 text-xs">
          Документация
          <a
            v-for="source in entry.sources"
            :key="source.name"
            :href="`../docs/${source.name.startsWith('Prose') ? 'typography' : 'components'}/${source.slug}/`"
            target="_blank"
            rel="noopener noreferrer"
            class="underline"
          >{{ source.name }}</a>
        </div>
      </div>
      <div v-if="proposal" class="space-y-2">
        <details v-for="edit in proposal.batch?.edits" :key="edit.name">
          <summary>{{ edit.name }} · {{ proposal.direction === 'undo' ? (edit.create ? 'Удалить файл' : edit.remove ? 'Восстановить файл' : 'Вернуть исходник') : edit.query }}</summary>
          <pre class="max-h-48 overflow-auto text-xs">{{ proposal.direction === 'undo' ? difference(edit.after, edit.before) : difference(edit.before, edit.after) }}</pre>
        </details>
        <p v-if="proposal.companion">Файл {{ proposal.companion.name }}</p>
        <p v-if="proposal.siblings !== undefined">{{ proposal.direction === 'undo' ? 'Удалить' : 'Добавить' }} ShortenSelection.vue и ai-actions.ts, изменить App.vue.</p>
        <p v-if="proposal.batch?.marker && proposal.direction !== 'undo'">Проверьте код компонента. Он выполнится вместе с примером и может обращаться к сети.</p>
        <p v-if="proposal.restart">Пример будет перезапущен. Введённые данные могут сброситься.</p>
        <p>Проверьте замену. Можно написать «Примени» или «Отмени».</p>
        <details v-if="!proposal.batch">
          <summary>Что изменится</summary>
          <pre class="max-h-48 overflow-auto text-xs">{{ proposal.direction === 'undo' ? difference((proposal.companion ?? proposal).after, (proposal.companion ?? proposal).before) : difference((proposal.companion ?? proposal).before, (proposal.companion ?? proposal).after) }}</pre>
        </details>
        <div class="flex flex-wrap gap-2">
          <B24Button label="Применить" size="sm" @click="accept()" />
          <B24Button label="Оставить свой код" size="sm" color="air-secondary-no-accent" @click="rejectProposal" />
        </div>
      </div>
      <div v-else-if="(undo && code === undo.after) || (redo && code === redo.before)" class="flex flex-wrap items-center gap-2">
        <B24Button
          v-if="undo && code === undo.after"
          label="Отменить"
          size="sm"
          color="air-secondary-no-accent"
          :disabled="busy || dictating"
          @click="apply(undo, 'undo')"
        />
        <B24Button
          v-if="redo && code === redo.before"
          label="Повторить"
          size="sm"
          color="air-secondary-no-accent"
          :disabled="busy || dictating"
          @click="apply(redo, 'redo')"
        />
        <p v-if="undo && code === undo.after && undo.targets?.length" class="w-full text-xs">
          Обновлено в коде · {{ undo.targets.join(', ') }}
        </p>
        <details v-if="undo && code === undo.after" class="min-w-0 w-full text-xs">
          <summary>Что изменилось</summary>
          <div v-for="edit in undo.batch?.edits" :key="edit.name">
            {{ edit.name }}
            <pre class="max-h-32 overflow-auto">{{ difference(edit.before, edit.after) }}</pre>
          </div>
          <pre v-if="!undo.batch" class="max-h-32 overflow-auto">{{ difference((undo.companion ?? undo).before, (undo.companion ?? undo).after) }}</pre>
        </details>
        <details v-if="undo && code === undo.after && past.length > 1" class="min-w-0 w-full text-xs">
          <summary>История правок · {{ past.length }}</summary>
          <ol class="max-h-32 overflow-auto list-decimal list-inside">
            <li v-for="(step, index) in past" :key="index" class="wrap-anywhere">
              <strong>{{ step.batch?.edits.map(edit => edit.name).join(', ') ?? step.companion?.name ?? (step.siblings !== undefined ? 'Проект' : 'App.vue') }}</strong>
              {{ step.task?.slice(0, 160) }}
            </li>
          </ol>
        </details>
      </div>
    </div>
    <p v-if="request || (status && status !== messages.at(-1)?.text)" role="status" class="text-xs text-description">
      {{ reviewing ? 'Проверяю UX и код…' : request ? 'Готовлю ответ…' : status }}
    </p>
    <p v-if="error" role="alert" class="text-sm text-error">
      {{ error }}
    </p>
    <p v-if="image" class="text-xs text-description">
      При отправке снимок получит DeepSeek Flash. Скройте личные данные и ключи.
    </p>
    <div v-if="image" class="flex items-center justify-between">
      <img class="max-h-20 max-w-1/2" :src="image" alt="Скриншот для отправки">
      <B24Button label="Убрать" size="sm" :disabled="busy || dictating" @click="image = ''" />
    </div>
    <p v-if="dictating" role="status" class="text-xs text-description">
      {{ isListening ? 'Говорите. Текст появится после паузы.' : 'Жду микрофон…' }}
    </p>
    <div v-if="candidate" class="flex flex-wrap items-center gap-1 text-xs">
      <span class="w-full wrap-anywhere">{{ candidate.label }}</span>
      <B24Button size="sm" data-play-pick label="Отмена" @click="resolveCandidate(false)" />
      <B24Button size="sm" label="Выбрать компонент" @click="resolveCandidate(true)" />
    </div>
    <div v-else-if="choices?.length && !proposal" class="flex min-w-0 items-center gap-1">
      <B24Select
        class="min-w-0 flex-1"
        size="sm"
        aria-label="Компонент для правки"
        :portal="false"
        :items="targetOptions"
        :model-value="String(selected?.offset ?? 'all')"
        :disabled="busy || dictating"
        @update:model-value="choose(String($event))"
      />
      <B24Button
        size="sm"
        data-play-pick
        label="Указать в примере"
        color="air-secondary-no-accent"
        :disabled="busy || dictating"
        @click="pick"
      />
    </div>
    <p v-if="selected?.repeated" role="status" class="text-xs">
      Правка затронет все экземпляры в цикле или слоте.
    </p>
    <p v-if="expired" class="text-xs" role="alert">
      Код изменился. Выберите компонент заново или
      <button type="button" class="underline" @click="choose('all')">
        снимите выбор
      </button>.
    </p>
    <B24ChatPrompt
      v-model="prompt"
      :autofocus="open && !returning"
      :rows="2"
      autoresize
      :maxrows="6"
      :status="request ? 'submitted' : 'ready'"
      :disabled="busy || dictating"
      maxlength="2000"
      aria-label="Запрос"
      :placeholder="proposal ? 'Примени или отмени' : readOnly ? 'Спросить без изменения кода' : 'Что собрать или изменить?'"
      class="w-full"
      size="sm"
      variant="outline"
      @paste="paste"
      @keydown="submitImage"
      @submit="send()"
    >
      <template #footer>
        <div class="flex w-full flex-wrap items-center gap-2">
          <B24Button
            v-if="vision && !readOnly"
            type="button"
            size="sm"
            color="air-tertiary"
            icon="i-bx24-actions-plus-30"
            label="Скриншот"
            aria-label="Прикрепить скриншот"
            title="PNG, JPEG или WebP до 10 МБ · Ctrl+V / ⌘V"
            :disabled="busy || dictating"
            @click="picker?.click()"
          />
          <B24Button
            type="button"
            size="sm"
            color="air-secondary-no-accent"
            class="me-auto max-sm:min-h-11"
            :disabled="busy || dictating || !!image || !!proposal"
            :aria-pressed="readOnly"
            :label="readOnly ? 'Спросить' : 'Изменить'"
            :title="readOnly ? 'Только ответ. Перейти к редактированию' : 'Правки применяются автоматически. Перейти к вопросам'"
            @click="readOnly = !readOnly"
          />
          <span v-if="prompt.length > 1500" class="text-xs text-description">{{ prompt.length }}/2000</span>
          <B24Button
            v-if="isAvailable"
            type="button"
            class="max-sm:min-h-11 max-sm:min-w-11"
            size="sm"
            :icon="dictating ? 'i-bx24-outline-stop-l' : 'i-bx24-outline-microphone-on'"
            :aria-label="dictating ? 'Стоп' : 'Диктовать'"
            :title="dictating ? 'Остановить диктовку' : 'Диктовать через сервис браузера'"
            :color="dictating ? 'air-secondary-alert' : 'air-tertiary'"
            :disabled="busy || !!proposal"
            @click="dictate"
          />
          <B24Button
            v-if="image && !prompt.trim() && !request"
            type="button"
            aria-label="Отправить снимок"
            icon="i-bx24-main-send"
            :disabled="blocked || dictating"
            @click="send()"
          />
          <B24ChatPromptSubmit
            v-else
            size="sm"
            class="max-sm:min-h-11 max-sm:min-w-11"
            :aria-label="request ? 'Остановить' : 'Отправить'"
            :status="request ? 'submitted' : 'ready'"
            :disabled="blocked || dictating"
            @stop="request?.abort()"
          />
        </div>
      </template>
    </B24ChatPrompt>
    <p v-if="types" class="text-xs text-description">
      Проверка всех .ts и script setup в браузере. Файлы остаются на устройстве.
    </p>
    <p v-else-if="scenario" class="text-xs text-description">
      Проверка на отдельной копии проекта в браузере. Открытая форма останется как есть.
    </p>
    <p v-else-if="operation !== undefined" class="text-xs text-description">
      {{ operation && operation.kind === 'component' ? 'AI получит описание после двоеточия. Удалите секреты и личные данные. Компонент подключится в конце App.vue после подтверждения.' : 'Операция с файлами выполняется в браузере.' }}
    </p>
    <p v-else-if="listFiles" class="text-xs text-description">
      Список файлов останется в браузере. Попробуйте «Создай Banner.vue: уведомление об успехе».
    </p>
    <p v-else-if="extraction !== undefined" class="text-xs text-description">
      Разделение проекта выполняется в браузере. Файлы не отправляются модели.
    </p>
    <p v-else-if="plan" class="text-xs text-description">
      {{ plan.length ? 'AI получит полный текст каждого файла отдельно с его заданием. Проверка секретов неполная. Удалите их и личные данные. Файлы — ' + plan.map(step => step.name).join(', ') : 'Для каждого файла нужна отдельная строка «В Имя.vue измени …».' }}
    </p>
    <p v-else-if="filePrefix && !namedFile" class="text-xs text-description">
      Укажите имя файла Vue без пути.
    </p>
    <p v-else class="text-xs text-description">
      <span v-if="otherFiles.length">Для правки напишите «В {{ otherFiles[0] }} измени …». Для нескольких файлов укажите каждый с новой строки. </span>
      AI получит запрос, {{ namedFile ?? 'App.vue' }}{{ image ? ' и снимок' : '' }}. Удалите секреты и личные данные.{{ isAvailable ? ' Диктовку обрабатывает браузер или его сервис.' : '' }}
    </p>
  </B24Sidebar>
  <input
    v-if="vision"
    ref="picker"
    type="file"
    hidden
    :accept="imageTypes.join(',')"
    @change="attach(picker?.files?.[0]); picker!.value = ''"
  >
</template>

<style>
.play-chat {
  border-inline-start: 2px solid;
  border-image: linear-gradient(90deg, #6e5bff, #3fa9ff, #7cffe4) 1;
}
</style>
