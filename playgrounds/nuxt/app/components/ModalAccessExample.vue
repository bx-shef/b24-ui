<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ standalone?: boolean }>()
const feature = {
  root: 'gap-4',
  wrapper: 'min-w-0',
  title: 'text-[15px] text-(--ui-color-base-1)',
  description: 'text-sm text-(--ui-color-base-2) leading-normal'
}
const draft = ref('')
const open = ref(false)
const loading = ref<'confirm' | false>(false)
const error = ref('')
const done = ref(false)

function resetResult() {
  error.value = ''
  done.value = false
}

function review() {
  if (!draft.value.trim() || open.value) return
  resetResult()
  open.value = true
}

async function connect() {
  if (loading.value) return
  const retry = !!error.value
  loading.value = 'confirm'
  error.value = ''
  try {
    // Локальный пример без запросов. Повторная попытка успешна.
    await new Promise(resolve => setTimeout(resolve, 900))
    if (!retry) {
      error.value = 'Сервис не ответил. Повторите попытку.'
      return
    }
    done.value = true
    open.value = false
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <form class="flex flex-col gap-4" @submit.prevent="review">
    <label v-if="!standalone" class="flex flex-col gap-2">
      Название подключения
      <B24Input v-model="draft" required placeholder="Например, Архив" />
    </label>
    <B24Modal
      v-model:open="open"
      title="Подключить внешний сервис?"
      :confirm="{
        layout: 'illustrated',
        actions: [
          { key: 'confirm', label: 'Подключить' },
          { key: 'cancel', label: 'Отмена' }
        ],
        loading,
        error
      }"
      @confirm="connect"
    >
      <B24Button
        :disabled="!standalone && !draft.trim()"
        :label="standalone ? 'Подключение сервиса' : 'Продолжить'"
        color="air-primary"
        type="button"
        @click="resetResult"
      />

      <template #illustration>
        <svg viewBox="0 0 240 132" width="240" fill="none" class="text-(--ui-color-accent-main-primary)">
          <ellipse
            cx="120"
            cy="70"
            rx="116"
            ry="60"
            fill="currentColor"
            opacity=".06"
          />
          <ellipse
            cx="120"
            cy="70"
            rx="94"
            ry="48"
            stroke="currentColor"
            stroke-dasharray="3 6"
            opacity=".45"
          />
          <g transform="rotate(-10 90 65)">
            <rect
              x="47"
              y="28"
              width="92"
              height="80"
              rx="16"
              fill="currentColor"
              opacity=".28"
            />
            <rect
              x="54"
              y="20"
              width="92"
              height="80"
              rx="16"
              fill="var(--ui-color-bg-content-primary)"
              stroke="currentColor"
              stroke-width="3"
            />
            <path d="M56 42h88" stroke="currentColor" stroke-width="3" />
            <path d="M68 32h1m8 0h1m8 0h1" stroke="currentColor" stroke-width="4" stroke-linecap="round" />
            <path d="M73 60h52M73 72h28M73 84h18" stroke="currentColor" stroke-width="5" stroke-linecap="round" opacity=".45" />
          </g>
          <path d="M154 40q18 13 37 14v22q0 28-37 44-37-16-37-44V54q19-1 37-14Z" fill="currentColor" stroke="var(--ui-color-bg-content-primary)" stroke-width="4" />
          <path d="m139 79 10 10 20-23" stroke="var(--ui-color-base-white-fixed)" stroke-linecap="round" stroke-linejoin="round" stroke-width="6" />
          <path d="M193 21v16m-8-8h16M25 74v10m-5-5h10" stroke="currentColor" stroke-linecap="round" stroke-width="3" />
        </svg>
      </template>

      <template #description>
        <span class="sr-only">Перед подключением проверьте условия доступа к файлам.</span>
      </template>

      <template #body>
        <ul class="flex flex-col gap-4">
          <B24PageFeature
            as="li"
            icon="i-bx24-outline-folder"
            title="Доступ к файлам"
            description="Сервис сможет читать файлы в выбранной папке проекта."
            :b24ui="feature"
          />
          <B24PageFeature
            as="li"
            icon="i-bx24-outline-link"
            title="Хранение вне портала"
            :b24ui="feature"
          >
            <template #description>
              Изучите рекомендации по
              <a
                class="text-[color-mix(in_srgb,var(--ui-color-accent-main-primary)_65%,var(--ui-color-base-1))] underline underline-offset-2"
                href="https://developer.mozilla.org/en-US/docs/Web/Privacy"
                target="_blank"
                rel="noopener noreferrer"
              >защите данных (в новой вкладке)</a>.
            </template>
          </B24PageFeature>
          <B24PageFeature
            as="li"
            icon="i-bx24-outline-clock"
            title="Отключение"
            description="Доступ можно отозвать в настройках проекта в любое время."
            :b24ui="feature"
          />
        </ul>
      </template>

      <template #finePrint>
        Это демонстрация. Файлы останутся на месте.
      </template>
    </B24Modal>
    <p v-if="done" role="status">
      Пример завершён. Доступ не выдавался.
    </p>
  </form>
</template>
