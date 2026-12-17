<script setup lang="ts">
const animations = ['wave', 'float', 'phone', 'none'] as const
const action = ref('')
</script>

<template>
  <div class="flex flex-wrap items-center gap-3 p-6">
    <B24PromoModal
      v-for="animation in animations"
      :key="animation"
      :animation="animation"
      title="Итоги встречи готовы"
      subtitle="Осталось проверить задачи"
      description="Помощник собрал договорённости и предложил ответственных. Проверьте список перед отправкой команде."
      primary-label="Проверить задачи"
      secondary-label="Позже"
      @primary="action = 'primary'"
      @secondary="action = 'secondary'"
    >
      <B24Button :label="animation" color="air-primary" />
    </B24PromoModal>
    <B24PromoModal title="Сохранить черновик?" subtitle="Вы сможете вернуться к нему позже.">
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
