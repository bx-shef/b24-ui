<script setup lang="ts">
import { computed } from 'vue'
import { showcaseRel } from '../../shared/showcase-links'

const props = defineProps<{ item: { id: string, url: string, repository?: string, repositoryHost?: string } }>()
const rel = computed(() => showcaseRel(props.item))
</script>

<template>
  <div class="mt-6 flex flex-wrap gap-3">
    <B24Button :to="item.url" :rel="rel" target="_blank" color="air-primary" label="Открыть проект" />
    <B24Button
      v-if="item.repository"
      :to="item.repository"
      :rel="rel"
      target="_blank"
      color="air-secondary"
      icon="i-bx24-outline-link"
      :label="`Код · ${item.repositoryHost}`"
    />
  </div>
</template>
