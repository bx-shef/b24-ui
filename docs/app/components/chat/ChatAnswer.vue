<script setup lang="ts">
import { getPromoPlaygroundAnswer } from '../../utils/promo-playground'
import type { PromoScenario } from '../../utils/promo-scenarios'

const props = defineProps<{ value: string, streaming: boolean, scenario?: PromoScenario }>()
const config = useRuntimeConfig()
const answer = computed(() => getPromoPlaygroundAnswer(props.value, config.public, props.streaming ? undefined : props.scenario))
const gradientId = useId()
</script>

<template>
  <ChatMarkdown v-if="answer.text" :value="answer.text" :streaming="streaming" />
  <B24Card v-if="!streaming && answer.url && answer.card" variant="outline" class="vsk-chat-card my-2" :b24ui="{ body: 'flex flex-col gap-3 p-3' }">
    <div class="flex items-center gap-3">
      <div class="grid size-16 shrink-0 place-items-center rounded-lg bg-(--ui-color-bg-content-secondary)">
        <svg viewBox="0 0 240 216" class="block w-14" aria-hidden="true">
          <defs>
            <linearGradient :id="gradientId" x2="1" y2="1">
              <stop stop-color="#7556EF" />
              <stop offset=".5" stop-color="#338CFE" />
              <stop offset="1" stop-color="#24CCBD" />
            </linearGradient>
          </defs>
          <path
            v-for="(shape, index) in answer.card.shapes"
            :key="index"
            :d="shape.d"
            :fill="shape.fill === 'gradient' ? `url(#${gradientId})` : shape.fill"
            :stroke="shape.stroke"
            :stroke-width="shape.strokeWidth"
            :opacity="shape.opacity"
            stroke-linejoin="round"
            stroke-linecap="round"
          />
        </svg>
      </div>
      <div class="min-w-0">
        <p class="m-0 break-words text-sm font-semibold text-label">
          {{ answer.card.title }}
        </p>
        <p v-if="answer.card.description" class="mt-1 mb-0 line-clamp-2 break-words text-xs/5 text-description">
          {{ answer.card.description }}
        </p>
      </div>
    </div>
    <p v-if="'fallback' in answer" class="m-0 text-xs text-description">
      Готовый пример сценария. AI не смог собрать новый.
    </p>
    <B24Button
      :to="answer.url"
      external
      target="_blank"
      rel="noopener noreferrer"
      label="Открыть в песочнице"
      icon="i-bx24-outline-play-l"
      size="sm"
      color="air-secondary-accent"
      class="self-start"
    />
  </B24Card>
  <p v-else-if="!streaming && answer.requested" class="mt-2 text-sm text-description">
    Не удалось подготовить пример для песочницы. Повторите запрос.
  </p>
</template>
