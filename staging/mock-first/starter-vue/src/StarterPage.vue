<script setup lang="ts">
import { ref } from 'vue'
const ready = ref(false)
const steps = [
  {
    title: 'Зарегистрировать запрос',
    description: 'Укажите тему обращения, контакт и крайний срок ответа.'
  },
  { title: 'Собрать материалы', description: 'Запросите договор и переписку по делу.' },
  { title: 'Назначить встречу', description: 'Согласуйте дату консультации и ответственного юриста.' }
]
</script>
<template>
  <main>
    <B24PageSection
      :as="{ title: 'h1' }"
      title="От запроса до первой консультации"
      description="Приёмная юридического бюро: зарегистрируйте обращение, соберите документы и согласуйте время консультации."
      :b24ui="{ title: 'text-[3rem] sm:text-[4.5rem] lg:text-[4.5rem] leading-none', links: 'gap-3' }"
    >
      <template #links
        ><B24Button href="#intake" label="Открыть памятку" /><B24Button
          to="https://github.com/bx-shef/b24-ui-template-starter-vue"
          label="Исходный код"
      /></template>
    </B24PageSection>

    <B24Container id="intake">
      <h2 class="section-head">Первичный приём</h2>
      <B24PageGrid><B24PageCard v-for="step in steps" :key="step.title" v-bind="step" /></B24PageGrid>
      <B24Card class="mt-8"
        ><h2 class="text-xl font-bold">Перед консультацией</h2>
        <p class="my-3">Проверьте комплект документов и подтвердите готовность карточки.</p>
        <B24Button label="Подтвердить готовность" @click="ready = true" />
        <p v-if="ready" role="status">Карточка готова к передаче юристу.</p>
      </B24Card>
    </B24Container>
  </main>
</template>
