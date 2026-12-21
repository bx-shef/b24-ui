<script setup lang="ts">
const action = ref('')
</script>

<template>
  <div class="flex flex-wrap items-center gap-3 p-6">
    <B24PromoModal
      title="Итоги встречи готовы"
      :modal="{ overlayBlur: 'off', transition: false }"
      :drawer="{ overlayBlur: 'on', handleOnly: true }"
      subtitle="Осталось проверить задачи"
      description="Помощник собрал договорённости и предложил ответственных. Проверьте список перед отправкой команде."
      :actions="[
        { label: 'Проверить задачи', color: 'air-primary', onClick: () => action = 'Задачи' },
        { label: 'Позже', color: 'air-tertiary-no-accent', onClick: () => action = 'Позже' }
      ]"
    >
      <B24Button label="Открыть окно" color="air-primary" />
    </B24PromoModal>
    <B24PromoModal title="Сохранить черновик?" subtitle="Вы сможете вернуться к нему позже." :dismissible="false">
      <B24Button label="Свои кнопки" />
      <template #actions="{ close }">
        <B24Button color="air-primary" label="Сохранить" @click="close()" />
        <B24Button color="air-tertiary-no-accent" label="Отмена" @click="close()" />
      </template>
    </B24PromoModal>

    <B24PromoModal title="Проект создан" subtitle="Пригласите коллег в команду">
      <B24Button label="Свой блок целиком" />
      <template #content="{ title, subtitle, close }">
        <h2 class="text-2xl font-bold text-label">{{ title }}</h2>
        <p class="mt-1 text-description">{{ subtitle }}</p>
        <div class="mt-6 flex flex-wrap gap-3">
          <B24Button color="air-primary" label="Пригласить" @click="close()" />
          <B24Button color="air-tertiary-no-accent" label="Позже" @click="close()" />
        </div>
      </template>
    </B24PromoModal>
    <span role="status">{{ action }}</span>
  </div>
</template>
