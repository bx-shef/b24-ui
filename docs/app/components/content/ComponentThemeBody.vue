<script setup lang="ts">
import json5 from 'json5'
import { camelCase, kebabCase } from 'scule'
import { hash } from 'ohash'
import * as theme from '#build/b24ui'

const props = defineProps<{
  prose?: boolean
  slug?: string
  extra?: string[]
}>()

const route = useRoute()
const { framework } = useFrameworks()
const config = useRuntimeConfig()

const name = props.slug ?? route.path.split('/').filter(Boolean).pop() ?? ''
const camelName = camelCase(name)

const component = computed(() => {
  const themes = props.prose ? theme.prose : theme
  return (themes as any)[camelName] ?? {}
})

const themeLink = computed(() => {
  // `page-CTA` is the slug of `PageCTA`; its theme file is `page-cta.ts`
  const file = kebabCase(name)
  const slug = file.startsWith('content') ? `content/${file}` : file

  return `${config.public.gitUrl}/tree/main/src/runtime/theme/${slug}.ts`
})

// Код темы — ~40 % HTML страницы компонента и нужен только тому, кто дошёл до раздела «Тема»:
// на сервере не рендерим (server: false), разбор и подсветка — в браузере, когда раздел виден
// (тело гидратируется по видимости — ComponentTheme.vue).
const { data: ast } = useAsyncData(`component-theme-${camelName}-${hash({ props })}`, async () => {
  const md = `
::code-collapse

\`\`\`ts [${themeLink.value}]
export default ${json5.stringify(component.value, null, 2).replace(/,([ |\t\n]+[}|\])])/g, '$1')}
\`\`\`

::
`

  return cachedParseMarkdown(md)
}, { lazy: import.meta.client, server: false, watch: [framework] })
</script>

<template>
  <!--
    MDCRenderer — async setup: пока грузятся чанки Prose-компонентов (их могло ещё не быть на странице —
    код примеров показан разметкой сервера, CodeMarkdown), он рисует пусто. Без Suspense место 260px
    пропадало на кадр, и при прокрутке к концу страницы низ прыгал на ~270px (CLS 0,2, #218)
  -->
  <Suspense v-if="ast">
    <MDCRenderer :body="ast.body" :data="ast.data" class="[content-visibility:auto] [contain-intrinsic-size:auto_260px]" />
    <template #fallback>
      <div class="h-[260px]" aria-hidden="true" />
    </template>
  </Suspense>
  <!-- Место под свёрнутый блок кода: на сервере его нет, по нему тело узнаёт, что раздел виден -->
  <div v-else class="h-[260px]" aria-hidden="true" />
</template>
