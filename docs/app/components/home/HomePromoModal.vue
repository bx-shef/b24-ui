<script setup lang="ts">
import { useClipboard } from '@vueuse/core'

const cornflower = `${useRuntimeConfig().app.baseURL.replace(/\/$/, '')}/favicon.svg`

const variants = [
  {
    id: 'wave',
    label: 'Приветствие',
    motion: 'Персонаж моргает, слегка наклоняется и один раз машет зрителю.'
  },
  {
    id: 'present',
    label: 'Анонс функции',
    motion: 'Персонаж плавно поднимается и жестом приглашает посмотреть новую функцию.'
  },
  {
    id: 'celebrate',
    label: 'Успешный результат',
    motion: 'Персонаж легко подпрыгивает, улыбается и возвращается в исходную позу.'
  }
] as const

const selected = ref<(typeof variants)[number]>(variants[0])
const copyMessage = ref('')
const { copy } = useClipboard({ legacy: true })
const { enabled: chatEnabled, open: chatOpen, draft } = useChat()
const prompt = computed(() => [
  'Создай BrandMark.vue для слота #character компонента B24PromoModal. Персонаж — дружелюбный василёк с простым силуэтом и выразительными глазами. Если я приложу эскиз, сохрани его пропорции и цвета.',
  selected.value.motion,
  'Используй Vue 3, SVG и CSS. Прозрачный фон, viewBox="0 0 240 216", без текста и звука. Проиграй движение один раз за 3,6 секунды. При prefers-reduced-motion покажи статичный кадр. Проверь светлую и тёмную темы.',
  'Верни код BrandMark.vue и короткий пример подключения через #character.'
].join('\n\n'))

function selectVariant(variant: (typeof variants)[number]) {
  selected.value = variant
  copyMessage.value = ''
}

async function copyPrompt() {
  try {
    await copy(prompt.value)
    copyMessage.value = 'Промпт скопирован'
  } catch {
    copyMessage.value = 'Выделите текст промпта и скопируйте его вручную'
  }
}

function openChatDraft() {
  draft.value = prompt.value
  chatOpen.value = true
}
</script>

<template>
  <B24Container id="promo-modal" class="scroll-mt-24 px-[22px] py-8 lg:px-8 sm:py-12">
    <B24Card variant="outline-alt">
      <div class="grid gap-6 lg:grid-cols-2">
        <div class="flex min-w-0 flex-col items-start gap-3">
          <h2 class="mb-0 text-2xl font-bold text-label sm:text-3xl">
            Промомодалка с характером
          </h2>
          <p class="mb-0 text-description">
            Выберите сценарий, откройте демо и попробуйте создать свою анимацию в чате.
          </p>
          <div class="flex flex-wrap gap-2" role="group" aria-label="Сценарий промомодалки">
            <B24Button
              v-for="variant in variants"
              :key="variant.id"
              :label="variant.label"
              :color="selected.id === variant.id ? 'air-selection' : 'air-secondary'"
              :aria-pressed="selected.id === variant.id"
              @click="selectVariant(variant)"
            />
          </div>
          <div class="mt-2 flex flex-wrap gap-2">
            <B24PromoModal
              :title="selected.label"
              subtitle="Анимация для промомодалки"
              :description="selected.motion"
              primary-label="Скопировать промпт"
              secondary-label="Закрыть"
              @primary="copyPrompt"
            >
              <B24Button label="Открыть демо" color="air-primary" />
              <template #character>
                <img :src="cornflower" alt="" :class="`promo-preview-${selected.id}`" class="mx-auto block w-4/5">
              </template>
            </B24PromoModal>
            <B24Button label="Документация" to="/docs/components/promo-modal/" color="air-tertiary" />
          </div>
        </div>
        <div class="flex min-w-0 flex-col gap-3 rounded-lg bg-(--ui-color-bg-content-secondary) p-4">
          <div class="self-end rounded-lg bg-(--ui-color-accent-soft-blue-3) px-3 py-2 text-sm font-semibold text-label">
            {{ selected.label }}
          </div>
          <pre class="m-0 whitespace-pre-wrap wrap-break-word text-sm text-description">{{ prompt }}</pre>
          <div class="flex flex-wrap gap-2">
            <B24Button label="Скопировать промпт" icon="i-bx24-outline-copy" color="air-secondary" @click="copyPrompt" />
            <ClientOnly>
              <B24Button v-if="chatEnabled" label="Открыть в чате" color="air-secondary" @click="openChatDraft" />
            </ClientOnly>
          </div>
          <p class="m-0 text-sm text-description" role="status">
            {{ copyMessage }}
          </p>
        </div>
      </div>
    </B24Card>
  </B24Container>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .promo-preview-wave { animation: promo-wave 1.6s ease-in-out; }
  .promo-preview-present { animation: promo-present 1.3s ease-out; }
  .promo-preview-celebrate { animation: promo-celebrate 1s ease-in-out; }
}

@keyframes promo-wave {
  25% { transform: rotate(-12deg); }
  50% { transform: rotate(10deg); }
  75% { transform: rotate(-6deg); }
}

@keyframes promo-present {
  from { transform: translateY(16px) scale(.85); opacity: 0; }
}

@keyframes promo-celebrate {
  35% { transform: translateY(-16px) scale(1.04); }
  70% { transform: scale(.96); }
}
</style>
