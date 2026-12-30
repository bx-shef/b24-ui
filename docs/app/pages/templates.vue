<script setup lang="ts">
import { isTemplateAiDemoId } from '../../shared/templateAiDemos'
import type { TemplateAiDemoId, TemplateAiStatus } from '../../shared/templateAiDemos'
import { templateDemoCheck, templateSourceUrl } from '../../shared/templates'

const { data: page } = await useAsyncData('templates', () => queryCollection('templates').first())
if (!page.value) {
  throw createError({ status: 404, statusText: 'Страница не найдена', fatal: true })
}

useSeoMeta({
  titleTemplate: '%s - Bitrix24 UI',
  title: page.value.title,
  description: page.value.description,
  ogTitle: `${page.value.title} - Bitrix24 UI`,
  ogDescription: page.value.description
})

useCanonical()

// A demo link can target a card hidden by the visitor's current framework.
const route = useRoute()
const { setFramework } = useFrameworks()
onMounted(() => {
  watch(() => route.hash, (hash, _previous, onCleanup) => {
    const item = page.value?.items.find(entry => hash === `#template-${entry.id}`)
    if (!item) return
    setFramework(item.framework, 'template-link')
    const card = document.getElementById(hash.slice(1))
    if (!card) return
    // Framework visibility changes after the framework cookie reaches the head plugin.
    const observer = new ResizeObserver(([entry]) => {
      if (!entry?.contentRect.width) return
      observer.disconnect()
      card.scrollIntoView()
    })
    observer.observe(card)
    onCleanup(() => observer.disconnect())
  }, { immediate: true })
})

const { data: templateAiStatus, status: aiStatusRequest } = useLazyFetch<TemplateAiStatus>('/api/template-ai-status', {
  server: false,
  timeout: 5000
})

function templateAiLabel(id: TemplateAiDemoId) {
  if (aiStatusRequest.value === 'idle' || aiStatusRequest.value === 'pending') return 'Проверяем настройку ИИ…'
  const configured = templateAiStatus.value?.[id]
  if (configured === true) return 'Провайдер ИИ в демо настроен'
  if (configured === false) return 'Провайдер ИИ в демо не настроен'
  return 'Статус ИИ временно недоступен'
}

/** Снимки демо в business идут парами, с суффиксом -dark для тёмной темы. */
function previewOf(template: { image?: string, framework: string, title: string }) {
  const { image, framework, title } = template
  if (image) {
    return {
      light: image,
      dark: image.startsWith('/assets/templates/business/') ? image.replace(/\.webp$/, '-dark.webp') : image
    }
  }

  const path = `/assets/templates/${framework}/${title.toLowerCase()}`
  return { light: `${path}-light.png`, dark: `${path}-dark.png` }
}

/** Источник атрибуции коротко: «nuxt-ui-templates/landing» из адреса GitHub с ревизией. */
function sourceLabel(url: string) {
  return url.replace(/^https:\/\/github\.com\//, '').replace(/\/tree\/.*$/, '')
}

/** Пункт меню «Открыть в» / «Развернуть в» из ссылки каталога: у кнопки свои поля (`color`, `size`), у пункта — нет. */
function menuItem(link: { label: string, to?: string, target?: '_blank' | '_self' }) {
  return { label: link.label, to: link.to, target: link.target }
}

const isRepoLink = (to?: string) => typeof to === 'string' && to.startsWith('https://github.com/')
</script>

<!-- eslint-disable vue/no-v-html -->
<template>
  <main v-if="page">
    <B24Container class="px-[22px] lg:px-8 py-10 sm:py-16 lg:py-24 relative flex flex-col items-start sm:items-center justify-center gap-[20px]">
      <h1 class="relative text-label sm:text-center text-5xl sm:text-8xl font-bold mb-0">
        <MDC :value="page.hero.title" unwrap="p" cache-key="pro-templates-hero-title" />
      </h1>

      <div class="max-w-3xl sm:text-center sm:text-4xl mb-2 last:mb-0 text-pretty text-(length:--ui-font-size-xl) leading-(--ui-font-line-height-lg) text-label">
        <MDC :value="page.hero.description" unwrap="p" cache-key="pro-templates-hero-description" />
      </div>

      <div class="mt-2 flex flex-wrap items-start sm:items-center gap-4">
        <FrameworkTabs />
      </div>
    </B24Container>

    <B24PageSection
      v-for="(template, index) in page.items"
      :id="`template-${template.id}`"
      :key="template.id ?? index"
      :title="template.title"
      :features="template.features"
      orientation="horizontal"
      class="scroll-mt-24 lg:border-t-2 border-(--ui-color-divider-accent)"
      :class="`${template.framework}-only`"
      :b24ui="{
        title: 'lg:text-4xl',
        wrapper: 'lg:py-16 lg:min-h-[481px] flex flex-col justify-center order-last lg:pr-16',
        container: 'lg:py-0',
        links: 'gap-x-3'
      }"
    >
      <template #links>
        <TemplateStart :template="template" />

        <B24Button
          v-for="link of template.links"
          :key="link.label"
          color="air-secondary-accent-2"
          :icon="isRepoLink(link.to) ? 'i-bx24-outline-developer-resources' : 'i-bx24-outline-play-l'"
          v-bind="link"
        />

        <B24DropdownMenu
          v-if="template.open_links?.length"
          :items="template.open_links.map(menuItem)"
          :b24ui="{ content: 'w-[110px]', viewport: 'min-w-[110px] w-[110px]' }"
          :modal="false"
          class="group"
        >
          <B24Button
            use-dropdown
            label="Открыть в"
            icon="i-bx24-outline-developer-resources"
            :b24ui="{ trailingIcon: 'group-data-[state=open]:rotate-180 transition-transform duration-200' }"
          />
        </B24DropdownMenu>

        <B24DropdownMenu
          v-if="template.deploy_links?.length"
          :items="[
            ...template.deploy_links.map(menuItem),
            { label: 'Другое', to: 'https://nuxt.com/deploy', target: '_blank' }
          ]"
          :b24ui="{ content: 'w-[110px]', viewport: 'min-w-[110px] w-[110px]' }"
          :modal="false"
          class="group"
        >
          <B24Button
            use-dropdown
            label="Развернуть в"
            icon="i-bx24-outline-upload"
            :b24ui="{ trailingIcon: 'group-data-[state=open]:rotate-180 transition-transform duration-200' }"
          />
        </B24DropdownMenu>
      </template>

      <template #description>
        <MDC :value="template.description" unwrap="p" :cache-key="`pro-templates-${index}-description`" />
        <p v-if="template.deploy" class="mt-3 mb-0 text-sm text-description">
          <B24Link :to="template.deploy.vibecode.guide" target="_blank" class="underline">
            Как выгрузить в Битрикс24 Вайбкод
          </B24Link>
        </p>
        <p v-if="templateDemoCheck(template)" class="mt-3 mb-0 text-sm text-description">
          <strong>Проверка демо.</strong> {{ templateDemoCheck(template) }}
        </p>
        <p v-if="isTemplateAiDemoId(template.id)" class="mt-2 mb-0 text-sm text-description" aria-live="polite">
          {{ templateAiLabel(template.id) }}
        </p>
        <p v-if="template.sources?.length" class="mt-3 mb-0 flex flex-wrap gap-x-2 text-sm text-description">
          <span>Основан на:</span>
          <B24Link
            v-for="source in template.sources"
            :key="source"
            :to="source"
            target="_blank"
            class="underline"
          >
            {{ sourceLabel(source) }}
          </B24Link>
        </p>
        <p v-if="template.repository" class="mt-1 mb-0 text-sm text-description">
          Исходники для старта в
          <B24Link :to="templateSourceUrl(template)" target="_blank" class="underline">
            ветке <code>main</code>
          </B24Link>
        </p>
      </template>

      <div class="h-full flex items-center">
        <B24ColorModeImage
          v-bind="previewOf(template)"
          class="w-full h-auto border border-(--ui-color-divider-accent) rounded-sm"
          :alt="`Скриншот шаблона ${template.title} (${template.framework === 'vue' ? 'Vue' : 'Nuxt'})`"
          :width="template.image ? 1000 : 654"
          :height="template.image ? 625 : 368"
          loading="lazy"
        />
      </div>
    </B24PageSection>
  </main>
</template>
