<template>
  <B24PromoModal
    title="Проект создан"
    description="Теперь можно пригласить коллег и распределить задачи."
    :actions="[{ label: 'Понятно', color: 'air-primary' }]"
  >
    <slot>
      <B24Button label="Показать свою анимацию" />
    </slot>
    <template #character>
      <svg viewBox="0 0 240 216" class="block w-full" aria-hidden="true">
        <circle cx="120" cy="108" r="92" fill="#12b99a" opacity=".14" />
        <circle data-part="seal" cx="120" cy="108" r="72" fill="#098c79" />
        <path
          data-part="tick"
          d="M82 108l26 26 51-54"
          pathLength="1"
          fill="none"
          stroke="white"
          stroke-width="14"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </template>
  </B24PromoModal>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  [data-part="seal"] {
    transform-origin: center;
    animation: stamp 3.6s ease-in-out;
  }
  [data-part="tick"] {
    stroke-dasharray: 1;
    animation: draw 3.6s ease-in-out;
  }
}

@keyframes stamp {
  from { transform: scale(.5); }
  22% { transform: scale(1.1); }
  35%, 68% { transform: scale(1); }
  80% { transform: scale(1.08); }
  to { transform: scale(1); }
}

@keyframes draw {
  from, 25% { stroke-dashoffset: 1; }
  62%, to { stroke-dashoffset: 0; }
}
</style>
