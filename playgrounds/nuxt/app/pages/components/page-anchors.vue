<script setup lang="ts">
const links = [{
  label: 'Documentation',
  icon: 'i-bx24-outline-file'
}, {
  label: 'Components',
  icon: 'i-bx24-outline-folder',
  active: true
}, {
  label: 'Releases',
  icon: 'i-bx24-outline-tag',
  to: 'https://github.com/bx-shef/b24-ui/releases',
  target: '_blank'
}]
</script>

<template>
  <PlaygroundPage>
    <B24PageAnchors :links="links" />
  </PlaygroundPage>
</template>
