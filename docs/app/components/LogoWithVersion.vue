<script lang="ts">
export interface LogoWithVersionProps {
  noPadding?: boolean
}
</script>

<script setup lang="ts">
const config = useRuntimeConfig().public

const props = withDefaults(defineProps<LogoWithVersionProps>(), {
  noPadding: false
})
</script>

<template>
  <div
    class="h-[58px] overflow-hidden flex items-center relative my-0"
    :class="[
      props.noPadding ? 'ps-0 pe-xs rtl:ps-xs rtl:pe-0' : 'in-data-[dismissable-layer]:ps-[22px] lg:ps-[22px] pe-xs rtl:ps-xs rtl:lg:pe-[22px]'
    ]"
  >
    <div class="flex flex-col items-start gap-0.5 min-[375px]:flex-row min-[375px]:items-center min-[375px]:gap-[6px]">
      <NuxtLink
        to="/"
        class="flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-(--ui-font-weight-bold) text-label min-[375px]:gap-2 min-[375px]:text-base sm:text-lg"
      >
        <Cornflower class="size-[18px] shrink-0 min-[375px]:size-6" />
        <span>bx-shef UI</span>
      </NuxtLink>

      <B24Badge
        :label="`v${config.version}`"
        color="air-primary-copilot"
        size="xs"
        class="min-[375px]:mb-4"
      />
    </div>
  </div>
</template>
