<script setup lang="ts">
import { ref } from 'vue'
import Confirmation from '../Confirmation.vue'

const { id, broken } = (window as typeof window & { airCase: { id: string, broken: boolean } }).airCase
const name = ref('')
const count = ref(0)
const expanded = ref(false)
</script>

<template>
  <Confirmation v-if="id === 'K3'" />
  <main v-else class="screen">
    <section class="card" :class="{ broken }">
      <template v-if="id === 'V1' || id === 'K1'">
        <h1>Карточка компании</h1>
        <label>Компания
          <B24Input v-model="name" placeholder="Название компании" />
        </label>
        <div class="actions">
          <B24Button label="Сохранить" color="air-primary" @click="count++" />
          <span v-if="id === 'V1'" role="status">{{ count ? 'Сохранено' : 'Есть изменения' }}</span>
        </div>
        <output>Сохранений {{ count }}</output>
      </template>
      <template v-else-if="id === 'V2' || id === 'K2'">
        <h1>Мои приложения</h1>
        <template v-if="id === 'K2'">
          <p :class="{ compact: !expanded }">
            Здесь будут приложения, доступные сотрудникам вашей компании.
          </p>
          <B24Button :aria-expanded="expanded" label="Подробнее" color="air-secondary-no-accent" @click="expanded = !expanded" />
        </template>
        <p v-else>
          В каталоге пока нет приложений.
        </p>
        <div class="actions">
          <B24Button label="Создать приложение" color="air-primary" @click="count++" />
        </div>
        <output>Черновиков {{ count }}</output>
      </template>
      <template v-else-if="id === 'V3'">
        <h1>Аналитика звонка</h1>
        <div class="panel">
          <div class="scroll">
            <div class="summary">
              <strong>Резюме разговора</strong>
              <p>Обсудили условия поставки и дату следующей встречи.</p>
            </div>
            <B24Button label="Расшифровка" color="air-secondary" :aria-expanded="expanded" @click="expanded = !expanded" />
          </div>
          <footer>Проверьте важные данные</footer>
        </div>
        <output v-if="expanded">
          Заказчик согласовал встречу.
        </output>
      </template>
    </section>
  </main>
</template>

<style scoped>
.screen { min-height: 100dvh; padding: 40px 16px; background: linear-gradient(120deg, #e0f5ff, #edeafa); color: #202f44; }
.card { max-width: 480px; margin: auto; background: white; padding: 22px; border-radius: 20px; }
h1 { font-size: 22px; font-weight: 600; margin-bottom: 20px; }
label { display: grid; gap: 6px; }
.actions { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; margin-top: 20px; position: relative; }
output { display: block; margin-top: 16px; color: #40546c; font-size: 14px; }
[role=status] { padding: 10px 14px; background: #fff2cd; color: #754900; border-radius: 10px; font-size: 13px; }
.broken [role=status] { position: absolute; left: 0; }
.compact, .broken .actions :deep([data-slot=labelInner]) { display: block; width: 116px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.panel { position: relative; height: 240px; }
.scroll { height: 200px; overflow: auto; padding-bottom: 32px; }
.summary { height: 144px; padding: 14px; }
.summary p { margin-top: 8px; }
.scroll button { width: 100%; height: 48px; }
footer { position: absolute; bottom: 0; width: 100%; background: #e6f4ff; text-align: center; line-height: 40px; font-size: 14px; }
.broken .scroll { height: 240px; }
.broken .summary { height: 176px; }
</style>
