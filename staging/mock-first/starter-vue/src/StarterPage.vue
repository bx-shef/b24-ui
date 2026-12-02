<script setup lang="ts">
import { computed, ref } from 'vue'
import GitHubIcon from '@bitrix24/b24icons-vue/social/GitHubIcon'
import RocketIcon from '@bitrix24/b24icons-vue/main/RocketIcon'
import PaletteIcon from '@bitrix24/b24icons-vue/outline/PaletteIcon'
import TaskIcon from '@bitrix24/b24icons-vue/button/TaskIcon'
import AppsIcon from '@bitrix24/b24icons-vue/solid/AppsIcon'
import CodeIcon from '@bitrix24/b24icons-vue/common-service/CodeIcon'
import ShieldCheckedIcon from '@bitrix24/b24icons-vue/outline/ShieldCheckedIcon'
import ArrowRightLIcon from '@bitrix24/b24icons-vue/outline/ArrowRightLIcon'
const checklist = [
  'Суть обращения и ожидаемый результат уточнены',
  'Договор и подтверждающие документы собраны',
  'Срок ответа и вопросы юристу отмечены'
]
const selected = ref<string[]>([])
const complete = computed(() => selected.value.length === checklist.length)
const handedOver = ref(false)
function confirmIntake() {
  if (!complete.value || handedOver.value) return
  handedOver.value = true
  document.dispatchEvent(
    new CustomEvent('template-action', { detail: { name: 'intake_check_complete' } })
  )
}
</script>

<template>
  <div>
    <B24PageHero
      :b24ui="{ container: 'py-14 sm:py-20 lg:py-28', title: 'mx-auto max-w-4xl text-balance' }"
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
        description="Проверьте учебное обращение по спору о качестве ремонта. Отметьте три пункта и передайте карточку юристу."
        variant="tinted-alt"
      >
        <template #body>
          <B24CheckboxGroup
            v-model="selected"
            :items="checklist"
            :disabled="handedOver"
            legend="Памятка приёмной"
            class="mx-auto max-w-lg text-start"
          />
          <p class="mt-3" role="status">
            {{
              handedOver
                ? 'Карточка готова к передаче юристу.'
                : 'Проверено ' + selected.length + ' из ' + checklist.length
            }}
          </p>
        </template>
        <template #links>
          <B24Button
            color="air-primary"
            label="Подтвердить готовность"
            :disabled="!complete || handedOver"
            @click="confirmIntake"
          />
          <B24Button
            color="air-secondary"
            label="CRM в Битрикс24"
            to="https://www.bitrix24.ru/features/crm/"
          />
        </template>
      </B24PageCTA>
    </B24PageSection>
  </div>
</template>
