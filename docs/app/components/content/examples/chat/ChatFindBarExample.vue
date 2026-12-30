<script setup lang="ts">
const conversation = ref<HTMLElement | null>(null)
const open = ref(false)
const more = ref(false)
</script>

<template>
  <div class="grid w-full max-w-xl min-w-0 gap-4">
    <div class="flex flex-wrap gap-2">
      <B24Button color="air-primary" label="Найти текст" class="min-h-11" @click="open = true" />
      <B24Button :label="more ? 'Сбросить' : 'Продолжить ответ'" class="min-h-11" @click="more = !more" />
    </div>
    <B24ChatFindBar v-model:open="open" :target="conversation" />
    <div ref="conversation" class="grid min-w-0 gap-4">
      <B24ChatMessage id="q" role="user" side="right" :parts="[{ type: 'text', text: 'Сколько сделок закрыто в июне?' }]" />
      <B24ChatMessage
        id="a"
        role="assistant"
        :parts="[{ type: 'text', text: 'Закрыто 12 сделок.' + (more ? ' Из них 5 сделок по рекомендации.' : '') }]"
      />
    </div>
  </div>
</template>
