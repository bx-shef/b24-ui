<template>
  <B24Container id="filter" class="max-w-6xl scroll-mt-24 px-0 py-8 sm:px-6 sm:py-12 lg:px-8">
    <div class="flex flex-wrap items-center justify-between gap-3 px-[22px] sm:px-0">
      <h2 class="mb-0 text-2xl font-bold text-label sm:text-3xl">
        Фильтр и поиск
      </h2>
      <B24Button
        label="Документация по фильтру"
        to="/docs/components/filter/#demo"
        color="air-secondary-accent-2"
        size="md"
      />
    </div>
    <p class="mt-3 mb-0 px-[22px] text-description sm:px-0">
      Выберите несколько стадий сделки и нажмите «Найти». Данные вымышленные, настройки сохраняются в этом браузере.
    </p>
    <div class="overflow-x-auto">
      <ComponentExample
        name="filter-workspace-example"
        :iframe="{ title: 'Сделки и компании с фильтром и таблицей' }"
        class="h-[760px] min-w-[318px]"
        :source="false"
      />
    </div>
  </B24Container>
</template>
