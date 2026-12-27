<template>
  <B24Banner
    id="promo-modal-release"
    icon="i-bx24-outline-ai-stars"
    close
    color="air-primary-copilot"
    :b24ui="{
      center: 'max-sm:flex-1',
      actions: 'max-sm:ms-auto',
      close: 'pointer-coarse:min-h-11 pointer-coarse:min-w-11'
    }"
  >
    <template #title>
      <span class="hidden sm:inline">Новое в Bitrix24 UI · </span>Промомодалка
    </template>
    <template #actions>
      <!-- Extend the touch target without stretching the visible button. -->
      <B24Button
        to="/#promo-modal"
        label="Попробовать"
        size="sm"
        color="air-secondary-accent"
        :class="[
          '[--ui-color-design-outline-bg:var(--ui-color-base-white-fixed)]',
          '[--ui-color-design-outline-stroke:var(--ui-color-base-white-fixed)]',
          '[--ui-color-design-outline-content:var(--ui-color-base-black-fixed)]',
          '[--tai-focus:var(--ui-color-base-white-fixed)]',
          'pointer-coarse:after:absolute pointer-coarse:after:inset-0 pointer-coarse:after:my-auto pointer-coarse:after:h-11'
        ]"
      />
    </template>
  </B24Banner>
</template>
