<script setup lang="ts">
const action = ref('')
const size = ref<'sm' | 'md' | 'lg'>('md')
const character = ref(true)
const animation = ref(true)
const vertical = ref(false)
const long = ref(false)
const entered = ref(0)
const { screen, isBitrixMobile } = useDevice()
const mobile = computed(() => screen.value.isMobile || isBitrixMobile.value)
const primary = { key: 'primary', label: 'Проверить задачи', color: 'air-primary' as const, onClick: () => action.value = 'Задачи' }
const secondary = { key: 'secondary', label: 'Позже', color: 'air-tertiary-no-accent' as const, onClick: () => action.value = 'Позже' }
const actions = computed(() => mobile.value ? [primary, secondary] : [secondary, primary])
</script>

<template>
  <div class="flex flex-wrap items-center gap-3 p-6">
    <B24RadioGroup v-model="size" :items="['sm', 'md', 'lg']" orientation="horizontal" />
    <B24Switch v-model="character" label="Иллюстрация" />
    <B24Switch v-model="animation" label="Анимация" />
    <B24Switch v-model="vertical" label="Сверху" />
    <B24Switch v-model="long" label="Длинный текст" />
    <B24PromoModal
      :size="size"
      :character="character"
      :animation="animation"
      :orientation="vertical ? 'vertical' : 'horizontal'"
      title="Итоги встречи готовы"
      :modal="{ overlayBlur: 'off', transition: false }"
      :drawer="{ overlayBlur: 'on', handleOnly: true }"
      subtitle="Осталось проверить задачи"
      description="Помощник собрал договорённости и предложил ответственных. Проверьте список перед отправкой команде."
      :actions="actions"
      @after:enter="entered++"
    >
      <B24Button label="Открыть окно" color="air-primary" />
      <template v-if="long" #body>
        <p v-for="i in 30" :key="i">Задача {{ i }}. Проверьте срок и ответственного перед отправкой.</p>
      </template>
    </B24PromoModal>
    <B24PromoModal
      variant="error"
      :title="long ? 'Не удалось подключиться к серверу управления документами организации' : 'Не удалось подключиться'"
      :character="character"
      description="Попробуйте позже"
      :actions="[{ label: 'Понятно', color: 'air-primary' }]"
    >
      <B24Button label="Ошибка подключения" />
    </B24PromoModal>
    <B24PromoModal variant="error" title="Нет соединения" :actions="actions">
      <B24Button label="Ошибка со своей графикой" />
      <template #character>
        <B24Icon name="i-bx24-outline-link" class="mx-auto block size-16" />
      </template>
    </B24PromoModal>
    <B24PromoModal character-position="start" title="Сохранить черновик?" subtitle="Вы сможете вернуться к нему позже." :dismissible="false">
      <B24Button label="Свои кнопки" />
      <template #actions="{ close }">
        <B24Button v-if="!mobile" color="air-tertiary-no-accent" label="Отмена" @click="close()" />
        <B24Button color="air-primary" label="Сохранить" @click="close()" />
        <B24Button v-if="mobile" color="air-tertiary-no-accent" label="Отмена" @click="close()" />
      </template>
    </B24PromoModal>

    <B24PromoModal title="Проект создан" subtitle="Пригласите коллег в команду">
      <B24Button label="Свой блок целиком" />
      <template #content="{ title, subtitle, close }">
        <h2 aria-hidden="true" class="text-2xl font-bold text-label">{{ title }}</h2>
        <p class="mt-1 text-description">{{ subtitle }}</p>
        <div class="mt-6 flex flex-wrap justify-end gap-3" :class="{ 'flex-col': mobile }">
          <B24Button v-if="!mobile" color="air-tertiary-no-accent" label="Позже" @click="close()" />
          <B24Button color="air-primary" label="Пригласить" @click="close()" />
          <B24Button v-if="mobile" color="air-tertiary-no-accent" label="Позже" @click="close()" />
        </div>
      </template>
    </B24PromoModal>
    <span role="status">Открытий {{ entered }}. {{ action }}</span>
  </div>
</template>
