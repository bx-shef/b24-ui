<template>
  <B24PromoModal title="Проект создан" description="Теперь можно пригласить коллег.">
    <B24Button label="Показать знак" />
    <template #character>
      <svg viewBox="0 0 240 216" aria-hidden="true" class="block w-full text-(--ui-color-accent-main-primary)">
        <path d="M120 24 204 108 120 192 36 108Z" fill="currentColor" opacity=".16" />
        <path
          d="M80 108 110 138 162 80"
          fill="none"
          stroke="currentColor"
          stroke-width="14"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </template>
  </B24PromoModal>
</template>
