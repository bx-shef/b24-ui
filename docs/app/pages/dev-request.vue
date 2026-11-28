<script setup lang="ts">
const title = 'Запрос на разработку'
const description = 'Опишите ошибку, нужный компонент или доработку Bitrix24 UI — форма Битрикс24 отправит запрос владельцу библиотеки.'

useSeoMeta({
  titleTemplate: '%s - Bitrix24 UI',
  title,
  description,
  ogTitle: `${title} - Bitrix24 UI`,
  ogDescription: description,
  robots: 'noindex'
})

useCanonical()
</script>

<template>
  <B24Container class="py-10 sm:py-16 lg:py-24">
    <main class="max-w-[720px] mx-auto flex flex-col gap-6">
      <h1 class="text-4xl font-bold text-label">
        Запрос на разработку
      </h1>
      <p class="text-pretty text-label text-(length:--ui-font-size-xl) leading-(--ui-font-line-height-lg)">
        Опишите ошибку в Bitrix24 UI, нужный компонент или доработку — запрос получит владелец библиотеки.
        Если вы пришли из чата «Спросить AI», нажмите там «Скопировать текст» и вставьте его в поле описания.
      </p>
      <p class="text-sm/6 text-pretty text-description">
        Не указывайте личные данные, пароли и ключи доступа.
      </p>
      <ClientOnly>
        <DevRequestForm />
      </ClientOnly>
    </main>
  </B24Container>
</template>
