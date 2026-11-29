<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Scenario } from './scenarios'
import { articles, deals } from './scenarios'

const props = defineProps<{ scenario: Scenario }>()
const query = ref('')
const message = ref('')
const messages = ref<string[]>([])
const meetingDate = ref('2026-11-23')
const note = ref('')
const article = ref(0)
const confirmation = ref('')
const filtered = computed(() => deals.filter(deal => deal.title.toLowerCase().includes(query.value.trim().toLowerCase())))
const dashboard = computed(() => props.scenario === 'dashboard' || props.scenario === 'dashboard-vue')
const columns = [
  { accessorKey: 'title', header: 'Сделка' },
  { accessorKey: 'stage', header: 'Стадия' },
  { accessorKey: 'amount', header: 'Сумма' }
]

function send() {
  const value = message.value.trim()
  if (!value) return
  messages.value.push(value)
  message.value = ''
}
</script>

<template>
  <div class="grid gap-4">
    <B24Card v-if="scenario === 'calendar'">
      <label>Дата встречи <input v-model="meetingDate" type="date"></label>
      <p v-if="meetingDate" role="status">Продление договора · {{ meetingDate }} · 10:00</p>
    </B24Card>
    <B24Card v-else-if="scenario === 'editor'">
      <B24Editor v-model="note" content-type="html" placeholder="Начните заметку" />
    </B24Card>
    <template v-else-if="dashboard">
      <div class="grid gap-4 sm:grid-cols-2">
        <B24Card>
          Сделок в выборке <strong>{{ filtered.length }}</strong>
        </B24Card>
        <B24Card>
          Сумма <strong>{{ filtered.reduce((total, deal) => total + deal.amount, 0) }}</strong>
        </B24Card>
      </div>
      <B24FormField label="Фильтр по названию сделки">
        <B24Input v-model="query" />
      </B24FormField>
      <div v-if="filtered.length" class="overflow-x-auto">
        <B24Table :data="filtered" :columns="columns" />
      </div>
      <p v-else role="status">
        Сделки по этому запросу отсутствуют.
      </p>
    </template>

    <template v-else-if="scenario === 'docs'">
      <nav aria-label="Разделы документации" class="flex flex-wrap gap-2">
        <B24Button
          v-for="(item, index) in articles"
          :key="item.title"
          :label="item.title"
          :aria-pressed="article === index"
          @click="article = index"
        />
      </nav>
      <B24Card>
        <h2 class="font-bold">{{ articles[article]?.title }}</h2>
        <p>{{ articles[article]?.body }}</p>
      </B24Card>
    </template>

    <template v-else-if="scenario === 'chat' || scenario === 'chat-vue'">
      <p>Ответы генерируются локально по фиксированному правилу.</p>
      <ol role="log" aria-label="Сообщения" class="grid gap-2">
        <li v-for="(text, index) in messages" :key="index">
          <B24Card>
            <p><strong>Вы</strong> {{ text }}</p>
            <p><strong>Демо-бот</strong> Получено символов: {{ text.length }}.</p>
          </B24Card>
        </li>
      </ol>
      <form class="grid gap-2" @submit.prevent="send">
        <B24FormField label="Сообщение">
          <B24Input v-model="message" />
        </B24FormField>
        <div><B24Button type="submit" label="Отправить" :disabled="!message.trim()" /></div>
      </form>
    </template>

    <template v-else-if="scenario === 'saas'">
      <div class="grid gap-4 sm:grid-cols-2">
        <B24Card v-for="plan in ['Команда', 'Компания']" :key="plan">
          <h2 class="mb-2 font-bold">{{ plan }}</h2>
          <B24Button :label="'Выбрать тариф «' + plan + '»'" @click="confirmation = plan" />
        </B24Card>
      </div>
      <p v-if="confirmation" role="status">Выбран демо-тариф «{{ confirmation }}».</p>
    </template>

    <B24Card v-else>
      <h2 class="mb-2 font-bold">{{ scenario === 'landing' ? 'Рабочее пространство команды' : 'Первый экран приложения' }}</h2>
      <B24Button :label="scenario === 'landing' ? 'Попробовать демо' : 'Проверить действие'" @click="confirmation = 'ok'" />
      <p v-if="confirmation" class="mt-2" role="status">Действие выполнено в демонстрационном режиме.</p>
    </B24Card>
  </div>
</template>
