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
const ready = ref(false)
</script>

<template>
  <div>
    <B24PageHero
      title="От запроса до первой консультации"
      description="Приёмная юридического бюро регистрирует обращение, собирает документы и согласует встречу."
      :links="[
        {
          label: 'Открыть памятку',
          to: '#intake',
          color: 'air-primary',
          icon: ArrowRightLIcon
        },
        {
          label: 'Открыть код',
          to: 'https://github.com/bx-shef/b24-ui-template-starter-vue',
          target: '_blank',
          color: 'air-secondary',
          icon: GitHubIcon
        }
      ]"
    />

    <B24PageSection
      id="intake"
      title="Первичный приём"
      description="Шесть шагов приёмной от первого звонка до передачи дела юристу."
      :features="[
        {
          icon: RocketIcon,
          title: 'Принять обращение',
          description: 'Запишите имя и контакт доверителя в карточку обращения.'
        },
        {
          icon: PaletteIcon,
          title: 'Описать вопрос',
          description: 'Уточните предмет спора и желаемый результат консультации.'
        },
        {
          icon: TaskIcon,
          title: 'Проверить сроки',
          description: 'Отметьте дату заседания или срок ответа на претензию.'
        },
        {
          icon: AppsIcon,
          title: 'Собрать документы',
          description: 'Приложите договор, акты и переписку по делу.'
        },
        {
          icon: CodeIcon,
          title: 'Назначить юриста',
          description: 'Выберите специалиста по профилю обращения.'
        },
        {
          icon: ShieldCheckedIcon,
          title: 'Согласовать встречу',
          description: 'Подтвердите время и отправьте доверителю список документов.'
        }
      ]"
    />

    <B24PageSection>
      <B24PageCTA
        title="Карточка готова к консультации?"
        description="Проверьте комплект документов и передайте обращение ответственному юристу."
        variant="tinted-alt"
      >
        <template #links>
          <B24Button color="air-primary" label="Подтвердить готовность" @click="ready = true" />
          <B24Button
            color="air-secondary"
            label="CRM в Битрикс24"
            to="https://www.bitrix24.ru/features/crm/"
          />
        </template>
        <template v-if="ready" #body><p role="status">Карточка готова к передаче юристу.</p></template>
      </B24PageCTA>
    </B24PageSection>
  </div>
</template>
