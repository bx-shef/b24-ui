<script setup lang="ts">
import type { PageLink } from '@bxshefby/b24ui-nuxt'

const links = computed<PageLink[]>(() => [{
  label: 'Edit this page',
  icon: 'i-bx24-main-document-sign',
  to: `https://github.com/bitrix24/b24ui/blob/main/docs/content/docs/2.components/page-links.md`,
  target: '_blank'
}, {
  label: 'Star on GitHub',
  icon: 'i-bx24-outline-ai-stars',
  to: 'https://github.com/bitrix24/b24ui',
  target: '_blank'
}, {
  label: 'Releases',
  icon: 'i-bx24-outline-rocket',
  to: 'https://github.com/bitrix24/b24ui/releases'
}])
</script>

<template>
  <PlaygroundPage>
    <B24PageLinks title="Community" :links="links" />
  </PlaygroundPage>
</template>
