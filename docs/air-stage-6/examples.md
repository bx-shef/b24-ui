# Код примеров

[Отчёт](README.md)

## Limits.vue

```vue
<script setup lang="ts">
import { ref } from 'vue'
const expanded = ref(true)
const visible = ref(true)
const limits = [
  [9, 'За 5 часов', 'Через 1 ч 15 мин'],
  [5, 'За неделю', 'Через 6 д 20 ч'],
  [2, 'За месяц', 'Через 29 д 22 ч']
] as const
const plan = ref(false)
</script>
<template>
  <B24App>
    <main v-if="visible">
      <header>Агент Коворк/Код <button aria-label="Закрыть" @click="visible=false">×</button></header>
      <section class="plan">
        <h1>Free</h1>
        <B24Button label="Сменить тариф" color="air-secondary" @click="plan = !plan" />
        <p v-if="plan" role="status">Смена тарифа недоступна в демо</p>
      </section>
      <section class="limits">
        <h2>Лимиты</h2>
        <div class="columns">
          <div v-for="[value, period, reset] in limits" :key="period">
            <strong :style="{ '--fill': value + '%' }"><span>{{ value }} %</span></strong>
            {{ period }}<small>{{ reset }}</small>
          </div>
        </div>
      </section>
      <details :open="expanded" @toggle="expanded=($event.target as HTMLDetailsElement).open">
        <summary>Как работают лимиты</summary>
        С агентом можно работать в чате Битрикс24 на компьютере и телефоне, а также в приложении Битрикс24 Коворк/Код. Лимит у них общий. Агент тратит только ваш личный лимит, а не лимит компании. Подписка «БитриксGPT + Маркетплейс» лимит агента не увеличивает.
      </details>
    </main>
    <B24Button v-else label="Лимиты" @click="visible=true" />
  </B24App>
</template>
<style scoped>
main{max-width:421px;padding:16px;margin:auto;background:white;border-radius:16px;box-shadow:0 10px 20px #152c4c22;font-size:14px;color:#25354a}
header,summary{display:flex;justify-content:space-between;font-weight:600;align-items:center}
header{font-size:16px;height:23px}
header button{font-size:24px;font-weight:400;color:#939caa}
section,details{margin-top:12px;border-radius:14px;padding:16px}
.plan{background:linear-gradient(125deg,#218aff,#0077ff);padding:20px;color:white}
h1{font-size:20px;font-weight:600;margin:0 0 23px}
.plan button{background:white;color:#394558}
.limits{border:1px solid #ececec;padding-top:20px}
h2{font-weight:600}
.columns{display:grid;grid-template-columns:repeat(3,1fr);text-align:center;margin-top:18px;font-size:13px}
strong{display:grid;place-items:center;margin:0 auto 8px;width:68px;height:68px;border-radius:50%;background:conic-gradient(#4285eb var(--fill),#e5e5e5 0)}
strong span{background:white;border-radius:50%;width:58px;line-height:58px;font-weight:500}
small{display:block;font-size:11px;margin-top:6px;color:#657183}
details{background:#f6f9fa;font-size:12px;color:#6b7687;line-height:17px}
summary{color:#25354a;font-size:14px;cursor:pointer}
summary:after{content:'⌄'}
details[open] summary{margin-bottom:6px}
details[open] summary:after{transform:rotate(180deg)}
</style>
```

## Modes.vue

```vue
<script setup lang="ts">
import { ref } from 'vue'
const items = [
  ['Поиск', '', '◎'],
  ['Подключения', '', '∞'],
  ['Выбор роли', 'Агент Коворк/Код', '▣'],
  ['Исследование', 'Составляет план, ищет сведения по каждому пункту и готовит отчёт в PDF', '✧']
]
const selected = ref('Поиск')
const open = ref(true)
</script>
<template>
  <B24App>
    <main @keydown.esc="open=false">
      <div v-if="open" class="modes" role="group" aria-label="Режимы">
        <button v-for="[name, note, icon] in items" :key="name"
          :aria-pressed="selected===name" @click="selected=name;open=false">
          <span>{{ name }}<small v-if="note">{{ note }}</small></span>
          <span aria-hidden="true" class="check">{{ selected===name ? '✓' : '' }}</span>
          <span aria-hidden="true">{{ icon }}</span>
        </button>
      </div>
      <footer>
        <B24Button :label="selected" size="xs" color="air-secondary" :aria-expanded="open" @click="open=!open" />
        <span>◫ Сценарии</span><span>◷</span>
      </footer>
    </main>
  </B24App>
</template>
<style scoped>
main{width:min(100%,308px);padding:24px 12px 14px 16px;background:linear-gradient(#fff4fb,#b8a5cc);color:#34415a}
.modes{background:white;border-radius:18px;padding:10px 18px;box-shadow:0 8px 20px #14203233;position:relative}
.modes button{display:grid;grid-template-columns:1fr 24px 20px;width:100%;align-items:center;text-align:left;padding:8px 0;font-size:14px;line-height:21px}
.modes button:hover{background:#f3f8ff}
small{display:block;color:#8791a2;max-width:179px;font-size:11px;line-height:16px}
.check{color:#3979bb;font-size:19px}
.modes button span:last-child{color:#a7b1bb;font-size:18px}
footer{display:flex;align-items:center;gap:8px;margin:16px -10px -12px;padding:4px 10px;background:white;border-radius:12px;flex-wrap:wrap}
footer>*{border-radius:20px;border:1px solid #e3e7ef;padding:3px 8px;font-size:12px}
footer button{background:white;color:#3988be;border-color:#68a5da}
</style>
```
