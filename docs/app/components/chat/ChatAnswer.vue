<script setup lang="ts">
import { getPromoPlaygroundAnswer } from '../../utils/promo-playground'

const props = defineProps<{ value: string, streaming: boolean }>()
const config = useRuntimeConfig()
const answer = computed(() => getPromoPlaygroundAnswer(props.value, config.public))
</script>

<template>
  <ChatMarkdown v-if="answer.text" :value="answer.text" :streaming="streaming" />
  <B24Button
    v-if="!streaming && answer.url"
    :to="answer.url"
    external
    target="_blank"
    rel="noopener noreferrer"
    label="Открыть в песочнице"
    icon="i-bx24-outline-play-l"
    size="sm"
    color="air-secondary-accent"
    class="mt-2"
  />
  <p v-else-if="!streaming && answer.requested" class="mt-2 text-sm text-description">
    Не удалось подготовить пример для песочницы. Повторите запрос.
  </p>
</template>
