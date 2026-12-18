<script setup lang="ts">
import { useTimeoutFn } from '@vueuse/core'
import PromoModalCharacterExample from '../content/examples/promo-modal/PromoModalCharacterExample.vue'

const variants = [
  {
    id: 'welcome',
    label: 'Приветствие',
    title: 'Добро пожаловать в команду!',
    description: 'Начните с профиля. Добавьте фотографию и расскажите коллегам, чем вы занимаетесь.',
    object: 'Василёк из семи лепестков с градиентом от фиолетового через синий к бирюзовому.',
    motion: 'Лепестки раскрываются по очереди. Цветок делает оборот, по лепесткам проходит волна света. В конце цветок слегка покачивается.'
  },
  {
    id: 'announcement',
    label: 'Анонс функции',
    title: 'Новые напоминания',
    description: 'Выберите, за сколько минут до встречи получить уведомление.',
    object: 'Синий колокольчик с золотистым язычком и двумя дугами по бокам.',
    motion: 'Колокольчик раскачивается вокруг верхней точки. Дуги расходятся и затихают вместе с движением.'
  },
  {
    id: 'success',
    label: 'Успешный результат',
    title: 'Проект создан',
    description: 'Теперь можно пригласить коллег и распределить задачи.',
    object: 'Белая галочка на зелёном круге с полупрозрачным ореолом.',
    motion: 'Круг появляется с лёгким отскоком. Галочка прорисовывается слева направо. В конце круг один раз пульсирует.'
  }
] as const

const selected = ref<(typeof variants)[number]>(variants[0])
const copyStatus = ref<'idle' | 'copied' | 'error'>('idle')
let copyRequest = 0
const { start: scheduleCopyReset, stop: cancelCopyReset } = useTimeoutFn(() => {
  copyStatus.value = 'idle'
}, 2000, { immediate: false })
const { enabled: chatEnabled, open: chatOpen, draft } = useChat()
const prompt = computed(() => [
  `Объект — ${selected.value.object}`,
  `Сценарий анимации — ${selected.value.motion}`,
  'Создай BrandMark.vue для слота #character компонента B24PromoModal. Используй Vue 3, встроенный SVG и CSS @keyframes без зависимостей. Прозрачный фон, viewBox="0 0 240 216", ширина 100%, поля от 4%. Проверь обе темы при ширине 160 и 256 px.',
  'Один запуск на 3,6 секунды без звука и текста. Задай aria-hidden="true". По умолчанию покажи финальный кадр, включай движение только при prefers-reduced-motion: no-preference.',
  'Верни код BrandMark.vue и короткий пример подключения через #character. Напомни проверить наличие B24PromoModal в установленной версии @bxshefby/b24ui-nuxt.'
].join('\n\n'))

function selectVariant(variant: (typeof variants)[number]) {
  selected.value = variant
  copyRequest++
  cancelCopyReset()
  copyStatus.value = 'idle'
}

async function copyPrompt() {
  const request = ++copyRequest
  try {
    await navigator.clipboard.writeText(prompt.value)
    if (request !== copyRequest) return

    copyStatus.value = 'copied'
    scheduleCopyReset()
  } catch {
    if (request !== copyRequest) return

    cancelCopyReset()
    copyStatus.value = 'error'
  }
}

const actions = [
  { label: 'Скопировать промпт', color: 'air-primary' as const, onClick: copyPrompt },
  { label: 'Закрыть', color: 'air-tertiary-no-accent' as const }
]

function openChatDraft() {
  draft.value = {
    text: [
      'Подготовь рабочее демо B24PromoModal для запуска в песочнице /play/. Верни блок json b24-promo-preview, чтобы я мог открыть окно и увидеть анимацию.',
      `Заголовок окна — ${selected.value.title} Текст окна — ${selected.value.description}`,
      `Объект — ${selected.value.object}`,
      `Сценарий анимации — ${selected.value.motion}`,
      'Сохрани заданное число деталей объекта.'
    ].join('\n\n'),
    append: true
  }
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
            Откройте демо с васильком или выберите другой сценарий. Чтобы создать свою иллюстрацию, замените объект и движение в промпте.
          </p>
          <div class="flex flex-wrap gap-2" role="group" aria-label="Сценарий промомодалки">
            <B24Button
              v-for="variant in variants"
              :key="variant.id"
              :label="variant.label"
              size="sm"
              :color="selected.id === variant.id ? 'air-primary' : 'air-secondary-accent'"
              :aria-pressed="selected.id === variant.id"
              @click="selectVariant(variant)"
            />
          </div>
          <div class="mt-2 flex flex-wrap gap-2">
            <PromoModalCharacterExample
              v-if="selected.id === 'success'"
              :actions="actions"
            >
              <B24Button label="Открыть демо" color="air-primary" />
            </PromoModalCharacterExample>
            <B24PromoModal
              v-else
              :title="selected.title"
              :description="selected.description"
              :actions="actions"
            >
              <B24Button label="Открыть демо" color="air-primary" />
              <template v-if="selected.id === 'announcement'" #character>
                <svg viewBox="0 0 240 216" class="block w-full" aria-hidden="true">
                  <g data-part="bell">
                    <circle cx="120" cy="44" r="16" fill="#2365ce" />
                    <circle cx="120" cy="156" r="20" fill="#ffb434" />
                    <path fill="#3289f9" d="M66 98a54 54 0 0 1 108 0c0 35 18 35 18 47a11 11 0 0 1-11 11H59a11 11 0 0 1-11-11c0-12 18-12 18-47Z" />
                    <path d="M87 94q2-19 21-27" stroke="#99dcff" stroke-width="10" stroke-linecap="round" fill="none" />
                  </g>
                  <path
                    data-part="ring-wave"
                    d="M45 53Q25 75 25 105M195 53q20 22 20 52"
                    fill="none"
                    stroke="#449bff"
                    stroke-width="9"
                    stroke-linecap="round"
                  />
                </svg>
              </template>
            </B24PromoModal>
            <B24Button label="Документация" to="/docs/components/promo-modal/" color="air-tertiary" />
          </div>
        </div>
        <div class="flex min-w-0 flex-col gap-3 rounded-lg bg-(--ui-color-bg-content-secondary) p-4">
          <h3 class="m-0 text-sm font-semibold text-label">
            Промпт
          </h3>
          <pre class="m-0 whitespace-pre-wrap wrap-break-word text-sm text-description">{{ prompt }}</pre>
          <div class="flex flex-wrap gap-2">
            <B24Button
              label="Скопировать промпт"
              size="sm"
              color="air-secondary-accent"
              :icon="copyStatus === 'copied' ? 'i-bx24-outline-circle-check' : 'i-bx24-outline-copy'"
              :b24ui="{
                leadingIcon: copyStatus === 'copied'
                  ? 'text-[color:color-mix(in_srgb,var(--ui-color-accent-main-success-alt-2),var(--ui-color-base-black-fixed)_15%)] dark:text-(--ui-color-accent-main-success)'
                  : 'text-(--ui-btn-color)'
              }"
              @click="copyPrompt"
            />
            <ClientOnly>
              <B24Button
                v-if="chatEnabled"
                icon="i-bx24-outline-ai-stars"
                label="Попробовать с AI"
                color="air-selection"
                size="sm"
                @click="openChatDraft"
              />
            </ClientOnly>
          </div>
          <p :class="copyStatus === 'error' ? 'm-0 text-sm text-description' : 'sr-only'" role="status">
            {{ copyStatus === 'copied' ? 'Промпт скопирован' : copyStatus === 'error' ? 'Выделите текст промпта и скопируйте его вручную' : '' }}
          </p>
        </div>
      </div>
    </B24Card>
  </B24Container>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  [data-part="bell"] {
    transform-origin: 120px 44px;
    animation: swing 3.6s ease-in-out;
  }
  [data-part="ring-wave"] {
    transform-origin: center;
    animation: ripple 3.6s ease-out;
  }
}

@keyframes swing {
  10% { transform: rotate(16deg); }
  27% { transform: rotate(-14deg); }
  44% { transform: rotate(11deg); }
  61% { transform: rotate(-8deg); }
  78% { transform: rotate(4deg); }
  to { transform: rotate(0); }
}

@keyframes ripple {
  from, 36%, 70% { opacity: 0; transform: scale(.84); }
  14%, 50%, 90%, to { opacity: 1; transform: scale(1); }
}
</style>
