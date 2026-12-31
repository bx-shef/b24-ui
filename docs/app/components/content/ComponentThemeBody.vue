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

const strippedCompoundVariants = ref(false)

const computedTheme = computed(() => props.prose ? theme.prose : theme)

const strippedTheme = computed(() => {
  const strippedTheme = {
    ...(computedTheme.value as any)[camelName]
  }

  if (strippedTheme?.compoundVariants) {
    strippedTheme.compoundVariants = strippedTheme.compoundVariants.filter((compoundVariant: any) => {
      if (compoundVariant.color) {
        if (!['air-primary'].includes(compoundVariant.color)) {
          strippedCompoundVariants.value = true

          return false
        }
      }

      if (compoundVariant.highlightColor) {
        if (!['air-primary'].includes(compoundVariant.highlightColor)) {
          strippedCompoundVariants.value = true

          return false
        }
      }

      if (compoundVariant.loadingColor) {
        if (!['air-primary'].includes(compoundVariant.loadingColor)) {
          strippedCompoundVariants.value = true

          return false
        }
      }

      return true
    })
  }

  return strippedTheme
})

const component = computed(() => {
  // const content = props.prose
  //   ? { prose: { [camelName]: strippedTheme.value } }
  //   : { [camelName]: strippedTheme.value }
  //
  // if (props.extra?.length) {
  //   props.extra.forEach((extra) => {
  //     const target = props.prose ? content.prose! : content
  //     target[extra as keyof typeof target] = computedTheme.value[extra as keyof typeof computedTheme.value]
  //   })
  // }

  return strippedTheme.value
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

${strippedCompoundVariants.value
  ? `
::callout{icon-name="GitHubIcon" to="${themeLink.value}" color="air-secondary-accent" title="Составные варианты"}
Часть цветов в \`compoundVariants\` опущена для читаемости. Полный список — в исходном коде на GitHub.
::`
  : ''}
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
