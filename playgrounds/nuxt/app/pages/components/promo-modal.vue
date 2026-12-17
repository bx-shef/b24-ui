<script setup lang="ts">
const animations = ['wave', 'float', 'none'] as const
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
    <span role="status">{{ action }}</span>
  </div>
</template>
