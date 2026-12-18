<script setup lang="ts">
import { getPromoPlaygroundAnswer } from '../../utils/promo-playground'
import type { PromoScenario } from '../../utils/promo-scenarios'

const props = defineProps<{ value: string, streaming: boolean, scenario?: PromoScenario }>()
const config = useRuntimeConfig()
const answer = computed(() => getPromoPlaygroundAnswer(props.value, config.public, props.streaming ? undefined : props.scenario))
</script>

<template>
  <ChatMarkdown v-if="answer.text" :value="answer.text" :streaming="streaming" />
  <div v-if="!streaming && answer.url" class="vsk-chat-card my-2 flex flex-col gap-2">
    <p v-if="'fallback' in answer" class="m-0 text-xs text-description">
      Готовый пример сценария. AI не смог собрать новый.
    </p>
    <B24Button
      :to="answer.url"
      external
      target="_blank"
      rel="noopener noreferrer"
      label="Открыть в песочнице"
      icon="i-bx24-outline-check-l"
      size="sm"
      color="air-secondary-accent"
      class="self-start"
    />
  </div>
  <p v-else-if="!streaming && answer.requested" class="mt-2 text-sm text-description">
    Не удалось подготовить пример для песочницы. Повторите запрос.
  </p>
</template>
