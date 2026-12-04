<script setup lang="ts">
import { FEEDBACK_GOAL, feedbackProps, type FeedbackValue } from '~~/shared/usability'

/**
 * «Была ли страница полезна?»: в Метрику уходит только цель с путём страницы и ответом «yes»/«no», текста нет.
 */
const route = useRoute()
const { track } = useAnalytics()

const answered = ref<FeedbackValue | null>(null)

watch(() => route.path, () => {
  answered.value = null
})

function send(value: FeedbackValue) {
  if (answered.value) return

  answered.value = value
  track(FEEDBACK_GOAL, feedbackProps(route.path, value))
}
</script>

<template>
  <section
    aria-label="Отзыв о странице"
    class="flex flex-wrap items-center gap-3 mt-4 px-3 pb-3"
  >
    <template v-if="!answered">
      <p class="text-(length:--ui-font-size-sm) text-legend m-0">
        Была ли страница полезна?
      </p>
      <div class="flex items-center gap-2">
        <B24Button
          label="👍 Да"
          aria-label="👍 Да, страница полезна"
          size="sm"
          color="air-secondary-no-accent"
          @click="send('yes')"
        />
        <B24Button
          label="👎 Нет"
          aria-label="👎 Нет, страница не помогла"
          size="sm"
          color="air-secondary-no-accent"
          @click="send('no')"
        />
      </div>
    </template>
    <p
      v-else
      role="status"
      class="text-(length:--ui-font-size-sm) text-legend m-0"
    >
      Спасибо за ответ!
    </p>
  </section>
</template>
