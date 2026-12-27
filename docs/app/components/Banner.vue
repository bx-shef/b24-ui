<template>
  <B24Banner
    id="promo-modal-release"
    :actions="[{
      label: 'Попробовать',
      to: '/#promo-modal',
      color: 'air-secondary',
      class: 'pointer-coarse:after:absolute pointer-coarse:after:inset-0 pointer-coarse:after:my-auto pointer-coarse:after:h-11'
    }]"
    :b24ui="{
      center: 'max-sm:flex-1',
      icon: 'max-sm:me-2.5',
      actions: 'dark max-sm:ms-auto',
      close: 'max-sm:size-11 max-sm:-me-3 pointer-coarse:size-11'
    }"
    icon="i-bx24-outline-ai-stars"
    close
    color="air-primary-copilot"
  >
    <template #title>
      <span class="hidden sm:inline">Новое в Bitrix24 UI · </span>Промомодалка
    </template>
  </B24Banner>
</template>
