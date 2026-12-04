<script setup lang="ts">
const features = ref([
  {
    title: 'Онлайн-пространство для всей команды',
    description: 'Благодаря широкому набору инструментов для общения и совместной работы Bitrix24 помогает командам работать эффективно и слаженно где угодно — дома, в офисе или в дороге.',
    icon: 'i-bx24-outline-copilot',
    to: 'https://www.bitrix24.com/tools/communications/'
  },
  {
    title: 'Бесплатная CRM для вашего бизнеса',
    description: 'Продавайте больше, лучше и быстрее с Bitrix24 — единой платформой для всех ваших задач.',
    icon: 'i-bx24-outline-crm-letters',
    to: 'https://www.bitrix24.com/tools/crm/'
  },
  {
    title: 'Бесплатная система управления задачами для вашего бизнеса',
    description: 'Ставьте задачи, управляйте сроками, собирайте отчёты, отслеживайте KPI и ведите проекты откуда угодно.',
    icon: 'i-bx24-outline-task',
    to: 'https://www.bitrix24.com/tools/tasks_and_projects/'
  }
])
</script>

<template>
  <B24PageSection
    title="Bitrix24. Ваше рабочее пространство."
    description="Бесплатная универсальная платформа для управления командой и продажами. Bitrix24 легко встраивается во все бизнес-процессы и помогает управлять ими максимально точно и эффективно."
    headline="Возможности"
    icon="i-bx24-main-rocket"
    :features="features"
  />
</template>
