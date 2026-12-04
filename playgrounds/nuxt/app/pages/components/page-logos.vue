<script setup lang="ts">
const marquee = ref(false)
</script>

<template>
  <PlaygroundPage>
    <template #controls>
      <B24Switch v-model="marquee" label="Marquee" size="xs" />
    </template>

    <B24PageLogos title="Trusted by teams that work in Bitrix24" :marquee="marquee" class="w-lg">
      <B24Icon name="i-bx24-common-service-bitrix24" class="size-10 shrink-0" />
      <B24Icon name="i-bx24-common-service-google" class="size-10 shrink-0" />
      <B24Icon name="i-bx24-common-service-microsoft" class="size-10 shrink-0" />
      <B24Icon name="i-bx24-common-service-apple" class="size-10 shrink-0" />
      <B24Icon name="i-bx24-common-service-dropbox" class="size-10 shrink-0" />
      <B24Icon name="i-bx24-common-service-yandex" class="size-10 shrink-0" />
    </B24PageLogos>
  </PlaygroundPage>
</template>
