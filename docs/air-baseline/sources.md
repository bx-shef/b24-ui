# Первые версии и проверки

[Отчёт](README.md) · [Ответы MCP](mcp.md)

Код сохранён текстом вне приложения. Извлекайте блоки по именам в пустой рабочий каталог рядом с локальным клоном библиотеки с именем ui. Не исполняйте автоматически произвольные блоки из Markdown. Для повторения нужны подготовленные зависимости библиотеки и playgrounds/vue, собранный модуль, сгенерированные типы Nuxt, Chromium в /usr/bin/chromium и Open Sans. Создайте локальный package.json с type module. В эксперименте node_modules указывает на ../ui/playgrounds/vue/node_modules.

1. Создайте каталоги src и out. Соберите через node_modules/.bin/vite build. Для проверки SFC в типах библиотеки выполните ../ui/node_modules/.bin/vue-tsc -p tsconfig.nuxt.json --noEmit. Отдельную проблему конфигурации Vue см. в отчёте.
2. Запустите node run.mjs и node actions.mjs из рабочего каталога. Первый сохраняет снимки, второй выводит OK / FAIL и пишет metrics.json. Проверяйте строки FAIL даже при коде выхода 0. Сеть подменена локальной выдачей dist. Сценарии показаны по адресам /?1 … /?5.
3. Для пар положите проверенные [оригиналы](../play-visual-cases.md) в ref под именами 1.jpg, 2.png, 3.jpg, 4.png, 5.png. Команда node pairs.mjs создаёт пять локальных сравнений. Не коммитьте оригиналы и пары.

В примере Offices.vue полные имена трёх иконок перенесены в массив. SHA-256 текущего блока с завершающим переводом строки — `ec375576786b4517336849d55a63f7d197177853ce6d47ef145379190a8a40d6`. Для сверки с журналом эксперимента используйте [исходную версию](https://github.com/bx-shef/b24-ui/blob/38fbe14e22fb0b1e664967042b455ffa671bbf60/docs/air-baseline/sources.md#srcofficesvue).

Контрольные суммы до первого запуска

```text
024b062ccf17dedc27a5deb274aeaeef447606cd64e754ec36c8f3d7f459b663  src/App.vue
cd1d6cfa2132c89e81b31cdd1a2872fbdea1ed2797805e9d20186ea2a200084e  src/Call.vue
0f3c8978647330196749a698c4b44ab5178fa249ebce2ed4bba01a7f1d22d356  src/Catalog.vue
6d31da4bf12d71f66651f6b7b1502635b74b32cc762ee154493c64795bc3d4d0  src/Delete.vue
039a963f0480862a9680ef2484c8cbd6b2ce9777554568983e0bb59076246c35  src/Offices.vue
88a1def3869765442e3f6217ab1e1c66e496d6c5a83b88c43bf7f49cde1dbc72  src/Rules.vue
```

## src/Catalog.vue

```vue
<script setup lang="ts">
import { nextTick, ref } from 'vue'
const open = ref(true)
const searching = ref(false)
const query = ref('')
const area = ref<HTMLElement>()
async function toggle(value: boolean) {
  searching.value = value
  query.value = ''
  await nextTick()
  area.value?.querySelector<HTMLElement>(value ? 'input' : 'button')?.focus()
}
</script>
<template>
  <main class="workspace">
    <aside>☰　 Битрикс24<br><br>Совместная работа<br>Мессенджер<br>Агент Коворк/Код<br>Лента<br>Документы<br>Диск<br>Почта<br>Проекты<br>Задачи<br>CRM<br>Онлайн-запись<br>Складской учёт<br>Маркетинг<br>Сайты и Магазины</aside>
    <section class="inbox"><div class="text-7xl mb-6">💬</div>Выберите чат и начните общение</section>
    <div class="anchor">
      <B24Popover v-model:open="open" :content="{ side:'bottom', align:'start', alignOffset:-18, sideOffset:4 }" :b24ui="{content:'air-catalog'}">
        <B24Button aria-label="Каталог" icon="i-bx24-outline-company" />
        <template #content>
          <div class="catalog">
            <article @keydown.esc.stop.prevent="searching ? toggle(false) : open = false">
              <header ref="area">
                <template v-if="searching">
                  <B24Input v-model="query" aria-label="Поиск" placeholder="Поиск" class="flex-1" />
                  <B24Button label="Назад" @click="toggle(false)" />
                </template>
                <template v-else>
                  <strong>Битрикс²⁴ <span style="color:#25c6ad">Вайбкод</span></strong>
                  <B24Button aria-label="Поиск" icon="i-bx24-outline-search" color="air-secondary-no-accent" class="rounded-full" @click="toggle(true)" />
                </template>
              </header>
              <div class="message">{{ query.trim() ? 'Ничего не найдено' : 'Приложений коллег пока нет. Попросите коллегу открыть вам доступ' }}</div>
            </article>
            <footer><span>Битрикс24.Маркетплейс</span><B24Button label="＋ Создать приложение" /></footer>
          </div>
        </template>
      </B24Popover>
    </div>
    <div v-if="open" class="fixed inset-0 bg-[#0a296f]/50 pointer-events-none" />
  </main>
</template>
<style>
.workspace{height:100dvh;background:linear-gradient(150deg,#584eca,#10316a);padding:40px 32px 20px 18%;position:relative}
.workspace aside{position:absolute;inset:10px auto 0 14px;color:white;line-height:45px}
.anchor{position:absolute;top:54px;left:24%}
.inbox{background:#edf8ff;height:100%;padding:28vh 0 0 54%;text-align:center;border-radius:12px}
.air-catalog{border-radius:30px!important;overflow:hidden;background:linear-gradient(40deg,#e1e2fded,#ffffffea 70%,#abffffde)!important;padding:0!important}
.catalog{width:min(574px,94vw);height:min(720px,calc(100dvh - 110px));padding:12px 12px 0;display:flex;flex-direction:column}
.catalog article{flex:1;position:relative;background:linear-gradient(#fff,#f2f8fcef);border-radius:23px;box-shadow:0 3px 12px #20317326}
.catalog header,.catalog footer{display:flex;align-items:center;justify-content:space-between;gap:6px}
.catalog header{padding:14px 16px 0 22px;font-size:19px}
.catalog footer{min-height:64px;padding-left:16px;font-size:14px}
.message{position:absolute;top:53%;left:50%;transform:translate(-50%,-50%);width:83%;text-align:center;font-size:15px}
</style>
```

## src/Offices.vue

```vue
<script setup lang="ts">
import { ref } from 'vue'
const open = ref(true)
const draft = ref(false)
const benefits = [
  ['i-bx24-outline-map','Офисы компании на карте','В карточке офиса — адрес, часы работы и фото'],
  ['i-bx24-outline-location','Кто из коллег сейчас на месте','Видно, кто закреплён за офисом и кто сделал чекин'],
  ['i-bx24-outline-person','Офис в профиле коллеги','Его офис можно сразу открыть на карте']
]
</script>
<template>
  <main class="min-h-screen bg-slate-400">
    <p v-if="draft" role="status">Новый офис · Черновик</p>
    <B24PromoModal v-model:open="open" title="Офисы" size="lg" character-position="end"
      :b24ui="{content:'office',root:'office-root',title:'text-white text-2xl',body:'text-white mt-8',character:'office-art',panelBody:'overflow-visible',contentWrapper:'overflow-visible'}">
      <B24Button v-if="!draft" label="Офисы" />
      <template #body>
        <div v-for="[icon,title,body] in benefits" :key="title" class="flex gap-3 mb-7 items-start">
          <B24Icon :name="icon" class="size-9 p-2 rounded-lg bg-white/15 shrink-0" />
          <div><b>{{ title }}</b><p class="text-sm mt-1">{{ body }}</p></div>
        </div>
        <B24Button label="Создать офис" color="air-boost" class="mt-6 px-6 min-h-11" @click="draft = true; open = false" />
      </template>
      <template #character>
        <svg viewBox="0 0 450 385" aria-hidden="true">
          <defs>
            <linearGradient id="skin" x2=".3" y2="1"><stop stop-color="#fff1dc"/><stop offset="1" stop-color="#ffaaa0"/></linearGradient>
          </defs>
          <rect x="50" y="45" width="397" height="246" rx="19" fill="#112257" stroke="#9baaff"/>
          <path d="M70 68H425M70 88H212" stroke="#3d558d" stroke-width="7" stroke-linecap="round"/>
          <g v-for="i in 4" :key="i" :transform="'translate('+(86*i)+',123)'">
            <rect width="78" height="6" rx="3" fill="#43c1cf"/>
            <rect v-for="j in 3" :key="j" y="12" :transform="'translate(0,'+((j-1)*46)+')'" width="78" height="39" rx="4" fill="#8ea0c6"/>
          </g>
          <g transform="translate(101 34) rotate(-16)"><rect x="-30" y="-30" width="60" height="60" rx="18" fill="#66b6f2"/><path d="M0 17Q-29-15 0-18Q29-15 0 17" fill="white"/><circle cy="-6" r="6" fill="#66b6f2"/></g>
          <g fill="url(#skin)"><ellipse cx="140" cy="361" rx="23" ry="18"/><ellipse cx="218" cy="360" rx="23" ry="18"/>
            <path d="M165 136C185 167 256 187 262 252Q300 350 180 353Q70 350 95 251Q99 205 136 183Q160 169 165 136"/>
          </g>
          <g fill="#251f44"><ellipse cx="146" cy="247" rx="7" ry="10"/><ellipse cx="220" cy="247" rx="7" ry="10"/>
          <rect x="207" y="284" rx="9" width="48" height="67" transform="rotate(19 230 315)"/></g>
          <path d="M168 261q15 16 31 0" stroke="#251f44" stroke-width="5" fill="none" stroke-linecap="round"/>
          <g fill="#ffbcad"><ellipse cx="201" cy="324" rx="20" ry="13"/><circle cx="255" cy="309" r="17"/></g>
          <path fill="#70bbf3" d="M13 200L100 229 76 315 0 285Z"/><path fill="white" d="M57 218L64 248 90 266 62 269 45 295 40 265 16 248 43 243Z"/>
          <g transform="translate(367 310) rotate(15)"><rect x="-34" y="-34" width="68" height="68" rx="20" fill="#54bdad"/><path d="M-17 0L-4 13 17-13" stroke="white" stroke-width="9" fill="none"/></g>
        </svg>
      </template>
    </B24PromoModal>
  </main>
</template>
<style>
.office{width:91vw!important;max-width:904px!important;border-radius:34px!important;background:linear-gradient(60deg,#384dba,#3542b0 47%,#8255ad)!important;border:4px solid #617ac973;overflow:visible!important;color:white}
.office-root{padding:48px 42px!important;min-height:min(514px,88dvh);position:relative}
@media(min-width:860px){.office{left:47%!important;top:48%!important}.office-art{position:absolute;width:50%!important;right:-7%;top:16%}.office-root>[data-slot=wrapper]{max-width:405px}}
</style>
```

## src/Rules.vue

```vue
<script setup lang="ts">
import { ref } from 'vue'
const open = ref(true)
const auto = ref(true)
const saved = ref('Универсальный скрипт звонка')
const draft = ref(saved.value)
const editing = ref(true)
const rules = ref([
  ['Приветствие и представление', 'Менеджер в начале звонка называет своё имя и компанию, приветствует клиента по имени и уточняет, удобно ли говорить сейчас. Например, вы просили расчёт отопления склада, удобно сейчас обсудить детали?'],
  ['Ссылка на заявку или повод звонка', 'Менеджер в первых репликах называет конкретный повод обращения: по какой заявке или просьбе клиента звонит (расчёт отопления склада, заявка на насосы, прайс). Это помогает собеседнику сориентироваться.'],
  ['Квалификация потребности вопросами', 'Менеджер задаёт уточняющие вопросы про объект и условия: тип и площадь помещения, наличие и срок монтажа, источник тепла, исходные данные, сроки. Фиксирует ключевые цифры.'],
  ['Конкретное предложение с моделью и ценой', 'Менеджер предлагает конкретную модель оборудования под запрос и называет стоимость за единицу с пояснением цены и условий доставки.'],
  ['Сроки и доставка','Обсудить срок поставки, условия оплаты и адрес доставки.'],
  ['Следующий шаг','Согласовать следующий контакт.']
])
function finish(commit: boolean) {
  if (commit && draft.value.trim()) saved.value = draft.value.trim()
  draft.value = saved.value
  editing.value = false
}
</script>
<template>
  <main class="min-h-screen bg-blue-800 text-white p-6 leading-[3rem]">☰　Битрикс24<br>Мессенджер<br>BitrixGPT<br>Лента<br>Документы<br>Диск<br>Почта<br>Проекты<br>Задачи<br>CRM</main>
  <B24Slideover v-model:open="open" :title="saved" :b24ui="{content:'rules',header:'px-6 py-3',body:'px-6 pt-3 overflow-y-auto',footer:'bg-white justify-center py-4'}">
    <template #header>
      <div class="flex gap-2 items-center w-full">
        <template v-if="editing">
          <input v-model="draft" aria-label="Название" class="min-w-0 flex-1 text-2xl border-b border-blue-500" @keyup.enter="finish(true)" @keydown.esc.stop.prevent="finish(false)">
          <B24Button size="xs" aria-label="Подтвердить" label="✓" @click="finish(true)" />
          <B24Button size="xs" aria-label="Отменить ввод" color="air-secondary-no-accent" label="×" @click="finish(false)" />
        </template>
        <button v-else class="flex-1 text-left text-2xl" @click="editing = true">{{ saved }}</button>
        <div class="automation"><span>Автообновление</span><B24Switch v-model="auto" aria-label="Автообновление" size="xs" /></div>
      </div>
    </template>
    <template #body>
      <section class="bg-white rounded-2xl p-6 w-full">
        <B24Button class="float-right" color="air-secondary-no-accent" label="＋ Добавить правило" @click="rules.push(['Новое правило',''])" />
        <h2 class="font-medium">💬 Как вести разговор</h2>
        <p class="text-description text-sm mb-4">Правила, которые менеджер должен соблюдать в разговоре с клиентом</p>
        <div v-for="([heading,body], index) in rules" :key="index" class="rule">
          <span>⠿</span>
          <B24Card class="flex-1 shadow-none"><h3 class="text-lg mb-2">{{ heading }}</h3><p class="text-sm leading-[1.35]">{{ body }}</p></B24Card>
          <button class="text-red-500 text-xl" :aria-label="'Убрать '+heading" @click="rules.splice(index,1)">♧</button>
        </div>
      </section>
    </template>
    <template #footer>
      <B24Button label="Сохранить" @click="finish(true); open=false" />
      <B24Button label="Отмена" color="air-tertiary" @click="finish(false); open=false" />
    </template>
  </B24Slideover>
</template>
<style>
.rules{background:#f6f9fa!important;max-width:1004px!important;border-radius:18px 18px 0 0!important}
@media(min-width:1024px){.rules{width:76vw!important;right:6.4vw!important;top:16px!important;height:calc(100dvh - 16px)!important;max-height:none!important}}
.automation{display:flex;align-items:center;gap:12px;padding:5px 9px;color:#8569c0;font-size:12px;border:1px solid #79bffe;border-radius:7px}
.rule{background:linear-gradient(60deg,#eff7ff,#f6f0ff,#fff6f4);border-radius:18px;display:flex;gap:10px;margin-bottom:10px;align-items:flex-start;padding:24px 14px;min-height:180px}
.rule>span,.rule>button{margin-top:20px}
</style>
```

## src/Delete.vue

```vue
<script setup lang="ts">
import { ref } from 'vue'
const open = ref(true)
const integration = ref(true)
const hooks = ref(['Заказы', 'Товары'])
const changes = ref(0)
function remove() {
  if (!integration.value) return
  integration.value = false
  hooks.value = []
  changes.value++
  open.value = false
}
</script>
<template>
  <div class="min-h-screen bg-[#cacccc]">
    <template v-if="!open">
      <output>Интеграций {{ Number(integration) }} · Вебхуков {{ hooks.length }} · Удалений {{ changes }}</output>
      <B24Button v-if="integration" label="Удалить" @click="open = true" />
    </template>
    <B24Modal v-model:open="open" title="Удалить интеграцию?" :sheet="false" :overlay="false"
      description="Интеграция перестанет работать. Все вебхуки, связанные с этой интеграцией, тоже будут удалены"
      :confirm="{ label:'Да, удалить', cancel:'Отмена' }"
      :b24ui="{content:'deletion',title:'text-lg',description:'text-sm',footer:'gap-3'}" @confirm="remove" />
  </div>
</template>
<style>
.deletion{width:min(420px,94vw)!important;max-width:none!important;top:46%!important;min-height:190px;border-radius:18px!important}
.deletion [data-slot=footer]{display:flex;flex-direction:row;padding:0 24px 24px}
.deletion [data-slot=footer] button{flex:1}
</style>
```

## src/Call.vue

```vue
<script setup lang="ts">
import { ref } from 'vue'
const sections = ['Резюме разговора','Расшифровка']
const expanded = ref([false,false])
const playing = ref(false)
const visible = ref(true)
function jump(i: number) {
  expanded.value[i] = true
  document.getElementById('block'+i)?.scrollIntoView({block:'nearest'})
}
</script>
<template>
  <div class="night">
    <main v-if="visible" class="report">
      <button class="absolute -left-10 top-4 bg-blue-500 rounded-l-full w-10 h-9" aria-label="Закрыть" @click="visible=false">×</button>
      <header class="sticky top-0">
        <h1 class="text-[22px] font-bold">Аренда переносного планетария</h1>
        <p class="text-sm mt-2 mb-4">Входящий звонок от <span class="text-sky-200">[TEST #1054] Учебная аренда планетария</span></p>
        <nav class="flex flex-wrap gap-2">
          <B24Button size="sm" color="air-secondary" :label="playing ? 'Ⅱ 0:01 / 1:01' : '▷ 0:00 / 1:01'" @click="playing=!playing" />
          <span>ⓘ Звонок</span>
          <a class="ml-auto" href="#score">Оценка разговора</a>
          <button v-for="(name,i) in sections" :key="name" @click="jump(i)">{{ name }}</button>
        </nav>
      </header>
      <section class="overflow-y-auto min-h-0 flex-1">
        <div id="score">
          <p>«переносной купол-планетарий», как в заявке, не «обсерватория». Уточнить: «Вам нужен купол-планетарий для выставки». Добавьте уточнение по площадке и дате: «На какую дату планируете выставку и есть ли в зале место под купол?». В конце зафиксируйте договорённость: «Итак, до пятницы вы замеряете ширину дверного проёма и сообщаете бригаде, я перезвоню в пятницу».</p>
          <div class="flex gap-5 mt-5 mb-auto">
            <span class="text-3xl">✨</span>
            <div class="flex-1 bg-white rounded-2xl px-5 text-gray-800">
              <details><summary class="py-4 cursor-pointer">✓　Выполнено по скрипту 2</summary>Приветствие и предложение</details>
              <p class="py-4 border-t border-gray-100">⊖　Не требовалось в этом скрипте 0</p>
            </div>
          </div>
          <div class="text-xs opacity-80 mt-4">⧉　 ♡　 ♢ <span class="float-right">вчера, 13:36</span></div>
        </div>
        <B24Card v-for="(name,i) in sections" :id="'block'+i" :key="name" :b24ui="{body:'p-0 sm:p-0'}" class="summary">
          <button class="flex items-center w-full px-6 gap-3 h-[72px] text-lg font-medium" :aria-expanded="expanded[i]" @click="expanded[i]=!expanded[i]">
            <span class="text-violet-500">{{ i ? '⇥' : '▤' }}</span>{{ name }}<span class="ml-auto">{{ expanded[i] ? '⌃' : '⌄' }}</span>
          </button>
          <p v-if="expanded[i]" class="p-6">{{ i ? 'Заказчик — Какой проём нужен для купола?' : 'Обсудили доставку и монтаж. Замеры в пятницу.' }}</p>
        </B24Card>
      </section>
      <footer class="text-center text-xs opacity-80">Ответы BitrixGPT могут быть неточны, проверяйте важную информацию</footer>
    </main>
  </div>
</template>
<style scoped>
.night{height:100dvh;padding:16px 0 0 min(9vw,64px);background:#0c2854}
.report{position:relative;display:flex;flex-direction:column;height:100%;color:white;background:radial-gradient(ellipse at 90% 0,#e18a92,#a05099 23%,transparent 58%),linear-gradient(148deg,#063796,#043797 47%,#3868c8 63%,#af68a1 73%,#372ba1 86%);padding:22px 22px 6px;border-radius:20px 20px 0 0}
nav{margin-bottom:10px}
nav>*{padding:4px 9px;border-radius:8px;color:white;background:#ffffff30;font-size:13px;line-height:20px}
#score{display:flex;flex-direction:column;background:#ffffff16;min-height:320px;border-radius:0 0 20px 20px;padding:0 24px 14px;font-size:15px;line-height:21px}
.summary{margin-top:18px;border-radius:20px;color:#15181b;background:white}
</style>
```

## src/App.vue

```vue
<script setup lang="ts">
import Catalog from './Catalog.vue'
import Offices from './Offices.vue'
import Rules from './Rules.vue'
import Delete from './Delete.vue'
import Call from './Call.vue'
const screen = [Catalog, Offices, Rules, Delete, Call][Number(location.search.slice(1)) - 1] || Catalog
</script>
<template><B24App><component :is="screen" /></B24App></template>
```

## src/main.ts

```ts
import './base.css'
import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import ui from '@bxshefby/b24ui-nuxt/vue-plugin'
import App from './App.vue'
const router = createRouter({ history: createWebHistory(), routes: [{ path: '/', component: App }] })
createApp(App).use(router).use(ui).mount('#app')
```

## src/base.css

```css
@import "tailwindcss" theme(static) source(none);
@import "@bxshefby/b24ui-nuxt";
@source "./";
@source "../node_modules/@bxshefby/b24ui-nuxt/dist";
body{margin:0;font-family:"Open Sans",Arial,sans-serif;color:#242930}
button{cursor:pointer}
```

## index.html

```html
<!doctype html><html lang="ru" class="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Air</title></head><body><div id="app" class="isolate" data-vaul-drawer-wrapper></div><script type="module" src="/src/main.ts"></script></body></html>
```

## vite.config.ts

```ts
import vue from '@vitejs/plugin-vue'
import ui from '@bxshefby/b24ui-nuxt/vite'
export default { plugins:[vue(),ui({colorModeInitialValue:'light'})],resolve:{dedupe:['vue','vue-router']},build:{minify:false}}
```

## env.d.ts

```ts
/// <reference types="vite/client" />
```

## tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "lib": [
      "ES2020",
      "DOM",
      "DOM.Iterable"
    ],
    "skipLibCheck": true,
    /* Bundler mode */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "preserve",
    /* Linting */
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,

    /* Aliases */
    "paths": {
      "#build/b24ui/*": [
        "./node_modules/.b24ui-nuxt/b24ui/*"
      ],
      "#imports": [
        "./node_modules/@bxshefby/b24ui-nuxt/dist/runtime/vue/stubs/vue-router"
      ]
    }
  },
  "include": [
    "env.d.ts",
    "src/**/*.ts",
    "src/**/*.tsx",
    "src/**/*.vue",
    "auto-imports.d.ts",
    "components.d.ts",
    "app.config.ts"
  ]
}
```

## tsconfig.nuxt.json

```json
{"extends":"../ui/tsconfig.json","compilerOptions":{"skipLibCheck":true,"noEmit":true},"include":["../ui/.nuxt/nuxt.d.ts","../ui/.nuxt/types/**/*.d.ts","src/**/*.vue","components.d.ts","env.d.ts"]}
```

## run.mjs

```js
import {chromium} from '../ui/node_modules/playwright-core/index.mjs'
import fs from 'node:fs'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
console.log(browser.version())
const sizes=[[1425,891],[996,561],[1329,936],[465,227],[703,928]]
async function page(i,mobile=false){
 const [width,height]=mobile?[390,844]:sizes[i-1]
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce',locale:'ru-RU'})
 p.on('pageerror',e=>console.log('error',e.message.slice(0,120)))
 await p.route('**/*',r=>{
 let u=new URL(r.request().url());if(u.hostname!=='localhost'||u.pathname.includes('..'))return r.abort()
 let path='dist'+(u.pathname==='/'?'/index.html':u.pathname)
 return fs.existsSync(path)?r.fulfill({path}):r.abort()
 })
 await p.goto('http://localhost/?'+i)
 await p.evaluate(()=>document.fonts.ready)
 await p.waitForTimeout(950)
 p.setDefaultTimeout(1600)
 return p
}
export {page,browser}
if(process.argv[1].endsWith('/run.mjs')){
 for(let mobile of [false,true])for(let i=1;i<=5;i++){
 const p=await page(i,mobile)
 const id=i+(mobile?'m':'')
 await p.screenshot({path:'out/'+id+'.png'})
 const info=await p.evaluate(()=>[document.documentElement.scrollWidth,...[...document.querySelectorAll('[role=dialog],button,[data-slot=content], [data-slot=footer], [data-slot=close], [data-slot=body]')].map(x=>[x.className.slice(0,18),x.dataset.slot,x.ariaLabel||x.innerText.slice(0,18),...[x.getBoundingClientRect()].flatMap(r=>[r.x,r.y,r.width,r.height].map(Math.round))])])
 console.log(id,JSON.stringify(info))
 await p.close()
 }
 await browser.close()
}
```

## actions.mjs

```js
import {browser,page} from './run.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const specs=[
 ['.air-catalog','.catalog article','.catalog button[aria-label="Поиск"]','.catalog footer button'],
 ['.office','.office-root [data-slot=message] .shrink-0','.office-art svg','.office-root [data-slot=message] button'],
 ['.rules','.automation','.rule','.rules [data-slot=footer]','.rules [data-slot=footer] button'],
 ['.deletion','.deletion [data-slot=footer] button:first-child','.deletion [data-slot=footer] button:last-child'],
 ['.report nav button','#score .bg-white','#block0','#block1']
]
let metrics={}
const assertVisible=async x=>x.first().waitFor({state:'visible'})
for(const mobile of [false,true]) for(let i=1;i<=5;i++){
 const id=i+(mobile?'m':'')
 const p=await page(i,mobile)
 const l=s=>p.locator(s).first()
 const b=name=>p.getByRole('button',{name,exact:true}).first()
 const act=async x=>mobile?x.tap():x.click()
 const check=async (name,fn)=>{try{await fn();console.log(id,name,'OK')}catch(e){console.log(id,name,'FAIL',e.message.slice(0,110))}}
 metrics[id]=await p.evaluate(s=>s.map(x=>{
 let e=document.querySelector(x);if(!e)return null
 let {x:a,y:b,width:w,height:h}=e.getBoundingClientRect()
 return [a,b,w,h].map(Math.round)
 }),specs[i-1])
 console.log(id,metrics[id].map(x=>x?.join(',')).join(' / '))
 if(i===1)await check('search',async()=>{
  await act(b('Поиск'));const input=p.getByRole('textbox')
  await assertVisible(input);assert(await input.evaluate(x=>x===document.activeElement))
  await input.fill('xyz');await assertVisible(p.getByText('Ничего не найдено'))
  await input.fill('');await act(b('Назад'));await assertVisible(b('Поиск'))
  assert(await b('Поиск').evaluate(x=>x===document.activeElement))
 })
 if(i===2){
  await check('create',async()=>{await act(b('Создать офис'));await assertVisible(p.getByText('Новый офис · Черновик'));assert.equal(await p.getByRole('status').filter({hasText:'Черновик'}).count(),1)})
  await p.reload();await p.waitForTimeout(800)
  await check('close',async()=>{await act(l('[data-slot=close]'));await l('.office').waitFor({state:'hidden'});assert.equal(await p.getByText('Новый офис · Черновик').count(),0)})
 }
 if(i===3)await check('title',async()=>{
  const field=p.getByLabel('Название',{exact:true})
  await field.fill('Проверка');await act(b('Подтвердить'))
  const panel=l('.rules [data-slot=body]')
  assert(await panel.evaluate(x=>{x.scrollTop=600;return x.scrollTop>0}))
  for(const el of [b('Проверка'),b('Сохранить')])assert(await el.evaluate(x=>{let r=x.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}))
  await act(b('Проверка'));await field.fill('Другое');await act(b('Отменить ввод'));await assertVisible(b('Проверка'));assert.equal(await p.locator('.rule').count(),6)
 })
 if(i===4)for(const mode of ['Отмена','close','Escape','Да, удалить'])await check(mode,async()=>{
  if(mode==='Escape')await p.keyboard.press('Escape')
  else await act(mode==='close'?l('[data-slot=close]'):b(mode))
  const removed=mode==='Да, удалить'
  await assertVisible(p.getByText(removed?'Интеграций 0 · Вебхуков 0 · Удалений 1':'Интеграций 1 · Вебхуков 2 · Удалений 0'))
  if(!removed){await p.waitForTimeout(400);await act(b('Удалить'));await p.waitForTimeout(450)}
 })
 if(i===5)await check('toggle',async()=>{
  const a=l('#block0 button'),c=l('#block1 button')
  for(const el of [a,c,a])await act(el)
  assert.equal(await a.getAttribute('aria-expanded'),'false');assert.equal(await c.getAttribute('aria-expanded'),'true')
  await assertVisible(p.getByText('Заказчик',{exact:false}));await act(c)
  assert.equal(await c.getAttribute('aria-expanded'),'false')
  assert((await l('nav button').innerText()).includes('0:00'))
  assert((await a.boundingBox()).y<(await c.boundingBox()).y)
 })
 await p.close()
}
fs.writeFileSync('metrics.json',JSON.stringify(metrics,null,2))
await browser.close()
```

## pairs.mjs

```js
import {chromium} from '../ui/node_modules/playwright-core/index.mjs'
import fs from 'node:fs'
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
const titles=['Каталог приложений','Офисы','Скрипт звонка','Удаление интеграции','Аналитика звонка']
for(let i=1;i<=5;i++){
 const p=await b.newPage({viewport:{width:1100,height:1000}})
 const img=f=>'data:image/'+(f.endsWith('jpg')?'jpeg':'png')+';base64,'+fs.readFileSync(f).toString('base64')
 await p.setContent(`<style>*{box-sizing:border-box}body{margin:0;font:16px "Open Sans";color:#233044}main{padding:14px 18px 18px;background:#f1f4f8;width:1100px}section{display:grid;grid-template-columns:1fr 1fr;gap:14px}img{display:block;width:100%;margin-top:8px}h3{margin:0 0 12px}</style><main><h3>AIR-0${i}　${titles[i-1]}</h3><section><div>Оригинал<img src="${img('ref/'+i+([1,3].includes(i)?'.jpg':'.png'))}"></div><div>Первая сборка Codex<img src="${img('out/'+i+'.png')}"></div></section></main>`)
 await p.locator('main').screenshot({path:'pair'+i+'.png'})
 await p.close()
}
await b.close()
```
