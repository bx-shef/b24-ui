<template>
  <div class="flex flex-wrap gap-3">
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
        <p class="mt-2 text-description">{{ subtitle }}</p>
        <div class="mt-6 flex flex-wrap gap-3">
          <B24Button color="air-primary" label="Пригласить" @click="close()" />
          <B24Button color="air-tertiary-no-accent" label="Позже" @click="close()" />
        </div>
      </template>
    </B24PromoModal>
  </div>
</template>
