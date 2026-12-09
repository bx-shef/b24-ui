<script setup lang="ts">
import { useClipboard } from '@vueuse/core'
import { resolveIcon } from '@bxshefby/b24ui-nuxt/utils'
import { VIBECODING_PATH, buildStartPrompt, vibeTemplates } from '../../shared/vibecoding'
import type { VibeFramework } from '../../shared/vibecoding'

const { data: page } = await useAsyncData('vibecoding', () => queryCollection('vibecoding').first())
if (!page.value) {
  throw createError({ status: 404, statusText: 'Страница не найдена', fatal: true })
}

// Шаблоны — из коллекции `templates` (тот же каталог, что /templates/, MCP и навык), не из этой страницы.
// Ссылки на исходники и README — на ревизии, из которой собрано демо (docs/shared/templates.ts).
const { data: catalog } = await useAsyncData('vibecoding-templates', () => queryCollection('templates').first())
const templates = computed(() => vibeTemplates(catalog.value?.items))

useSeoMeta({
  titleTemplate: '%s - Bitrix24 UI',
  title: page.value.title,
  description: page.value.description,
  ogTitle: `${page.value.title} - Bitrix24 UI`,
  ogDescription: page.value.description
})

useCanonical()

const { enabled: chatEnabled, open: chatOpen } = useChat()

const { framework: siteFramework, setFramework } = useFrameworks()
// Начальное значение — 'nuxt' (как у разметки сервера), cookie применяется после монтирования
const framework = ref<VibeFramework>('nuxt')
const templateId = ref<string>('none')
// Выбор шаблона живёт в адресе: /vibecoding/?template=<id> (кнопка «Начать с шаблона» в каталоге, #254)
const route = useRoute()
const router = useRouter()
onMounted(() => {
  framework.value = siteFramework.value === 'vue' ? 'vue' : 'nuxt'
  const wanted = templates.value.find(item => item.id === route.query.template)
  if (wanted) {
    if (wanted.framework !== framework.value) onFramework(wanted.framework)
    templateId.value = wanted.id
  }
})
watch(siteFramework, (value) => {
  framework.value = value === 'vue' ? 'vue' : 'nuxt'
})

const frameworkItems = [{ label: 'Nuxt', value: 'nuxt' }, { label: 'Vue', value: 'vue' }]
function onFramework(value: string | number) {
  framework.value = value === 'vue' ? 'vue' : 'nuxt'
  setFramework(framework.value, 'vibecoding')
}

const templateItems = computed(() => [
  { value: 'none', label: 'Подобрать с агентом', description: 'Агент подберёт шаблон из каталога под задачу; если ни один не подходит, начнёт по инструкции установки.' },
  ...templates.value
    .filter(item => item.framework === framework.value)
    .map(item => ({ value: item.id, label: item.title, description: item.description }))
])
watch(framework, () => {
  if (!templateItems.value.some(item => item.value === templateId.value)) {
    templateId.value = 'none'
  }
})
const selected = computed(() => templates.value.find(item => item.id === templateId.value) ?? null)
watch(templateId, (id) => {
  const template = id === 'none' ? undefined : id
  if (route.query.template === template) return
  router.replace({ path: VIBECODING_PATH, query: { ...route.query, template }, hash: route.hash })
})

const prompt = computed(() => buildStartPrompt(framework.value, selected.value))
const { copy, copied } = useClipboard({ copiedDuring: 2000 })

const sections = computed(() => page.value?.sections ?? [])

function fence(item: { code?: string, lang?: string }) {
  return `\`\`\`${item.lang || 'bash'}\n${(item.code || '').trimEnd()}\n\`\`\``
}

function iconOf(name?: string) {
  return name?.startsWith('i-') ? name : resolveIcon(name)
}
</script>

<template>
  <main v-if="page">
    <B24Container class="px-[22px] lg:px-8 pt-10 sm:pt-16 pb-6 sm:pb-10 flex flex-col items-start sm:items-center gap-5 sm:text-center">
      <h1 class="vsk-gradient-text text-4xl sm:text-6xl font-bold mb-0">
        {{ page.hero.title }}
      </h1>
      <p class="max-w-3xl mb-0 text-pretty text-(length:--ui-font-size-xl) leading-(--ui-font-line-height-lg) text-label">
        {{ page.hero.description }}
      </p>
      <div class="flex flex-wrap gap-3 sm:justify-center">
        <B24Button
          v-for="link of page.hero.links"
          :key="link.label"
          v-bind="link"
          :icon="iconOf(link.iconName)"
          size="md"
        />
        <ClientOnly>
          <B24Button
            v-if="chatEnabled"
            label="Спросить AI о документации"
            icon="i-bx24-solid-robot"
            color="air-primary-copilot"
            size="md"
            data-action="ask-ai"
            @click="chatOpen = true"
          />
        </ClientOnly>
      </div>
    </B24Container>

    <B24Container class="px-[22px] lg:px-8 pb-12 sm:pb-16">
      <div class="mx-auto max-w-4xl flex flex-col gap-10 sm:gap-14">
        <section
          v-for="section in sections"
          :id="section.id"
          :key="section.id"
          class="scroll-mt-24"
          :aria-labelledby="`${section.id}-title`"
        >
          <h2 :id="`${section.id}-title`" class="mb-2 text-2xl sm:text-3xl font-bold text-label">
            {{ section.title }}
          </h2>
          <p class="mb-5 text-description text-(length:--ui-font-size-lg) text-pretty">
            {{ section.description }}
          </p>

          <div v-if="section.id === 'template'" class="flex flex-col gap-4">
            <B24Tabs
              :model-value="framework"
              :items="frameworkItems"
              :content="false"
              size="md"
              class="w-48"
              aria-label="Фреймворк"
              @update:model-value="onFramework"
            />
            <B24RadioGroup
              v-model="templateId"
              :items="templateItems"
              legend="Шаблон"
              variant="card"
              orientation="vertical"
              color="air-primary-copilot"
            />
            <div v-if="selected" class="flex flex-wrap gap-2">
              <B24Button
                v-if="selected.repo"
                :label="selected.revision ? 'Исходники (ревизия демо)' : 'Репозиторий шаблона'"
                :to="selected.repo"
                target="_blank"
                color="air-tertiary"
                icon="i-bx24-social-github"
              />
              <B24Button v-if="selected.readme" label="README" :to="selected.readme" target="_blank" color="air-tertiary" />
              <B24Button v-if="selected.preview" label="Демо" :to="selected.preview" target="_blank" color="air-tertiary" />
            </div>
          </div>

          <div v-else-if="section.id === 'prompt'" class="flex flex-col gap-3">
            <pre class="m-0 max-h-[28rem] overflow-auto whitespace-pre-wrap break-words rounded-(--ui-border-radius-md) border border-(--ui-color-divider-accent) bg-(--ui-color-design-outline-bg-alt) p-4 text-left font-mono text-sm text-label" data-prompt>{{ prompt }}</pre>
            <div class="flex flex-wrap gap-3">
              <B24Button
                :label="copied ? 'Промпт скопирован' : 'Скопировать промпт'"
                :icon="copied ? 'i-bx24-outline-check-l' : 'i-bx24-outline-copy'"
                color="air-primary"
                aria-live="polite"
                data-action="copy-prompt"
                @click="copy(prompt)"
              />
            </div>
          </div>

          <div v-if="section.items?.length" class="grid gap-4" :class="section.items.length > 2 ? 'lg:grid-cols-1' : 'md:grid-cols-2'">
            <B24Card v-for="item in section.items" :key="item.title" variant="outline-alt" class="min-w-0">
              <div class="flex h-full min-w-0 flex-col gap-3">
                <h3 class="mb-0 text-lg font-semibold text-label">
                  {{ item.title }}
                </h3>
                <p class="mb-0 text-description text-pretty">
                  {{ item.description }}
                </p>
                <MDC v-if="item.code" :value="fence(item)" :cache-key="`vibecoding-${section.id}-${item.title}`" class="min-w-0 *:first:mt-0 *:last:mb-0" />
                <div v-if="item.links?.length" class="mt-auto flex flex-wrap gap-2">
                  <B24Button v-for="link in item.links" :key="link.label" v-bind="link" size="sm" />
                </div>
              </div>
            </B24Card>
          </div>
        </section>
      </div>
    </B24Container>
  </main>
</template>
