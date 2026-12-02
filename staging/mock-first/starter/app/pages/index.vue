<script setup lang="ts">
import { ref } from 'vue'
import GitHubIcon from '@bitrix24/b24icons-vue/social/GitHubIcon'
import RocketIcon from '@bitrix24/b24icons-vue/main/RocketIcon'
import PaletteIcon from '@bitrix24/b24icons-vue/outline/PaletteIcon'
import TaskIcon from '@bitrix24/b24icons-vue/button/TaskIcon'
import AppsIcon from '@bitrix24/b24icons-vue/solid/AppsIcon'
import CodeIcon from '@bitrix24/b24icons-vue/common-service/CodeIcon'
import ShieldCheckedIcon from '@bitrix24/b24icons-vue/outline/ShieldCheckedIcon'
import ArrowRightLIcon from '@bitrix24/b24icons-vue/outline/ArrowRightLIcon'
const slots = ['Вторник · 18:00', 'Четверг · 19:00']
const selected = ref('')
const booked = ref(false)
function bookLesson() {
  if (!selected.value || booked.value) return
  booked.value = true
  document.dispatchEvent(
    new CustomEvent('template-action', { detail: { name: 'demo_lesson_flow_complete' } })
  )
}
</script>

<template>
  <div>
    <B24PageHero
      :b24ui="{ container: 'py-14 sm:py-20 lg:py-28', title: 'mx-auto max-w-4xl text-balance' }"
      title="Пробный урок без потерянных заявок"
      description="Как языковая школа ведёт ученика от первого звонка до пробного занятия и записи в группу."
      :links="[
        {
          label: 'Посмотреть маршрут',
          to: '#features',
          color: 'air-primary',
          icon: ArrowRightLIcon
        },
        {
          label: 'Открыть код',
          to: 'https://github.com/bx-shef/b24-ui-template-starter',
          target: '_blank',
          color: 'air-secondary',
          icon: GitHubIcon
        }
      ]"
    />

    <B24PageSection
      id="features"
      title="От звонка до первого занятия"
      description="Шесть шагов администратора школы. У каждого обращения есть ответственный и следующее действие."
      :features="[
        {
          icon: RocketIcon,
          title: 'Принять обращение',
          description: 'Запишите контакт и источник обращения в карточку ученика.'
        },
        {
          icon: PaletteIcon,
          title: 'Уточнить цель',
          description: 'Уточните уровень, формат и удобное время занятий.'
        },
        {
          icon: TaskIcon,
          title: 'Предложить время',
          description: 'Сверьте свободные окна и предложите два варианта.'
        },
        {
          icon: AppsIcon,
          title: 'Закрепить преподавателя',
          description: 'Внесите встречу в календарь и отправьте подтверждение.'
        },
        {
          icon: CodeIcon,
          title: 'Зафиксировать результат',
          description: 'После урока сохраните рекомендации преподавателя.'
        },
        {
          icon: ShieldCheckedIcon,
          title: 'Подобрать группу',
          description: 'Согласуйте график и дату следующего занятия.'
        }
      ]"
    />

    <B24PageSection>
      <B24PageCTA
        title="Запишите ученика на пробный урок"
        description="Ученик выбрал разговорный английский. Администратор уже уточнил уровень и формат. Осталось выбрать учебное время и подтвердить запись."
        variant="tinted-alt"
      >
        <template #body>
          <B24RadioGroup
            v-model="selected"
            :items="slots"
            :disabled="booked"
            legend="Свободные занятия"
            class="mx-auto max-w-sm text-start"
          />
          <p v-if="booked" role="status" class="mt-4">
            Пробный урок записан: {{ selected }}. В карточке следующий шаг — напомнить ученику о занятии.
          </p>
        </template>
        <template #links>
          <B24Button
            label="Подтвердить запись"
            color="air-primary"
            :disabled="!selected || booked"
            @click="bookLesson"
          />
          <B24Button
            label="Онлайн-запись в Битрикс24"
            to="https://www.bitrix24.ru/features/crm/booking/"
            color="air-secondary"
          />
        </template>
      </B24PageCTA>
    </B24PageSection>
  </div>
</template>
