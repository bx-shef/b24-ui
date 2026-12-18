<template>
  <B24Banner
    id="promo-modal-release"
    title="Новое в Bitrix24 UI · Промомодалка"
    icon="i-bx24-outline-ai-stars"
    close
    color="air-primary-copilot"
  >
    <template #actions>
      <B24Button
        to="/#promo-modal"
        label="Попробовать"
        size="sm"
        color="air-secondary-accent"
        :class="[
          '[--ui-color-design-outline-bg:var(--ui-color-base-white-fixed)]',
          '[--ui-color-design-outline-stroke:var(--ui-color-base-white-fixed)]',
          '[--ui-color-design-outline-content:var(--ui-color-base-black-fixed)]',
          '[--ui-color-design-outline-focused-stroke:var(--ui-color-base-white-fixed)]',
          'pointer-coarse:min-h-11'
        ]"
      />
    </template>
  </B24Banner>
</template>
