<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useClipboard, useEventListener } from '@vueuse/core'
import { useStore, File, compileFile } from '@vue/repl'
import { ru } from '@bxshefby/b24ui-nuxt/locale'
import { initialLayout, labels, type Key, parseLayout, revise, samples, serializeLayout, type Layout } from '../../../../docs/utils/liveForm'
import { needsOrderReview } from '../../../../docs/utils/liveIntent'
import PlayNotice from './PlayNotice.vue'
import CompanyForm from './CompanyForm.vue'
import source from './CompanyForm.vue?raw'

const store = useStore()
const board = ref<HTMLElement>()
const layout = shallowRef(initialLayout())
const past = shallowRef<Layout[]>([])
const prompt = ref('')
const status = ref('Выберите пример команды или опишите правку.')
const busy = ref(false)
const log = ref<{ task: string, reply: string }[]>([])
const conversation = ref<HTMLElement>()
const last = ref('')
const pending = shallowRef<AbortController>()
const audit = ref<string[]>([])
const showCode = ref(false)
type Step = { title: string, snapshot: Layout }
const proposal = shallowRef<{ before: Layout, next: Layout, steps: Step[] }>()
const preview = shallowRef<Layout>()
const progress = shallowRef<string[]>([])
const composer = ref<HTMLElement>()

let restoreComposer = false
function trackSubmitFocus() {
  if (composer.value?.querySelector('[data-command-submit]:focus')) restoreComposer = true
}

function mention(label: string) {
  const text = (prompt.value.trimEnd() + ' ' + label + ' ').trimStart()
  if (text.length > 500) {
    status.value = 'Сократите команду до 500 символов.'
    return
  }
  prompt.value = text
  nextTick(() => {
    const input = composer.value?.querySelector('textarea')
    input?.focus()
    input?.setSelectionRange(text.length, text.length)
  })
}

// Only replay independent field edits after validating the whole command.
// Never stage temporary view switches or multiple edits of the same field.
function describe(before: Layout, ops: string[]): Step[] {
  const actions: Record<string, string> = {
    add: 'Добавить', require: 'Обязательное поле', optional: 'Необязательное поле',
    main: 'В основные', extra: 'В дополнительные', before: 'Перед', after: 'После'
  }
  const seen = new Set<string>()
  const steps: Step[] = []
  let current = before
  for (const op of ops) {
    const [action, target, anchor] = op.split(' ') as [string, Key, Key?]
    if (!actions[action] || seen.has(target)) return []
    seen.add(target)
    const snapshot = revise(current, [op])
    if (serializeLayout(snapshot) !== serializeLayout(current)) {
      const title = anchor
        ? 'Порядок · ' + (action === 'before' ? [labels[target], labels[anchor]] : [labels[anchor], labels[target]]).join(' → ')
        : actions[action] + ' · ' + labels[target]
      steps.push({ title, snapshot })
    }
    current = snapshot
  }
  return steps
}
const hits = ref('')
useEventListener(window, 'hashchange', () => {
  try {
    const incoming = location.hash ? parseLayout(location.hash.slice(1)) : initialLayout()
    pending.value?.abort()
    preview.value = undefined
    progress.value = []
    proposal.value = undefined
    layout.value = incoming
    past.value = []
    audit.value = []
    hits.value = ''
    status.value = 'Схема из ссылки открыта.'
  } catch {
    history.replaceState(null, '', '#' + serializeLayout(layout.value))
    if (!proposal.value) status.value = 'Некорректная ссылка. Схема сохранена.'
  }
})
watch(showCode, () => {
  if (board.value) board.value.scrollTop = 0
})
const { copy, copied } = useClipboard()
const { copy: share, copied: shared } = useClipboard()
try {
  if (location.hash) layout.value = parseLayout(location.hash.slice(1))
} catch {
  status.value = 'Некорректная ссылка. Открыта исходная форма.'
}

// No user or provider code executes here. Export the exact reviewed component,
// replacing its single input with static data from the allowlisted layout.
function generate(value: Layout) {
  const marker = 'defineProps<{ layout: Layout, preview?: Layout }>()'
  if (!source.includes(marker)) throw new Error('Не удалось подготовить копию')
  return source.replace(marker, '{ layout: ' + JSON.stringify(value, null, 2) + ' as Layout, preview: undefined as Layout | undefined }')
}
const code = computed(() => generate(layout.value))
const editor = ref('')
watch(layout, async (value) => {
  history.replaceState(null, '', '#' + serializeLayout(value))
  editor.value = ''
  await store.setFiles({ 'src/App.vue': code.value }, 'src/App.vue')
  if (value === layout.value) editor.value = './?view=preview' + store.serialize()
}, { immediate: true })
onBeforeUnmount(() => pending.value?.abort())

function shareCurrent() {
  const url = new URL(window.location.href)
  url.hash = serializeLayout(layout.value)
  share(url.href)
}
function inspect() {
  const root = board.value!
  const fields = [...root.querySelectorAll<HTMLElement>('[data-field]')]
  const expanded = root.querySelector('[data-extra]')?.getAttribute('aria-expanded') === 'true'
  const expected = layout.value.fields.filter(f => !f.extra).concat(expanded ? layout.value.fields.filter(f => f.extra) : [])
  const issues: string[] = []
  if (expected.length !== fields.length || fields.some((el, i) => el.dataset.field !== expected[i]?.id || el.querySelector('input')?.required !== expected[i]?.required)) issues.push('Проверьте порядок и обязательность полей.')
  if (root.scrollWidth > root.clientWidth + 1) issues.push('Содержимое выходит за границы панели.')
  const inputs = root.querySelectorAll('input')
  let checked = 0
  for (const input of inputs) {
    const rect = input.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    const bounds = root.getBoundingClientRect()
    if (x < Math.max(0, bounds.left) || x >= Math.min(innerWidth, bounds.right)
      || y < Math.max(0, bounds.top) || y >= Math.min(innerHeight, bounds.bottom)) continue
    checked++
    if (document.elementFromPoint(x, y) !== input) {
      issues.push('Поле «' + input.getAttribute('aria-label') + '» перекрыто. Освободите место над полем.')
      break
    }
  }
  hits.value = 'Проверено центров полей в видимой области: ' + checked + ' из ' + inputs.length + '.'
  return issues
}

async function commit(next: Layout, undo = false, steps: Step[] = []) {
  const before = layout.value
  if (serializeLayout(next) === serializeLayout(before)) return 'Форма уже в этом состоянии.'
  const draft = { ...store, errors: [] }
  const errors = await compileFile(draft, new File('src/App.vue', generate(next)))
  if (errors.length || draft.errors.length || before !== layout.value || pending.value?.signal.aborted) throw new Error('Не удалось проверить код')
  showCode.value = false
  const animate = steps.length <= 5 && !matchMedia('(prefers-reduced-motion: reduce)').matches
  for (const step of steps) {
    progress.value = [...progress.value, step.title]
    if (animate && step !== steps.at(-1)) {
      preview.value = step.snapshot
      await new Promise(resolve => setTimeout(resolve, 550))
      pending.value?.signal.throwIfAborted()
      if (layout.value !== before || !board.value) throw new Error('Форма изменилась')
    }
  }
  preview.value = undefined
  trackSubmitFocus()
  pending.value = undefined
  const scroll = board.value!.scrollTop
  layout.value = next
  await nextTick()
  board.value!.scrollTop = scroll
  if (undo) past.value = past.value.slice(0, -1)
  else past.value = [...past.value.slice(-19), before]
  // Inspect settled geometry. A leaving field can still occupy the same spot.
  // Vue installs CSS transitions on the second animation frame.
  if (board.value?.querySelector('.crm-leave-active, .crm-enter-active')) {
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 250)
      requestAnimationFrame(() => requestAnimationFrame(() => {
        clearTimeout(timer)
        resolve()
      }))
    })
  }
  if (!board.value || layout.value !== next) return 'Схема изменилась, проверьте текущую форму.'
  await Promise.allSettled(board.value!.getAnimations({ subtree: true }).filter(animation =>
    Number(animation.effect?.getComputedTiming().endTime) <= 800
  ).map(animation => animation.finished))
  if (!board.value || layout.value !== next) return 'Схема изменилась, проверьте текущую форму.'
  audit.value = inspect()
  const changes = next.fields.filter((f, i) => JSON.stringify(before.fields[i]) !== JSON.stringify(f)).map(f => f.label)
  return (undo ? 'Отменил последнюю правку.' : steps.length ? 'Готово.' : 'Обновил ' + (changes.join(', ') || 'вид примера') + '.') + (audit.value.length ? ' Проверьте замечания.' : ' Порядок и обязательность видимых полей проверены.')
}

async function run(text: string) {
  const task = text.trim()
  if (!task || busy.value) return
  const offered = proposal.value
  proposal.value = undefined
  hits.value = ''
  progress.value = []
  busy.value = true
  prompt.value = ''
  if (last.value) log.value = [...log.value.slice(-7), { task: last.value, reply: status.value }]
  last.value = task
  if (conversation.value) conversation.value.scrollTop = 0
  audit.value = []
  const before = layout.value
  const controller = new AbortController()
  pending.value = controller
  try {
    if (offered && offered.before === before && /^(?:да|примени|делай|согласен)[.!]?$/i.test(task)) {
      status.value = await commit(offered.next, false, offered.steps)
    } else if (offered && /^(?:нет|отмени|отмена)$/i.test(task)) {
      status.value = 'Предложение снято.'
    } else if (/^(?:отмени(?:ть)?|верни как было|назад)[.!]?$/i.test(task)) {
      status.value = past.value.length ? await commit(past.value.at(-1)!, true) : 'Нет правок для отмены.'
    } else if (/^(?:проверь(?: форму)?|аудит|что улучшить|покажи ошибки)[.!?]?$/i.test(task)) {
      audit.value = inspect()
      status.value = audit.value.length ? 'Результат проверки' : 'Видимые поля на месте. Проверены порядок, обязательность, ширина. Ввод и клавиатуру проверьте отдельно.'
    } else {
      let ops = samples.find(s => s.text.toLowerCase() === task.toLowerCase())?.ops
      const local = !!ops
      if (!ops) {
        const response = await fetch('../api/ai/play', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ liveForm: serializeLayout(before), prompt: task }),
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(35000)])
        })
        if (response.status === 429) {
          status.value = 'Лимит запросов. Попробуйте позже или выберите готовую команду.'
          return
        }
        if (!response.ok) throw new Error('Нет ответа')
        ops = (await response.json()).ops
      }
      controller.signal.throwIfAborted()
      if (before !== layout.value) throw new Error('Контекст изменился')
      if (!ops?.length) {
        status.value = 'Уточните поле и действие. Удаление и произвольный код доступны в копии.'
        return
      }
      const next = revise(before, ops)
      const steps = describe(before, ops)
      const uncertain = /(?:^|\s)(?:не|без|или|кроме|удали|убери|и|а|затем|потом|после этого|также|ещё|еще)\s|[,;]|^(?:как|почему|что|зачем|можно ли) /i.test(task)
        || (task.endsWith('?') && !/^можешь /i.test(task))
        || (before.fields.some(f => f.id === 'mobile') && /телефон/i.test(task))
      if (!local && (ops.length > 1 || uncertain || needsOrderReview(before, task, ops))) {
        proposal.value = { before, next, steps }
        const fields = [...next.fields].sort((a, b) => Number(a.extra) - Number(b.extra)).map(f => f.label + (f.required ? ' *' : '') + (f.extra ? ' (доп.)' : ''))
        status.value = 'Предлагаю такой порядок (* — обязательное поле): ' + fields.join(', ')
          + '. Панель ' + (next.wide ? 'широкая' : 'обычная') + ', список ' + (next.list ? next.filter ? 'с поиском' : 'без поиска' : 'скрыт')
          + ', промо ' + (next.promo ? 'включено' : 'выключено') + '. Напишите «да» или уточните запрос.'
        return
      }
      status.value = await commit(next, false, steps)
    }
  } catch {
    preview.value = undefined
    progress.value = []
    status.value = controller.signal.aborted ? 'Запрос остановлен.' : 'Не удалось применить команду. Попробуйте пример ниже.'
  } finally {
    trackSubmitFocus()
    pending.value = undefined
    busy.value = false
    await nextTick()
    if (restoreComposer && document.activeElement === document.body) composer.value?.querySelector('textarea')?.focus()
    restoreComposer = false
  }
}
</script>

<template>
  <B24App :locale="ru">
    <div class="studio flex h-dvh flex-col">
      <PlayNotice />
      <header class="flex flex-wrap items-center gap-2 border-b border-default p-3">
        <a href="./" target="_blank" rel="noopener" class="font-semibold">B24 UI / Play</a>
        <span class="mr-auto text-sm text-description">Живая форма</span>
        <B24Button :disabled="busy" size="sm" color="air-secondary-no-accent" :label="shared ? 'Ссылка скопирована' : 'Поделиться'" @click="shareCurrent()" />
        <B24Button :disabled="busy" size="sm" color="air-secondary-no-accent" :label="showCode ? 'Форма' : 'Код'" @click="showCode = !showCode" />
        <B24Button :disabled="busy" size="sm" :label="copied ? 'Скопировано' : 'Копировать код'" @click="copy(code)" />
      </header>
      <main class="flex min-h-0 flex-1 flex-col lg:flex-row">
        <section ref="board" class="min-h-0 min-w-0 flex-1 overflow-auto p-3 sm:p-6" aria-label="Пример компании">
          <div v-if="showCode" class="mb-6">
            <a v-if="editor" :href="editor" target="_blank" rel="noopener" class="underline">Открыть копию в редакторе без данных</a>
            <pre class="mt-3 overflow-auto text-sm">{{ code }}</pre>
          </div>
          <CompanyForm :layout="layout" :preview="preview">
            <template #action="{ label }">
              <button
                type="button"
                class="min-h-6 px-2 text-xs hover:underline"
                :aria-label="'В чат · ' + label"
                :disabled="busy"
                @click="mention(label)"
              >
                В чат
              </button>
            </template>
          </CompanyForm>
        </section>
        <aside ref="composer" class="flex h-[43dvh] shrink-0 flex-col overflow-y-auto lg:h-auto gap-3 border-t border-default p-3 lg:max-h-none lg:w-96 lg:border-t-0 lg:border-l lg:p-5">
          <div class="flex items-center gap-2">
            <strong class="mr-auto">Помощник</strong>
            <B24Button label="Проверить" size="sm" :disabled="busy" color="air-secondary-no-accent" @click="run('Проверь')" />
            <B24Button label="Отменить" size="sm" :disabled="busy || (!past.length && !proposal)" color="air-secondary-no-accent" @click="run('Отмени')" />
          </div>
          <div ref="conversation" class="min-h-16 flex-auto overflow-y-auto text-sm wrap-anywhere">
            <p v-if="last" class="bubble mb-2 rounded-xl p-3">{{ last }}</p>
            <ol aria-label="Изменения формы" aria-live="polite" class="space-y-1" :class="{ 'mb-2': progress.length }">
              <li v-for="item in progress" :key="item"><span aria-hidden="true">✓ </span>{{ item }}</li>
            </ol>
            <p role="status">{{ busy ? 'Проверяю команду…' : status }}</p>
            <p v-if="hits" class="mt-1 text-xs text-description">{{ hits }}</p>
            <B24Button v-if="proposal" label="Применить" size="sm" @click="run('Да')" />
            <p v-for="message in audit" :key="message">{{ message }}</p>
            <details v-if="log.length" class="mt-3">
              <summary>Предыдущие команды</summary>
              <div v-for="(entry, index) in log" :key="index" class="mt-2">
                <p class="font-medium">{{ entry.task }}</p>
                <p>{{ entry.reply }}</p>
              </div>
            </details>
            <div class="mt-3 flex flex-wrap gap-2">
              <button
                v-for="sample in samples"
                :key="sample.text"
                type="button"
                class="rounded-xl border border-default px-3 py-2 text-left hover:underline"
                :disabled="busy"
                @click="run(sample.text)"
              >
                {{ sample.text }}
              </button>
            </div>
          </div>
          <B24ChatPrompt
            v-model="prompt"
            class="shrink-0"
            :rows="2"
            :disabled="busy"
            maxlength="500"
            aria-label="Команда"
            placeholder="Например, добавь ИНН после названия"
            @submit="run(prompt)"
          >
            <template #footer>
              <span class="mr-auto text-xs text-description">Команда и схема передаются AI-провайдеру. Ввод в полях остаётся здесь.</span>
              <B24ChatPromptSubmit data-command-submit :status="busy && pending ? 'submitted' : 'ready'" :disabled="busy ? !pending : !prompt.trim()" :aria-label="busy ? pending ? 'Остановить' : 'Проверка формы' : 'Отправить'" @stop="pending?.abort()" />
            </template>
          </B24ChatPrompt>
        </aside>
      </main>
    </div>
  </B24App>
</template>

<style scoped>
.studio { background: linear-gradient(130deg, color-mix(in srgb, var(--ui-color-accent-main-primary) 12%, transparent), transparent 75%); }
.bubble { background: color-mix(in srgb, var(--ui-color-accent-main-primary) 12%, transparent); }
aside, header { background: var(--ui-color-bg-content-primary); }
</style>
