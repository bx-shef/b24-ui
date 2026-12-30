<script setup lang="ts">
// «Начать с шаблона» (bx-shef/b24-ui#254): пути запуска и задача агенту из записи каталога.
// Текст строит общий генератор docs/shared/templateStart.ts — тот же, что у /vibecoding/ и MCP.
// В сервисы ничего не отправляется: человек копирует текст и сам открывает официальную точку входа.
import { START_PATHS, findStartPath, templateCommands, templateTask, vibecodingTemplateUrl } from '../../../shared/templateStart'
import type { StartPathId } from '../../../shared/templateStart'
import type { TemplateRecord } from '../../../shared/templates'

const props = defineProps<{
  template: TemplateRecord & { id: string, title: string, framework: string }
}>()

const open = ref(false)
const pathId = ref<StartPathId>('vibecode')
const path = computed(() => findStartPath(pathId.value) ?? START_PATHS[0]!)

const commands = computed(() => templateCommands(props.template))
const commandsText = computed(() => commands.value.join('\n'))
const task = computed(() => templateTask(props.template, { path: pathId.value }))

const frameworkName = computed(() => props.template.framework === 'vue' ? 'Vue' : 'Nuxt')
const vibecodingUrl = computed(() => vibecodingTemplateUrl(props.template.id))

const pathItems = computed(() => START_PATHS
  .filter(item => !item.clone || commands.value.length)
  .map(item => ({ value: item.id, label: item.label, description: item.description })))

type CopyKind = 'task' | 'commands'
const status = ref<{ kind: CopyKind, ok: boolean } | null>(null)
const taskField = ref<HTMLTextAreaElement | null>(null)
const commandsField = ref<HTMLTextAreaElement | null>(null)

watch([pathId, open], () => {
  status.value = null
})

let resetTimer: ReturnType<typeof setTimeout> | undefined

/**
 * Копирование. Нет Clipboard API, нет разрешения или браузер отказал — текст выделяется в поле,
 * и человек копирует его сам (Ctrl+C или ⌘C). Поле с текстом видно всегда.
 */
async function copy(kind: CopyKind) {
  const text = kind === 'task' ? task.value : commandsText.value
  clearTimeout(resetTimer)
  try {
    if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable')
    await navigator.clipboard.writeText(text)
    status.value = { kind, ok: true }
    resetTimer = setTimeout(() => {
      if (status.value?.ok) status.value = null
    }, 4000)
  } catch {
    status.value = { kind, ok: false }
    await nextTick()
    const field = kind === 'task' ? taskField.value : commandsField.value
    field?.focus()
    field?.select()
  }
}

const STATUS_TEXT: Record<CopyKind, Record<'ok' | 'fallback', string>> = {
  task: {
    ok: 'Задача скопирована в буфер обмена.',
    fallback: 'Буфер обмена недоступен. Текст задачи выделен в поле «Задача агенту» — нажмите Ctrl+C (⌘C на Mac).'
  },
  commands: {
    ok: 'Команды скопированы в буфер обмена.',
    fallback: 'Буфер обмена недоступен. Команды выделены в поле «Команды» — нажмите Ctrl+C (⌘C на Mac).'
  }
}

const statusText = computed(() => status.value ? STATUS_TEXT[status.value.kind][status.value.ok ? 'ok' : 'fallback'] : '')

const primaryKind = computed<CopyKind>(() => path.value.copy === 'commands' && commands.value.length ? 'commands' : 'task')
</script>

<template>
  <B24Modal
    v-model:open="open"
    :title="`Начать с шаблона «${template.title}» (${frameworkName})`"
    description="Выберите, где запускать. Задача агенту собирается из каталога: репозиторий, ветка main, README и правила шаблона. В сервис ничего не отправляется — вы копируете текст и открываете его сами."
    scrollable
    :b24ui="{ content: 'sm:max-w-3xl' }"
  >
    <B24Button
      label="Начать с шаблона"
      color="air-primary"
      icon="i-bx24-outline-rocket"
      data-action="template-start"
      :data-template="template.id"
    />

    <template #body>
      <div class="flex flex-col gap-5" data-template-start :data-path="pathId">
        <B24RadioGroup
          v-model="pathId"
          :items="pathItems"
          legend="Где запускать"
          variant="card"
          orientation="vertical"
          color="air-primary"
          size="sm"
        />

        <section class="flex flex-col gap-3" aria-labelledby="template-start-steps">
          <h3 id="template-start-steps" class="mb-0 text-base font-semibold text-label">
            {{ path.label }}: что сделать
          </h3>
          <div v-if="pathId === 'vibecode' && template.deploy" class="flex flex-wrap gap-3">
            <B24Link :to="template.deploy.vibecode.guide" target="_blank" class="underline">Настройка Вайбкода</B24Link>
            <B24Link :to="template.deploy.vibecode.workflow" target="_blank" class="underline">Workflow исходного шаблона</B24Link>
          </div>
          <p v-if="pathId === 'vibecode' && !template.deploy" class="m-0 text-description">
            В каталоге пока нет профиля. Проверьте README и vibecode.json в основном репозитории шаблона.
          </p>
          <ol v-else class="m-0 ps-5 list-decimal flex flex-col gap-1 text-label">
            <li v-for="step in path.steps" :key="step">
              {{ step }}
            </li>
          </ol>

          <div v-if="path.clone && commands.length" class="flex flex-col gap-2">
            <label :for="`template-start-commands-${template.id}`" class="text-sm font-semibold text-label">
              Команды: исходники на ветке main, установка и запуск
            </label>
            <textarea
              :id="`template-start-commands-${template.id}`"
              ref="commandsField"
              :value="commandsText"
              readonly
              rows="6"
              spellcheck="false"
              data-field="commands"
              class="w-full resize-y rounded-(--ui-border-radius-md) border border-(--ui-color-divider-accent) bg-(--ui-color-design-outline-bg-alt) p-3 font-mono text-sm text-label focus-visible:outline-2 focus-visible:outline-(--ui-color-design-outline-focused-stroke)"
            />
          </div>

          <div class="flex flex-col gap-2">
            <label :for="`template-start-task-${template.id}`" class="text-sm font-semibold text-label">
              Задача агенту
            </label>
            <textarea
              :id="`template-start-task-${template.id}`"
              ref="taskField"
              :value="task"
              readonly
              rows="8"
              spellcheck="false"
              data-field="task"
              class="w-full resize-y rounded-(--ui-border-radius-md) border border-(--ui-color-divider-accent) bg-(--ui-color-design-outline-bg-alt) p-3 font-mono text-sm text-label focus-visible:outline-2 focus-visible:outline-(--ui-color-design-outline-focused-stroke)"
            />
          </div>

          <p class="m-0 min-h-5 text-sm" :class="status && !status.ok ? 'text-(--ui-color-accent-main-warning)' : 'text-description'" role="status" aria-live="polite" data-copy-status>
            {{ statusText }}
          </p>

          <div class="flex flex-wrap gap-2">
            <B24Button
              v-if="primaryKind === 'commands'"
              label="Скопировать команды"
              icon="i-bx24-outline-copy"
              color="air-primary"
              data-action="copy-commands"
              @click="copy('commands')"
            />
            <B24Button
              :label="primaryKind === 'task' ? 'Скопировать задачу' : 'Скопировать задачу агенту'"
              icon="i-bx24-outline-copy"
              :color="primaryKind === 'task' ? 'air-primary' : 'air-secondary-accent-2'"
              data-action="copy-task"
              @click="copy('task')"
            />
            <B24Button
              v-if="primaryKind === 'task' && path.clone && commands.length"
              label="Скопировать команды"
              icon="i-bx24-outline-copy"
              color="air-secondary-accent-2"
              data-action="copy-commands"
              @click="copy('commands')"
            />
            <B24Button
              v-for="link in path.links"
              :key="link.to"
              :label="link.label"
              :to="link.to"
              target="_blank"
              color="air-tertiary"
              trailing-icon="i-bx24-outline-link"
            />
            <B24Button
              label="Открыть в «Создать с AI»"
              :to="vibecodingUrl"
              color="air-tertiary"
              data-action="open-vibecoding"
            />
          </div>
        </section>
      </div>
    </template>
  </B24Modal>
</template>
