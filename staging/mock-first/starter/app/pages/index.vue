<script setup lang="ts">
import PlayLIcon from '@bitrix24/b24icons-vue/outline/PlayLIcon'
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
    <B24PageSection
      :as="{ title: 'h1' }"
      :b24ui="{
        container: 'py-24 sm:py-32 lg:py-40',
        title: 'mx-auto max-w-[20ch] text-balance text-[3rem] leading-none sm:text-[4.5rem] lg:text-[4.5rem]',
        description: 'mx-auto max-w-3xl text-lg sm:text-xl',
        links: 'gap-3'
      }"
      title="Пробный урок без потерянных заявок"
      description="Как языковая школа ведёт ученика от первого звонка до пробного занятия и записи в группу."
      :links="[
        {
          label: 'Посмотреть маршрут',
          to: '#features',
          color: 'air-secondary-accent-2',
          icon: PlayLIcon
        },
        {
          label: 'Открыть код',
          to: 'https://github.com/bx-shef/b24-ui-template-starter',
          target: '_blank',
          color: 'air-secondary-accent',
          icon: GitHubIcon,
          class: '[--ui-btn-icon-space:10px]'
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
      <B24PageCard
        title="Как устроена онлайн-запись?"
        description="Откройте описание онлайн-записи в Битрикс24: услуги, расписание и загрузка сотрудников."
        variant="tinted-alt"
        :b24ui="{
          title: 'sm:text-5xl',
          description: 'sm:text-2xl'
        }"
      >
        <template #footer>
          <div class="flex flex-wrap items-center gap-4 mt-2">
            <B24Button
              label="Онлайн-запись в Битрикс24"
              to="https://www.bitrix24.ru/features/crm/booking/"
              target="_blank"
              color="air-boost"
            >
              <template #trailing>
                <ArrowRightLIcon class="size-6" />
              </template>
            </B24Button>

            <B24Link to="https://github.com/bx-shef/b24-ui-template-starter" target="_blank" is-action>
              Исходный код
            </B24Link>
          </div>
        </template>
      </B24PageCard>
    </B24PageSection>
  </div>
</template>
