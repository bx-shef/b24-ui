# Два экрана Air для ручной приёмки Play

[План](play-air-visual-plan.md) · [PR #547](https://github.com/bx-shef/b24-ui/pull/547)

Это ручные контрольные сборки. В ссылках лежит App.vue, без данных портала. Для проверки генерации открыть чистый Play отдельно и отправить запрос из соответствующего раздела. Сравнивать размер области предпросмотра внутри iframe, а не ширину браузера с открытым редактором. В браузере установить масштаб 100%, для замеров растянуть iframe на размер кадра.

## Локальная проверка

В Chromium проверены четыре комбинации. Использованы сборка REPL, локальные Vue и браузерный Tailwind вместо сетевой загрузки CDN. Отличия шрифта, темы и стилей кнопок нужно перепроверить на сайте.

| Экран | Кадр | Эталон | Контроль | Отклонения |
| --- | --- | --- | --- | --- |
| [Офисы](https://github.com/bx-shef/b24-ui/issues/462) | 996×561 | 904×525, x12 y7 | 904×521, x46 y20 | Окно центрировано. Вместо маскота и телефона собственный SVG с картой, меткой и панелью |
| [Каталог](https://github.com/bx-shef/b24-ui/issues/461) | 1440×900 | 560×700, x333 y95 | 560×700, x333 y95 | Совпадает рамка. Фон портала заменён градиентом, тексты и значки упрощены |
| Каталог | 390×844 | 370 с переполнением 198 | 370×700 без переполнения | Узкое содержимое сделано адаптивным |
| Офисы | 390×844 | Дополнительный сценарий | 390×541 | Действие доступно, окно закрывается |

Контрольные сценарии прошли на обеих ширинах. Промо открывается и закрывается по действию с локальным подтверждением. В каталоге «Создать приложение» включает тестовые данные. Ввести zzz, проверить отсутствие результатов, очистить, ввести «поч», открыть «Почта» и вернуться. Запрос «поч» сохранён, фокус на «Почта». Escape закрывает каталог.

## Проверка модели

Для каждого запроса сохранить статус, время, заголовок X-Play-Model при наличии и результат в редакторе. У готового шаблона и локального правила может не быть вызова провайдера. До изменения два запроса с чистого старта вернули HTTP 502 за 7,26 и 5,74 с. Причина не установлена. Отдельно проверить точечную правку контрольного примера и отмену. Сравнить App.vue до и после, повторить сценарий. Не засчитывать текстовое обещание, отказ, готовый шаблон или ручную сборку как успешную генерацию.

## Офисы

[Открыть контрольный пример в Play](https://b24-ui.bx-shef.by/play/?view=preview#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)

Собери промо «Офисы». Кнопка «Открыть» открывает одно окно. Слева три преимущества с иконками и пояснениями: офисы на карте, кто на месте, офис в профиле коллеги. Справа иллюстрация карты с меткой. Градиентная кнопка «Создать офис» закрывает окно и показывает локальное подтверждение. На телефоне все действия доступны.

Правка для проверки — Переименуй кнопку «Создать офис» в «Добавить офис». Остальное оставь как есть.

<details>
<summary>App.vue</summary>

```vue
<script setup lang="ts">
import { ref } from 'vue'
const created = ref(false)
const benefits = [
  ['home', 'Офисы компании на карте', 'В карточке офиса — адрес, часы работы и фото'],
  ['person-checks', 'Кто из коллег сейчас на месте', 'Видно, кто закреплён за офисом и кто уже сделал чекин'],
  ['user-profile', 'Офис в профиле коллеги', 'Его офис можно сразу открыть на карте']
]
</script>

<template>
  <main style="padding:20px">
    <B24PromoModal title="Офисы" :b24ui="{ content: 'office-window', root: 'office-layout', character: 'office-art', wrapper: 'office-copy', title: 'office-title', close: 'office-x' }">
      <B24Button label="Открыть" />
      <template #body>
        <ul class="benefits">
          <li v-for="[icon, title, description] in benefits" :key="icon">
            <span><B24Icon :name="'i-bx24-outline-' + icon" :size="21" /></span>
            <div><strong>{{ title }}</strong><p>{{ description }}</p></div>
          </li>
        </ul>
      </template>
      <template #actions="{ close }">
        <B24Button class="office-create" label="Создать офис" color="air-boost" size="lg" @click="created = true; close()" />
      </template>
      <template #character>
        <svg viewBox="0 0 440 380" width="100%" aria-hidden="true">
          <rect x="66" y="53" width="367" height="230" rx="20" fill="#0a2059" stroke="#859ff8" stroke-width="2"/>
          <path d="M95 72h73m12 0h42M112 94h84m30 0h132" stroke="#475caa" stroke-width="8" stroke-linecap="round"/>
          <g v-for="i in 4" :key="i" :transform="'translate(' + (97 + 83*(i-1)) + ',124)'">
            <rect width="76" height="7" rx="3" :fill="['#5ea2ff','#63d7fc','#9793ff','#49dbc0'][i-1]"/>
            <rect y="15" width="76" height="52" rx="6" fill="#b5caeb" opacity=".72"/>
            <rect y="76" width="76" height="35" rx="6" fill="#a5ade3" opacity=".55"/>
          </g>
          <g transform="rotate(-16 114 42)">
            <rect x="84" y="12" width="60" height="60" rx="17" fill="#62b4f5"/>
            <path d="M114 63Q83 26 114 22Q145 26 114 63" fill="white"/>
            <circle cx="114" cy="37" r="7" fill="#65acf0"/>
          </g>
          <path d="M44 218L123 190L211 222L282 194V316L211 349L123 317L44 346Z" fill="#e4f6ff" stroke="#82cbff" stroke-width="6" stroke-linejoin="round"/>
          <path d="M123 190V317L211 349V222Z" fill="#b3d8fb"/>
          <path d="M53 303L120 249L206 299L273 246" stroke="#599ae3" stroke-width="9" fill="none"/>
          <path d="M164 276C153 260 94 213 112 176C137 125 202 136 218 178C231 217 178 262 164 276" fill="#ffaa99" stroke="#ffccbe" stroke-width="7"/>
          <circle cx="165" cy="195" r="26" fill="#fff0e7"/>
          <g transform="rotate(14 345 295)">
            <rect x="310" y="260" width="70" height="70" rx="19" fill="#4acaaf"/>
            <path d="M328 295l13 12 22-27" fill="none" stroke="white" stroke-width="10" stroke-linecap="round"/>
          </g>
        </svg>
      </template>
    </B24PromoModal>
    <p role="status">{{ created ? 'Офис создан в примере' : '' }}</p>
  </main>
</template>

<style>
.office-create{padding:0 24px!important;display:inline-flex!important;height:44px!important;align-items:center;border:0!important;border-radius:28px!important;background:linear-gradient(105deg,#02c8d3,#2771ff 60%,#974cf7)!important;color:#fff!important;font-weight:600!important}.office-x{border:0!important;border-radius:50%!important;background:#ffffff17!important;color:white!important;padding:8px!important}
.office-window {background:radial-gradient(ellipse at 100% 0%,#8a50b2,transparent 61%),linear-gradient(135deg,#393e9e,#344db5 54%,#55459d)!important;border:4px solid #5674ce!important;max-width:904px!important;border-radius:32px!important;color:white}
.office-layout {display:flex;align-items:center;padding:44px!important;gap:0!important}
.office-copy {flex:1;min-width:0}
.office-title,.office-x {color:white!important}
.office-title {font-size:24px!important}
.benefits {padding:0;list-style:none;color:white;display:grid;gap:29px;margin:30px 0 54px;font-size:14px;line-height:1.4}
.benefits li {display:flex;gap:12px}
.benefits span {background:#ffffff25;border-radius:10px;display:grid;place-items:center;width:36px;height:36px;flex:none}
.benefits strong {display:block;font-size:16px;margin:5px 0 7px}
.office-art {width:47%!important}
@media(min-width:768px){.office-layout{min-height:min(517px,calc(100dvh - 48px))}.office-window{max-height:calc(100dvh - 24px)!important}}
@media(max-width:767px){.office-layout{flex-direction:column;padding:20px!important}.office-art{width:min(38vw,155px)!important}.benefits{gap:14px;margin:16px 0}.office-window{border-radius:24px 24px 0 0!important}}
</style>
```

</details>

## Каталог

[Открыть контрольный пример в Play](https://b24-ui.bx-shef.by/play/?view=preview#eNqVV92u28YRfpUxBUdSIeqH0pGOeSQ5PyiQACkSoLkzfbEil9LW1O52uZR4KgiwTy58Ud+0NwGKpkHf4KSxa/s4OX6F5Sv0SYolKYmkdOr0hhJ3Z3a+mflmdrgxPuG8vYqwYRvj0BWESwixjDgEiM4njiFDx5g6lCw5ExI24LIljyT2WkBxLL8h7pMWCOzDFnzBllBfRbjuUJfRUALjmMJEbzd8FIS4udvgjEcBktg7ufvHCIvLfKde3y+HGAl3Qej8pFKIA+xKwuixosuoRIRikW2NP//md1/+NsBLTOW0sZdCnIcwgUd19YO6TZ4nV+q63oK6+pu6Vu/UK/WLeqmuk6fJi/rjnYrAYRRIrbWLSqPRhMn04F97hYIIw8P09LZPAolFg0i81FL6ty3Zl2yNxWcoxI1mm1A3iDwcNtIYZNoVESnIstFsNsGGR4+bDkXhJXXBj2jmvU+o12jCxqFwiFgOYwJSRFjvoDUicp9BHQQ4hCmTfthOMfw+jSsTjTqhPJL15sO2z9wo1DrbI+vhgq0bFC2xDaEUhM5zJFm8CPVwnCYhjVvuXrr6ld/YZzBbb2YelNZgAvrwuzwgPqTGmx/0ZWGVHAHAQYg/oPVJEJSpU3/kIYlMxPnjevNR6sbjcnTGnaykpg516FjiJdesmGqD4yUiFNwAheHEMQIUUXeBRVprAADjT63B14yzFRawMpfMw4Gty2niGPrHMcDWaDGVE8fYAArInNpQDyUSst6CkHj4K98PsbThvAUuCwISEka/Rp5H6NyGXhe2+pCZNYhIekR+nA31JRJPsDTDBQ6CuhbLMWWoPo2kZBQCNMPBxDF0fehaUe/UrfrJMaBzkN45DLX88P0WwDjMy1Vgf+IY+9A7xj4oGY6C+VRvgZGHRWmtBGxlEn3gnjmOccD6vbpWr9W1eqmtsICJiWMgIkyJhSRIXDoGfOwGxH2iD9BU1l2k6NLB2he6GmBlauLsLObV5hi7lE0cI6WQYwAPkIsXLPCwNqp7jHqTPFM3oN4nT9WbNHz/TtvMG/XWMQAJgsw98A+KH0EMpWB0ngOcqr+oN8lVqnmTPLMG4zDi0/9893rc0X9gHHJEp+qv6lq9VT+qG3WrXo476eK4k530wYDfO3Tgjz6Ce8VoEJdp4hJzFlsDk0UyIBSbmcTdrlZyFGKXUQ+JS5MyE7kuprKYLt337kjVHmda5KfBuIKFobk8QvOdulY3ydPkz8lV8uL/Q5Tffuk1dYRs3DnB47FHVnv2502yQn9dANYpjks0SzvQxDHMnmNMN5vClbjdjjsLq3oQL9H33v7ScgwQLMDagEQy0hDUD8esg5Qn79LL8SdQ79WtulHXoH5Rr5KrNqSJ1GS9TZ5p8qlXJYXkW1C3ydUhuKD+pa7Vz6Beao3kKvlWvR93eBX0vqeUsO9ulADTuVwcxSx19sin79Wb5LnGom5T1PqhC+Bl6uHtsfHTDfAfyXNN2OQqLbEXWSR2DN6zYTfU1OsX+R19iq2d0h1xB439jIGcA6GFJD+ER4/Bhj1vwH6CLzNB/bLDm73ubq5Kv0OcN09w1SOrYuvu5L27uOYzJrGo9G5Tr1YbeNZrKg2prf6upyt1o8mj3qcceZs8y5tQSf+48xSZu0/LP9Wtep3ObFlSjgj8qpie4kSqh6Q7k3TcUAoWfzzQ/WDzZ/UqeXqXreJQm3aKi9Ike2BNBci4kwX8cNlWqTPuHEaIbOLo6JFjqqeSgqhDx6G8DPTfdiFpMEt93CwwmS+k3T/n8b3sGwBReeGRkAfo0iY0bZ5+gOOLdAQx9Uwb2roVYnHB82mjC72y/owJDwu7e7RkCuSRKLSr8sh9Mhcsop5d63ZHZ/6osJm2ZHu9IBIXVn1GpRmSP2G7Nyietc29hKz/7vw8hahgFPu+VTJagWuV4O78HpUMO7S9G/M2SyTmhNqmxrYXPzvjMXShC0tCG1Z/tW71+z0eNy+WhJp5InrdrrdaFLHpDCBhzjUUTGWjZ3U9PG/VrEF/NBq1auejBw9mHvSt+63aaPbAmg2b20Ou0yFvsyaeXNja7Nmwy+OWiwK30et2V2swweryuNm8yAFooVG3KOStFmBCr5eJ7Zzp9Xi850lKEP0wPSIyctsuC6IlvZgjbp/zuBLQvlXhS6xzqc/N5WYs/p9B6GdBmLnu0B+2atjzLd+HQfd+q4bPsOf7zerxC+SxtaaqzsJAP2q9kTU4swaDQ7w2v8KjQra6qYjdK0LVEFFwgIqDgPAQA5IgtBLMmJRs2aph5CN/1JIC0ZAjgamE4fn9ZuvI1/PMV9/3WzW/65/5brMSTqvP47xOalbXOrNmZZ8HPIbeULvcHw6GDyxreHA5L5RWsTuUw/CHKJTEvzR3XxAhRy42Z1iuMaan+oLO+ZDn8VsLxG39ODK52XMpxTdKq8OytOKhuB/w+EgR8uFX3x2b3O1e/3w46mnR/ILc/Epy6tou51R3VD9gaxtFkp3yL0/6Hr7FYzi/X0R9xuMLiWNpZh9umV4B3PQ3tk9EKE13QQIvbxemZDy1WRYMUFUuY9BetJi4giMD69B7zAD70u4Ny7EtsGZgDWbDs61DP15ij6DGEsVm1jUGfV34m0NvKx/Z5fG2hKDKlupdsb2LBJXED3m8zT6x8+vL2P4X6ST9Lw==)

Собери каталог приложений «Битрикс24 Вайбкод» в привязанном к кнопке окне. В шапке поиск и закрытие. В центре при пустой базе текст «Приложений коллег пока нет. Попросите их открыть доступ». Дай переключиться на список с приложениями Почта и Календарь, отфильтровать и открыть карточку. При возврате сохрани запрос и фокус. Внизу «Битрикс24.Маркетплейс». На телефоне ничего не обрезай.

Правка для проверки — Измени подсказку поля «Поиск приложений» на «Найти приложение». Остальное сохрани.

<details>
<summary>App.vue</summary>

```vue
<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
const open = ref(false)
const populated = ref(false)
const query = ref('')
const searching = ref(false)
const selection = ref('')
const container = ref<HTMLElement>()
const apps = ['Почта', 'Календарь']
const results = computed(() => populated.value ? apps.filter(item => item.toLowerCase().includes(query.value.toLowerCase().trim())) : [])
async function find() {
  searching.value = true
  await nextTick()
  container.value?.querySelector('input')?.focus()
}
async function show(name: string) {
  const index = results.value.indexOf(selection.value)
  selection.value = name
  await nextTick()
  if (name) container.value?.querySelector('h2')?.focus()
  else container.value?.querySelectorAll<HTMLElement>('[data-app]')[index]?.focus()
}
</script>

<template>
  <main class="launcher">
    <B24Popover v-model:open="open" :content="{ align: 'start', sideOffset: 8, collisionPadding: 10 }" :b24ui="{ content: 'market-shell' }">
      <B24Button label="Каталог" />
      <template #content>
        <section ref="container" class="market">
          <header>
            <B24Button v-if="selection" label="Назад" color="air-tertiary" @click="show('')" />
            <B24Input v-else-if="searching" v-model="query" placeholder="Поиск приложений" aria-label="Поиск приложений" />
            <strong v-else>Битрикс24<sup>◷</sup> <span>Вайбкод</span></strong>
            <B24Button v-if="!selection && !searching" icon="i-bx24-outline-search" aria-label="Поиск" color="air-secondary-no-accent" @click="find" />
            <B24Button v-else icon="i-bx24-outline-cross-m" aria-label="Закрыть" color="air-secondary-no-accent" @click="open = false" />
          </header>
          <div class="results">
            <h2 v-if="selection" tabindex="-1">{{ selection }}</h2>
            <p v-else-if="!populated" role="status">Приложений коллег пока нет. Попросите коллегу открыть вам доступ</p>
            <template v-else-if="!results.length">
              <p role="status">Ничего не найдено</p>
              <B24Button label="Очистить поиск" @click="query = ''; find()" />
            </template>
            <B24Button v-for="app in selection ? [] : results" :key="app" :label="app" data-app @click="show(app)" />
          </div>
        </section>
        <footer class="market-foot">
          <span>Битрикс24.Маркетплейс</span>
          <B24Button v-if="!populated" label="Создать приложение" @click="populated = true; find()" />
          <B24Button v-else label="Сбросить пример" @click="populated = searching = false; selection = query = ''" />
        </footer>
      </template>
    </B24Popover>
  </main>
</template>

<style>
.market-foot button{height:38px!important;display:inline-flex;align-items:center;padding:0 18px!important;border:0!important;border-radius:18px!important;background:#0075f7!important;color:white!important;font-size:14px!important}.market header button{border:0!important;background:#eff2f7!important;border-radius:12px!important;padding:7px!important}
.launcher{margin:-14px;padding:55px 0 0 min(23vw,331px);min-height:100dvh;background:linear-gradient(120deg,#243777,#8799bd 32%,#7b92b6)}
.market-shell{width:min(560px,calc(100vw - 20px));height:min(700px,calc(100dvh - 110px));padding:11px;display:flex;flex-direction:column;gap:8px;border-radius:32px!important;box-sizing:border-box;background:linear-gradient(130deg,#bcc6f6,#edf2ff 40%,#e5edff)!important;box-shadow:0 15px 45px #17245244}
.market{display:flex;flex-direction:column;min-height:0;flex:1;background:radial-gradient(ellipse at right bottom,#eafaf7,transparent 68%),linear-gradient(180deg,#fff,#f0f5fc);border-radius:23px;color:#20252b;box-shadow:0 4px 16px #36469226}
.market header,.market-foot{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}
.market header{padding:14px 17px 0 22px;font-size:19px}
.market header strong span{color:#138671}
.results{display:flex;flex-direction:column;gap:12px;min-height:0;overflow:auto;align-items:center;flex:1;padding:12px 8%;font-size:15px;text-align:center}
.results>*:first-child{margin-top:auto}
.results>*:last-child{margin-bottom:auto}
.market-foot{min-height:42px;padding-left:16px;font-size:13px;color:#424b65}
@media(max-width:430px){.launcher{padding-left:10px}.market-foot{justify-content:center;padding:0}.market header{padding:12px;font-size:16px}}
</style>
```

</details>
