<script setup lang="ts">
import GitHubIcon from '@bitrix24/b24icons-vue/social/GitHubIcon'
import RocketIcon from '@bitrix24/b24icons-vue/main/RocketIcon'
import PaletteIcon from '@bitrix24/b24icons-vue/outline/PaletteIcon'
import TaskIcon from '@bitrix24/b24icons-vue/button/TaskIcon'
import AppsIcon from '@bitrix24/b24icons-vue/solid/AppsIcon'
import CodeIcon from '@bitrix24/b24icons-vue/common-service/CodeIcon'
import ShieldCheckedIcon from '@bitrix24/b24icons-vue/outline/ShieldCheckedIcon'
import ArrowRightLIcon from '@bitrix24/b24icons-vue/outline/ArrowRightLIcon'
</script>

<template>
  <div>
    <B24PageHero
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
        title="Как устроена онлайн-запись?"
        description="Подготовьте услуги, расписание и загрузку сотрудников для записи на пробное занятие."
        variant="tinted-alt"
        :links="[
          {
            label: 'Онлайн-запись в Битрикс24',
            to: 'https://www.bitrix24.ru/features/crm/booking/',
            color: 'air-primary',
            icon: ArrowRightLIcon
          },
          {
            label: 'Исходный код',
            to: 'https://github.com/bx-shef/b24-ui-template-starter',
            color: 'air-secondary',
            icon: GitHubIcon
          }
        ]"
      />
    </B24PageSection>
  </div>
</template>
