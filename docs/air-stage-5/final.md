# После проверки · пять примеров

[Результаты](README.md) · [Как запустить](checks.md)

## Call.vue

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
          <B24Button size="sm" color="air-secondary" :label="playing ? 'Ⅱ 0:01 / 1:01' : '▸ 0:00 / 1:01'" @click="playing=!playing" />
          <span>ⓘ Звонок</span>
          <a class="ml-auto" href="#score">Оценка разговора</a>
          <button v-for="(name,i) in sections" :key="name" @click="jump(i)">{{ name }}</button>
        </nav>
      </header>
      <section class="overflow-y-auto min-h-0 flex-1">
        <div id="score">
          <p>«переносной купол-планетарий», как в заявке, не «обсерватория». Уточнить: «Вам нужен купол-планетарий для выставки». Добавьте уточнение по площадке и дате: «На какую дату планируете выставку и есть ли в зале место под купол?». В конце зафиксируйте договорённость: «Итак, до пятницы вы замеряете ширину дверного проёма и сообщаете бригаде, я перезвоню в пятницу».</p>
          <div class="criteria">
            <span class="spark" aria-hidden="true">✦</span>
            <div class="flex-1 bg-white rounded-2xl px-5 text-gray-800">
              <details><summary class="py-4 cursor-pointer"><span style="color:#19b97f">✓</span>　Выполнено по скрипту 2</summary>Приветствие и предложение</details>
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
.night{height:100dvh;padding:16px 0 0 min(10vw,65px);background:#0c2854}
.report{position:relative;display:flex;flex-direction:column;height:100%;color:white;background:radial-gradient(ellipse at 90% 0,#e18a92,#a05099 23%,transparent 58%),linear-gradient(148deg,#063796,#043797 47%,#3868c8 63%,#af68a1 73%,#372ba1 86%);padding:22px 22px 6px;border-radius:20px 20px 0 0}
nav{margin-bottom:10px}
nav>*{padding:4px 9px;border-radius:8px;color:white;background:#ffffff30;font-size:13px;line-height:20px}
#score{display:flex;flex-direction:column;background:#ffffff16;min-height:320px;border-radius:0 0 20px 20px;padding:0 24px 14px;font-size:15px;line-height:21px}
.summary{margin-top:18px;border-radius:20px;color:#15181b;background:white}

.report nav>*{padding:4px 7px;font-size:12px;white-space:nowrap}
.report nav button:first-child{width:96px}
.report nav{display:flex;gap:7px}
.criteria{display:flex;margin:10px 0 auto;gap:20px}
.spark{width:47px;text-align:center;font-size:32px;color:#ffe2a0;text-shadow:3px 4px 9px #00edff}
.criteria>div{flex:1;min-height:111px;background:white;padding:0 18px;color:#333;border-radius:16px}
.criteria summary{list-style:none}
.summary{overflow:hidden}
.summary :deep([data-slot=body]){padding:0!important}
.summary button{display:flex;height:72px;align-items:center;width:100%;padding:0 22px;gap:12px;font-size:17px}
@media(min-width:680px){.report nav{flex-wrap:nowrap}.report header{min-height:113px}#score{font-size:14px;line-height:21px}}
@media(max-width:679px){.report{padding:16px 10px 6px}.report nav{flex-wrap:wrap}.report nav a{margin:0}#score{padding:0 12px 14px}.criteria{gap:6px}.spark{width:22px;font-size:20px}.criteria>div{padding:0 10px}}


.report nav button:first-child{padding-inline:3px;font-variant-numeric:tabular-nums}
.report section{scroll-padding-bottom:12px}
@media(min-width:680px){.criteria{margin-top:31px}}
@media(max-width:679px){.report nav button:first-child{width:112px}.report footer{padding-top:6px}.summary button{font-size:16px;height:60px}.report nav>*{min-height:32px}}

</style>
```

## Catalog.vue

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
    <section class="inbox"><svg viewBox="0 0 280 180" aria-hidden="true">
        <rect x="8" y="10" width="174" height="150" rx="18" fill="#a2cef6"/>
        <rect x="16" y="38" width="158" height="114" rx="12" fill="white"/>
        <g v-for="y in [60,93,126]" :key="y"><circle cx="38" :cy="y" r="11" fill="#70a5d2"/><rect x="58" :y="y-5" width="78" height="10" rx="5" fill="#94b8e6"/></g>
        <path d="M202 18Q190 42 164 60C116 102 141 159 205 159S284 93 233 52Z" fill="#ffbaa3"/>
        <circle cx="173" cy="92" r="5"/><circle cx="219" cy="92" r="5"/>
        <path d="M184 102q12 13 24 0" fill="none" stroke="#35334c" stroke-width="4"/>
      </svg>Выберите чат и начните общение<small>Пригласите команду</small></section>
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
              <div role="status" class="message">{{ query.trim() ? 'Ничего не найдено' : 'Приложений коллег пока нет. Попросите коллегу открыть вам доступ' }}</div>
            </article>
            <footer><span>Битрикс24.Маркетплейс</span><B24Button color="air-primary" icon="i-bx24-outline-plus-m" label="Создать приложение" /></footer>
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
.anchor{position:absolute;top:44px;left:23.5%}
.inbox{background:#edf8ff;height:100%;padding:28vh 0 0 54%;text-align:center;border-radius:12px}
.air-catalog{border-radius:30px!important;overflow:hidden;background:linear-gradient(40deg,#e1e2fded,#ffffffea 70%,#abffffde)!important;padding:0!important}
.catalog{width:min(578px,94vw);height:min(720px,calc(100dvh - 110px));padding:12px 12px 0;display:flex;flex-direction:column}
.catalog article{flex:1;position:relative;background:linear-gradient(#fff,#f2f8fcef);border-radius:23px;box-shadow:0 3px 12px #20317326}
.catalog header,.catalog footer{display:flex;align-items:center;justify-content:space-between;gap:6px}
.catalog header{padding:14px 16px 0 22px;font-size:19px}
.catalog footer{min-height:64px;padding-left:16px;font-size:14px}
.message{position:absolute;top:53%;left:50%;transform:translate(-50%,-50%);width:83%;text-align:center;font-size:15px}

.workspace{padding:40px 26px 18px 18%;background:linear-gradient(160deg,#423dad,#041657)}
.inbox{background:linear-gradient(90deg,#f9faff 36%,#eefaff 36%);padding:30vh 0 0 39%}
.catalog footer{font-size:13px;padding-right:0}
.catalog footer button{width:184px;font-size:13px}
.catalog footer span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.catalog header strong{font-size:18px}
@media(max-width:600px){.catalog footer{padding-left:3px}.catalog header{padding-inline:10px}.workspace aside{display:none}}


.inbox{display:grid;place-content:start center;justify-items:center;font-size:15px}
.inbox small{margin:24px;background:#d6ebfa;border-radius:24px;padding:8px 18px}
.inbox svg{width:285px;max-width:100%;margin-bottom:28px}
.workspace aside{padding:10px 12px;width:15%;border-radius:18px;background:#ffffff18;font-size:14px}
.catalog footer button{padding-inline:4px;gap:3px}.catalog footer button span{font-size:13px}
@media(max-width:600px){.catalog footer{flex-direction:column-reverse;justify-content:center;min-height:94px}.catalog footer button{width:230px;min-height:42px}.catalog header button{min-height:42px}.inbox{display:none}}

</style>
```

## Delete.vue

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
      :b24ui="{content:'deletion',title:'text-lg font-semibold',description:'text-sm',footer:'gap-3'}" @confirm="remove" />
  </div>
</template>
<style>
.deletion{width:min(420px,94vw)!important;max-width:none!important;top:46%!important;min-height:190px;border-radius:18px!important}
.deletion [data-slot=footer]{display:flex;flex-direction:row;padding:0 24px 24px}
.deletion [data-slot=footer] button{flex:1}
.deletion [data-slot=title]{font-weight:600}
@media(max-width:440px){.deletion [data-slot=footer]{padding-top:14px}}
</style>
```

## Offices.vue

В примере Offices.vue полные имена трёх иконок перенесены в массив. SHA-256 текущего блока с завершающим переводом строки — `3de64a95e5c426a5e4f5eb76bcad279edfd0932f087503aa9dba14df30b96116`. Для сверки с журналом эксперимента используйте [исходную версию](https://github.com/bx-shef/b24-ui/blob/38fbe14e22fb0b1e664967042b455ffa671bbf60/docs/air-stage-5/final.md#officesvue).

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
      <B24Button v-if="!open && !draft" label="Офисы" />
      <template #body>
        <div v-for="[icon,title,body] in benefits" :key="title" class="benefit">
          <span class="shrink-0"><B24Icon :name="icon" class="size-5" /></span>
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

.office{border:4px solid #617ac973;background:radial-gradient(ellipse at 95% 5%,#8052aa,transparent 55%),linear-gradient(65deg,#3c52ab,#273cb6)!important;color:white}
.office-root [data-slot=title],.office-root [data-slot=body]{color:white!important}
.benefit{display:flex;gap:12px;font-size:16px;line-height:22px;margin-bottom:28px}
.benefit>span{background:#ffffff24;width:36px;height:36px;border-radius:10px;display:grid;place-items:center}
.benefit p{margin-top:5px;line-height:21px;font-size:15px}
.office-root [data-slot=message] button{width:149px;height:46px;background:linear-gradient(105deg,#127acd,#b252d1,#f29d82);color:white}
@media(min-width:860px){
.office{width:min(91vw,905px)!important;max-width:none!important;height:min(525px,96dvh);max-height:96dvh!important;left:46.7%!important;top:48%!important;border-radius:34px!important;overflow:visible!important}
.office-root{display:grid!important;grid-template-columns:minmax(0,1fr) 41%;padding:48px 44px 32px!important;gap:24px}
.office-art{grid-area:1/2;width:135%!important;max-width:none!important}
.office-root>[data-slot=wrapper]{grid-area:1/1;max-width:405px}
.office-root [data-slot=body]{margin-top:26px}
}
@media(max-width:859px){.office-root{flex-direction:column;padding:44px 20px 20px}.office-art{width:130px!important}.benefit{margin-bottom:16px}}


.office-root [data-slot=message] button{padding-inline:10px;font-size:15px}
.office-root [data-slot=title]{font-size:24px;line-height:32px}
@media(min-width:860px){
.office-root>[data-slot=wrapper]{justify-content:flex-start}
.office-art{transform:translate(-4px,13px)}
.benefit{margin-bottom:40px}
.office-root [data-slot=message] button{margin-top:34px}
}

</style>
```

## Rules.vue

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
      <div class="edit-title">
        <template v-if="editing">
          <input v-model="draft" aria-label="Название" class="min-w-0 flex-1 text-2xl border-b border-blue-500" @keyup.enter="finish(true)" @keydown.esc.stop.prevent="finish(false)">
          <B24Button size="xs" color="air-primary" aria-label="Подтвердить" icon="i-bx24-outline-check-m" @click="finish(true)" />
          <B24Button size="xs" aria-label="Отменить ввод" color="air-secondary-no-accent" icon="i-bx24-outline-cross-m" @click="finish(false)" />
        </template>
        <button v-else class="flex-1 text-left text-2xl" @click="editing = true">{{ saved }}</button>
        <div class="automation"><span>Автообновление</span><B24Switch v-model="auto" aria-label="Автообновление" size="xs" /></div>
      </div>
    </template>
    <template #body>
      <section class="bg-white rounded-2xl p-6 w-full">
        <B24Button class="float-right" color="air-secondary-no-accent" label="＋ Добавить правило" @click="rules.push(['Новое правило',''])" />
        <h2 class="font-medium"><B24Icon name="i-bx24-outline-chat-list"/> Как вести разговор</h2>
        <p class="text-description text-sm mb-4">Правила, которые менеджер должен соблюдать в разговоре с клиентом</p>
        <div v-for="([heading,body], index) in rules" :key="index" class="rule">
          <span>⠿</span>
          <B24Card class="flex-1 shadow-none"><h3 class="text-lg mb-2">{{ heading }}</h3><p class="text-sm leading-[1.35]">{{ body }}</p></B24Card>
          <button class="text-red-500 text-xl" :aria-label="'Убрать '+heading" @click="rules.splice(index,1)"><B24Icon name="i-bx24-outline-trashcan"/></button>
        </div>
      </section>
    </template>
    <template #footer>
      <B24Button color="air-primary" label="Сохранить" @click="finish(true); open=false" />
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

.edit-title{display:flex;width:100%;align-items:center;gap:8px}
.edit-title input{font-size:23px;border-bottom:1px solid #3996dc;min-width:0;flex:1}
.rules [data-slot=header]{min-height:80px}
.automation{margin-left:12px;min-width:166px;justify-content:space-between}
.rules [data-slot=footer]{padding:16px;gap:12px}
.rules [data-slot=footer] button:first-child{height:38px;width:107px}
.rule>div{background:white;border-radius:16px;min-width:0;flex:1}
.rule h3{font-size:16px}
.rule p{font-size:14px;line-height:20px}
@media(min-width:760px){.rules section>p{margin-bottom:12px}.rules section{padding-top:16px}.rules [data-slot=header]+[data-slot=body]{padding-top:0}}
@media(max-width:759px){.edit-title{flex-wrap:wrap}.edit-title input{font-size:16px}.automation{margin-left:auto}.rules section{padding:12px}.rule{padding:10px 6px;gap:4px}.rules section>button{float:none;margin-bottom:8px}}


.rules section h2{display:flex;align-items:center;gap:6px;line-height:24px}
.rules section h2>span{color:#1689fa}
.rules .rule>div{min-height:130px}
@media(min-width:760px){.rules section{padding-top:38px}}
@media(max-width:759px){
.edit-title input{flex-basis:65%}
.edit-title>button{min-height:40px;min-width:36px}.edit-title input{flex-basis:55%}
.rules [data-slot=footer]{display:flex;flex-direction:row;justify-content:center}
.rules [data-slot=footer] button{width:auto!important;flex:1;min-height:44px}
}

</style>
```
