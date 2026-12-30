<script setup lang="ts">
import { ref } from 'vue'

const conversation = ref<HTMLElement | null>(null)
const open = ref(false)
const more = ref(false)
</script>

<template>
  <section data-demo="find" class="grid w-full max-w-xl min-w-0 gap-4 mx-auto">
    <div class="flex flex-wrap gap-2">
      <B24Button color="air-primary" label="Find text" class="min-h-11" @click="open = true" />
      <B24Button :label="more ? 'Reset reply' : 'Stream reply'" class="min-h-11" @click="more = !more" />
    </div>
    <B24ChatFindBar v-model:open="open" :target="conversation" />
    <div ref="conversation" class="grid min-w-0 gap-4">
      <B24ChatMessage id="q" role="user" side="right" :parts="[{ type: 'text', text: 'How many deals did we close?' }]" />
      <B24ChatMessage
        id="a"
        role="assistant"
        :parts="[{ type: 'text', text: 'We closed 12 deals in June.' + (more ? ' Five deals came from referrals.' : '') }]"
      />
    </div>
  </section>
</template>
