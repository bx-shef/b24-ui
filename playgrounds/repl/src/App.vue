<!-- eslint-disable no-useless-escape -->
<script setup lang="ts">
import { checkImportMap, checkProject } from './playProject'
import { type Batch, batchFiles } from './playBatch'
import PlayProjectFiles from './components/PlayProjectFiles.vue'
import { exportDocument } from './projectDocument'
import { playDependencies } from './playDependencies'
import dealsSource from './deals.vue.txt?raw'
import { writePlayLink } from './playLink'
import PlayDevRequest from './components/PlayDevRequest.vue'
import { ref, useTemplateRef, computed, watchEffect } from 'vue'
import { File, compileFile, Repl, useStore, useVueImportMap } from '@vue/repl'
import { useClipboard, useMediaQuery } from '@vueuse/core'
import CodeMirror from '@vue/repl/codemirror-editor'
import cornflowerUrl from '../../../docs/public/favicon.svg?url'
import { ru } from '@bxshefby/b24ui-nuxt/locale'
import { publicComposables } from '../../../src/imports'

// const colorMode = useColorMode()
// const theme = computed(() => colorMode.preference === 'dark' ? 'dark' : 'light')

const {
  importMap: vueImportMap,
  vueVersion
} = useVueImportMap({
  runtimeDev: 'https://esm.sh/vue@3/dist/vue.esm-browser.js',
  runtimeProd: 'https://esm.sh/vue@3/dist/vue.esm-browser.prod.js',
  serverRenderer: 'https://esm.sh/@vue/server-renderer@3/dist/server-renderer.esm-browser.js'
})

const builtinImportMap = computed(() => ({
  imports: {
    ...vueImportMap.value.imports,
    ...playDependencies
  }
}))

const props = defineProps<{ initialState: string }>()
const store = useStore(
  {
    sfcOptions: ref({ script: { inlineTemplate: false } }),
    builtinImportMap,
    vueVersion,
    showOutput: ref(new URLSearchParams(location.search).get('view') === 'preview'),
    outputMode: ref('preview')
  },
  props.initialState
)

const defaultCode = `<script setup lang="ts">
import { z } from 'zod'
import { reactive } from 'vue'

const months = Array.from({ length: 12 }, (_, i) => ({
  label: String(i + 1).padStart(2, '0'),
  value: String(i + 1).padStart(2, '0')
}))

const currentYear = new Date().getFullYear()
const years = Array.from({ length: 10 }, (_, i) => ({
  label: String(currentYear + i),
  value: String(currentYear + i)
}))

const schema = z.object({
  name: z.string({ error: 'Укажите имя' }).nonempty('Укажите имя'),
  cardNumber: z
    .string({ error: 'Укажите номер карты' })
    .nonempty('Укажите номер карты')
    .regex(/^[\\d\\s]{16,19}$/, 'Введите корректный 16-значный номер карты'),
  cvv: z
    .string({ error: 'Укажите CVV' })
    .nonempty('Укажите CVV')
    .regex(/^\\d{3,4}$/, 'Введите корректный CVV'),
  month: z.string({ error: 'Укажите месяц' }).nonempty('Выберите месяц'),
  year: z.string({ error: 'Укажите год' }).nonempty('Выберите год'),
  sameAsShipping: z.boolean().default(true),
  comments: z.string().optional()
})

type Schema = z.output<typeof schema>

const state = reactive<Partial<Schema>>({
  name: undefined,
  cardNumber: undefined,
  cvv: undefined,
  month: undefined,
  year: undefined,
  sameAsShipping: true,
  comments: undefined
})
<\/script>

<template>
  <div class="min-h-screen p-4 sm:p-6 lg:p-8 flex flex-col justify-center">
    <B24Card class="max-w-md mx-auto" variant="tinted-no-accent">
      <B24Form :schema="schema" :state="state" class="space-y-6">
        <B24PageCard title="Способ оплаты" description="Все платежи защищены и зашифрованы" variant="tinted-warning" />

        <B24FormField name="name" label="Имя" required>
          <B24Input v-model="state.name" placeholder="Иван Иванов" class="w-full" />
        </B24FormField>

        <div class="grid grid-cols-3 gap-4">
          <B24FormField name="cardNumber" label="Номер карты" help="Введите 16 цифр номера." required class="col-span-2">
            <B24Input v-model="state.cardNumber" placeholder="1234 5678 9012 3456" class="w-full" />
          </B24FormField>

          <B24FormField name="cvv" label="CVV" required>
            <B24Input v-model="state.cvv" placeholder="123" class="w-full" />
          </B24FormField>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <B24FormField name="month" label="Месяц" required>
            <B24Select v-model="state.month" :items="months" placeholder="ММ" value-key="value" class="w-full" />
          </B24FormField>

          <B24FormField name="year" label="Год" required>
            <B24Select v-model="state.year" :items="years" placeholder="ГГГГ" value-key="value" class="w-full" />
          </B24FormField>
        </div>

        <B24Separator />

        <B24PageCard title="Адрес для счёта" description="Адрес, привязанный к способу оплаты" variant="filled-copilot" />

        <B24FormField name="sameAsShipping">
          <B24Checkbox v-model="state.sameAsShipping" label="Совпадает с адресом доставки" />
        </B24FormField>

        <B24Separator />

        <B24FormField name="comments" label="Комментарий">
          <B24Textarea v-model="state.comments" placeholder="Добавьте комментарий, если нужно" :rows="3" class="w-full" />
        </B24FormField>

        <div class="flex gap-3">
          <B24Button type="submit" label="Отправить" color="air-primary" />
          <B24Button type="button" label="Отмена" color="air-secondary-no-accent" />
        </div>
      </B24Form>
    </B24Card>
  </div>
</template>`

const fileTools = new URLSearchParams(location.search).get('files') === '1'
const hasInitialHash = !!props.initialState

if (!hasInitialHash) {
  void store.setFiles({ 'src/App.vue': defaultCode }, 'src/App.vue')
}

const hasChanged = ref(hasInitialHash)

const singleFile = computed(() => Object.keys(store.getFiles()).every(name => ['App.vue', 'tsconfig.json', 'import-map.json'].includes(name)))
const currentHash = ref('')
const shareError = ref(false)
const unsavedTab = ref(false)
const copied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout>
watchEffect(() => {
  const files = store.getFiles()
  const isDefault = !hasInitialHash && singleFile.value && files['App.vue']?.trimEnd() === defaultCode.trimEnd()
  copied.value = false
  shareError.value = false
  unsavedTab.value = false
  currentHash.value = ''
  hasChanged.value = false
  if (isDefault) {
    if (location.hash) history.replaceState({}, '', location.pathname + location.search)
    return
  }
  try {
    checkImportMap(store.getImportMap(), builtinImportMap.value.imports)
    delete files['tsconfig.json']
    delete files['import-map.json']
    const hash = writePlayLink(files)
    if (location.hash !== hash) history.replaceState({}, '', hash)
    currentHash.value = hash
    hasChanged.value = true
  } catch {
    // Leave the last working address intact while the draft cannot be shared.
    shareError.value = true
  }
})

const { copy: copyProject, copied: projectCopied } = useClipboard()
const projectFiles = computed(() => Object.fromEntries(Object.entries(store.getFiles()).filter(([name]) => /\.(?:vue|ts)$/.test(name))))
const dealsLink = '?view=preview' + writePlayLink({ 'App.vue': dealsSource })
const linked = computed(() => Object.keys(projectFiles.value).length > 1)
const { copy: copyCode, copied: codeCopied } = useClipboard()
const compact = useMediaQuery('(max-width: 720px)')
const repl = useTemplateRef<InstanceType<typeof Repl>>('repl')
function editorSaved() {
  return repl.value?.getEditorInstance<'codemirror'>()?.getValue() === store.activeFile.code.replace(/\r\n/g, '\n')
}

async function commitBatch(batch: Batch, undo: boolean) {
  function check() {
    if (!editorSaved()) throw new Error('Дождитесь проверки и сохраните изменения в редакторе.')
    checkImportMap(store.getImportMap(), builtinImportMap.value.imports)
    return batchFiles(projectFiles.value, batch, undo)
  }
  const next = check()
  const files = { ...store.files }
  for (const edit of batch.edits) {
    const path = 'src/' + edit.name
    if (Object.hasOwn(files, path) !== (undo ? !edit.remove : !edit.create)) throw new Error('Состав проекта изменился.')
    if (undo ? edit.create : edit.remove) Reflect.deleteProperty(files, path)
    else files[path] = new File(path, next[edit.name]!)
  }
  const original = JSON.stringify(store.getFiles())
  checkProject(store.compiler, Object.fromEntries(Object.entries(files).filter(([path]) => path.startsWith('src/')).map(([path, file]) => [path.slice(4), file.code])))
  const fs = {
    fileExists: (path: string) => Object.hasOwn(files, path.replace(/^\//, '')),
    readFile: (path: string) => files[path.replace(/^\//, '')]?.code
  }
  const sfcOptions = { ...store.sfcOptions, script: { ...store.sfcOptions.script, fs } }
  const draft = { ...store, files, sfcOptions, errors: [] }
  for (const [name, file] of Object.entries(files)) {
    if (!name.startsWith('src/')) continue
    const target = files[name] !== store.files[name] ? file : new File(name, file.code)
    const errors = await compileFile(draft, target)
    if (errors.length || draft.errors.length) throw new Error('Ошибка компиляции ' + name + '. Проект не изменён.')
  }
  check()
  if (JSON.stringify(store.getFiles()) !== original) throw new Error('Состав проекта изменился. Правка отменена.')
  if (!Object.hasOwn(files, store.activeFile.filename)) store.setActive(store.mainFile)
  store.files = files
  store.showOutput = false
}

function guardTab(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('.file-selector .file') && !editorSaved()) {
    event.stopPropagation()
    unsavedTab.value = true
  }
}

function guardRename(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('.file-selector')) event.stopPropagation()
}

function editFile(name: string) {
  if (!editorSaved() || !Object.hasOwn(store.files, 'src/' + name)) return false
  store.setActive('src/' + name)
  store.showOutput = false
  return true
}

function serializeProject() {
  if (!editorSaved()) return
  checkImportMap(store.getImportMap(), builtinImportMap.value.imports)
  const files = store.getFiles()
  delete files['tsconfig.json']
  delete files['import-map.json']
  return exportDocument(store.compiler, files)
}

async function share() {
  try {
    const hash = currentHash.value
    if (!hash || location.hash !== hash) throw new Error('Адрес изменился.')
    await navigator.clipboard.writeText(location.href)
    if (hash !== currentHash.value) return
    shareError.value = false
    copied.value = true
    clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => {
      copied.value = false
    }, 1500)
  } catch {
    copied.value = false
    shareError.value = true
  }
}

// Mirror the auto-imports available in a real b24ui app so REPL code can call
// these composables without importing them.
const composables = Object.values(publicComposables).flat()

// Sandboxed previews have no origin storage. Keep UI preferences in the iframe only.
function initPreviewStorage() {
  for (const key of ['localStorage', 'sessionStorage']) {
    const values = new Map<string, string>()
    Object.defineProperty(window, key, {
      value: {
        get length() { return values.size },
        key: (index: number) => [...values.keys()][index] ?? null,
        getItem: (name: string) => values.get(String(name)) ?? null,
        setItem: (name: string, value: string) => { values.set(String(name), String(value)) },
        removeItem: (name: string) => { values.delete(String(name)) },
        clear: () => values.clear()
      }
    })
  }
}

const previewOptions = {
  headHTML: [
    `<script>(${initPreviewStorage.toString()})()<\/script>`,
    '<script>window.__VUE_PROD_DEVTOOLS__=false<\/script>',
    '<link crossorigin="anonymous" rel="stylesheet" href="./bitrix24-b24ui.css">',
    '<script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"><\/script>',
    '<style type="text/tailwindcss">@layer base { .light, :root { --air-theme-bg-color: #ffffff; } .dark { --air-theme-bg-color: #000000; } }</style>',
    '<style>#app { isolation: isolate; box-sizing: border-box; padding: clamp(12px, 2vw, 16px); }</style>'
  ].join(''),
  customCode: {
    importCode: `import b24Ui, { ${composables.join(', ')} } from '@bitrix24/b24ui-builtin'\nimport { h, Suspense } from 'vue'\n${composables.map(name => `window.${name} = ${name}`).join('\n')}`,
    useCode: `app.use(b24Ui, { router: (event, context) => { if (context.external && context.href) { if (context.target === '_blank') window.open(context.href, '_blank'); else window.location.href = context.href; } else { console.log('Internal navigation disabled', context); } } })\napp.component('Placeholder', { template: '<div class="relative overflow-hidden rounded-sm border border-dashed border-accented opacity-75 px-4 flex items-center justify-center"><svg class="absolute inset-0 h-full w-full stroke-(--ui-color-divider-vibrant-accent-more)" fill="none"><defs><pattern id="placeholder-pattern" x="0" y="0" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M-3 13 15-5M-5 5l18-18M-1 21 17 3" /></pattern></defs><rect stroke="none" fill="url(#placeholder-pattern)" width="100%" height="100%" /></svg><slot /></div>' })\nconst _Root = app._component\nconst _B24App = app.component('B24App')\nconst _origMount = app.mount\napp.mount = function(el) {\n  const wrapper = _createApp({ render() { return h(_B24App, null, { default: () => h(Suspense, null, { default: () => h(_Root) }) }) } })\n  Object.assign(wrapper._context.components, app._context.components)\n  Object.assign(wrapper._context.directives, app._context.directives)\n  Object.assign(wrapper._context.provides, app._context.provides)\n  document.documentElement.removeAttribute('data-play-error')\n  wrapper.config.errorHandler = e => { document.documentElement.setAttribute('data-play-error', ''); console.error(e) }\n  wrapper.mount(el)\n  window.__app__ = wrapper\n}`
  }
}
</script>

<template>
  <B24App :locale="ru">
    <div class="flex h-dvh">
      <div class="min-w-0 flex flex-1 flex-col">
        <div v-if="unsavedTab" role="alert" class="flex items-center justify-center gap-2 p-2 text-sm">
          Сохраните изменения перед переходом к другому файлу.
          <B24Button size="sm" label="Закрыть" @click="unsavedTab = false" />
        </div>
        <div v-else-if="shareError" role="alert" class="flex items-center justify-center gap-2 p-2 text-sm">
          {{ currentHash ? 'Не удалось скопировать ссылку. Проверьте доступ к буферу обмена.' : 'Адрес не отражает правки. Проверьте синтаксис, размер и импорты во всех файлах. Скопируйте исходники.' }}
          <B24Button size="sm" label="Закрыть" @click="shareError = false" />
        </div>
        <B24Header title="Песочница B24 UI" :toggle="false" :b24ui="{ container: 'max-w-full', right: 'gap-1' }">
          <template #left>
            <a href="../" target="_blank" rel="noopener" aria-label="Документация B24 UI" class="inline-flex size-11 items-center justify-center rounded-md">
              <img :src="cornflowerUrl" alt="" width="32" height="32">
            </a>
          </template>

          <template #right>
            <PlayProjectFiles
              v-if="fileTools"
              :files="projectFiles"
              :active="store.activeFile.filename.slice(4)"
              :serialize="serializeProject"
              :commit="commitBatch"
              :edit-file="editFile"
            />
            <B24Tooltip :text="copied ? 'Ссылка скопирована' : 'Поделиться ссылкой'" :disabled="!hasChanged">
              <B24Button
                aria-label="Поделиться ссылкой"
                color="air-tertiary-no-accent"
                :icon="copied ? 'i-bx24-outline-circle-check' : 'i-bx24-outline-share'"
                :disabled="!hasChanged"
                size="sm"
                @click="share"
              />
            </B24Tooltip>

            <B24ColorModeButton />

            <B24Tooltip text="Открыть на GitHub">
              <B24Button
                aria-label="Bitrix24 UI на GitHub"
                color="air-tertiary-no-accent"
                to="https://github.com/bx-shef/b24-ui"
                target="_blank"
                icon="i-bx24-social-github"
                size="sm"
                :b24ui="{ baseLine: '[--ui-btn-icon-size:16px]' }"
              />
            </B24Tooltip>
          </template>
        </B24Header>

        <div class="relative flex flex-1 min-h-0" @dblclick.capture="guardRename" @click.capture="guardTab">
          <Repl
            ref="repl"
            :store="store"
            :editor="CodeMirror"
            :editor-options="{ showErrorText: 'Показать ошибку', autoSaveText: 'Автосохранение' }"
            :split-pane-options="{ codeTogglerText: '< Код', outputTogglerText: 'Результат >' }"
            :show-compile-output="false"
            :show-ts-config="false"
            :show-import-map="false"
            :clear-console="false"
            :preview-options="previewOptions"
            class="min-w-0 flex-1"
          />
        </div>
        <footer class="flex shrink-0 items-center overflow-x-auto max-sm:flex-wrap *:shrink-0 gap-1 border-t border-default px-2 pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))]">
          <B24Button
            v-if="compact"
            class="min-h-11"
            size="sm"
            :label="store.showOutput ? 'Код' : 'Результат'"
            @click="store.showOutput = !store.showOutput"
          />
          <B24Button
            size="sm"
            color="air-secondary-no-accent"
            class="max-sm:min-h-11 max-sm:min-w-11"
            :aria-label="codeCopied ? 'Скопировано' : store.activeFile.filename === store.mainFile ? 'Копировать код' : 'Копировать ' + store.activeFile.filename"
            :label="compact ? undefined : codeCopied ? 'Скопировано' : 'Копировать код'"
            :icon="compact ? codeCopied ? 'i-bx24-outline-circle-check' : 'i-bx24-outline-copy' : undefined"
            @click="copyCode(store.activeFile.code)"
          />
          <B24Button
            v-if="linked"
            size="sm"
            class="max-sm:min-h-11"
            color="air-secondary-no-accent"
            :label="compact ? undefined : projectCopied ? 'Скопировано' : 'Копировать проект'"
            :icon="compact ? projectCopied ? 'i-bx24-outline-circle-check' : 'i-bx24-outline-folder' : undefined"
            title="Копировать все файлы .vue и .ts как JSON"
            aria-label="Копировать все файлы .vue и .ts как JSON"
            @click="copyProject(JSON.stringify(projectFiles, null, 2))"
          />
          <B24Button
            size="sm"
            color="air-secondary-no-accent"
            class="max-sm:min-h-11"
            label="Пример фильтра сделок"
            title="Открыть в новой вкладке"
            :b24ui="{ labelInner: 'max-sm:max-w-28 max-sm:text-center max-sm:whitespace-normal max-sm:leading-tight' }"
            :to="dealsLink"
            target="_blank"
            rel="noopener noreferrer"
            external
          />
          <PlayDevRequest :compact="compact" :icon-only="compact" />
        </footer>
      </div>
    </div>
  </B24App>
</template>

<style>
.iframe-container,
.iframe-container iframe {
  background-color: var(--ui-color-bg-content-primary) !important;
}

.vue-repl,
.dark .vue-repl {
  --bg: var(--ui-color-bg-content-primary);
  --bg-soft: var(--ui-color-divider-less);
  --border: var(--ui-color-divider-default);
  --text-light: var(--ui-color-design-plain-na-content-secondary);
  --color-branding: var(--ui-color-accent-main-primary);
  --color-branding-dark: var(--ui-color-accent-main-primary);

  & .file-selector {
    padding-inline: calc(var(--spacing) * 4);

    @media (width >= 40rem) {
      padding-inline: calc(var(--spacing) * 6);
    }

    @media (width >= 64rem) {
      padding-inline: calc(var(--spacing) * 8);
    }
  }

  & .split-pane .toggler,
  & .file-selector .remove,
  & .add,
  & .import-map-wrapper,
  & .tab-buttons {
    display: none;
  }

  & .output-container {
    height: 100%;
  }
}

.CodeMirror,
.dark .CodeMirror {
  --base: var(--b24ui-typography-label-color);
  --comment: var(--ui-color-base-60);
  --selected-bg: var(--ui-color-accent-soft-element-blue);
  --selected-bg-non-focus: var(--ui-color-accent-soft-element-blue);
}
</style>
