<script setup>
import { ref, computed, watch } from 'vue'
const rights = { filterable: true, displayable: true, sortable: false, editable: false }
const statuses = ['Черновик', 'Снято с публикации', 'Опубликовано']
const fields = [
  ['status', 'Статус', statuses],
  ['region', 'Регионы', ['RU', 'BY', 'KZ']],
  ['type', 'Тип', ['REST API', 'Виджет']],
  ['count', 'Установок'],
  ['date', 'Дата версии'],
].map(([name, title, values]) => ({
  name,
  key: 'app.' + name,
  title,
  type: values ? 'enum' : name === 'date' ? 'date' : 'number',
  multiple: !!values,
  operators: values ? ['in'] : name === 'date' ? ['='] : ['between'],
  options: values?.map((label) => ({ label, value: label })),
  capabilities: rights,
  permissions: rights,
}))
const defaults = {
  applied: { logic: 'and', conditions: [] },
  visibleFields: fields.map((f) => f.key),
  summary: { tokens: [] },
}
const current = ref(defaults)
import { periodBounds } from './node_modules/@bxshefby/b24ui-nuxt/src/runtime/utils/filterPeriod.ts'
const params = new URLSearchParams(location.search)
const old = params.has('before'),
  screen = params.get('screen') || 'apps',
  list = screen === 'apps'
const names = [
  'Склад маяка',
  'SMS для курьеров',
  'Архив накладных',
  'Звонки диспетчеру',
  'Справочник маршрутов',
  'Доступ к рейсам',
  'Журнал экспедиций',
  'Сигнал SMS',
  'Обмен с витриной',
  'Конструктор заявок',
  'График дежурств',
  'Расчёт доставки',
]
const codes = [
  'harbor',
  'sms',
  'docs',
  'phone',
  'activity',
  'fields',
  'logbook',
  'signal',
  'shop',
  'landing',
  'calendar',
  'bills',
]
const icons = [
  'document',
  'chat-message',
  'file-check',
  'call-chat',
  'apps',
  'filter-1',
  'folder-info',
  'chats-1',
  'apps',
  'document',
  'calendar-1',
  'file-check',
]
const rows = names.map((name, i) => ({
  name,
  code: 'demo.' + codes[i],
  region: i % 3 === 1 ? ['RU', 'BY', 'KZ'] : i % 3 === 0 ? ['RU', 'BY'] : ['RU'],
  status: statuses[[0, 1, 0, 2, 1, 1, 0, 1, 0, 2, 2, 0][i]],
  type: i === 9 || i === 10 ? 'Виджет' : 'REST API',
  icon: icons[i],
  count: 120 + 17 * i,
  date: '2026-12-' + (10 + i),
}))
const page = ref(1),
  limit = 6,
  query = ref(''),
  selected = ref(null)
const matches = computed(() =>
  rows.filter((row) => {
    const q = current.value.search?.trim().toLowerCase() || ''
    return (
      (row.name + ' ' + row.code).toLowerCase().includes(q) &&
      current.value.applied.conditions.every(({ field, value }) => {
        const x = row[field.slice(4)]
        if (field === 'app.count')
          return (value.from == null || x >= value.from) && (value.to == null || x <= value.to)
        if (field === 'app.date') {
          const b = periodBounds(value, 'ru-RU')
          return !b || (x >= b.start && x < b.endExclusive)
        }
        return [x].flat().some((k) => [value].flat().includes(k))
      })
    )
  }),
)
const slice = computed(() => matches.value.slice((page.value - 1) * limit, page.value * limit))
function apply(s) {
  const tokens = s.summary.tokens.map(token => {
    const c = s.applied.conditions.find(item => item.field === token.field)
    const field = fields.find(f => f.key === token.field)
    if (!field || c?.operator !== "in" || !Array.isArray(c.value)) return token
    return { ...token, id: "cabinet:" + token.field, label: field.title + " · " + c.value.join(", ") }
  })
  current.value = { ...s, summary: { ...s.summary, tokens } }
  page.value = 1
}
const note = ref(false),
  issue = ref('Ошибка'),
  message = ref(''),
  details = ref(''),
  diag = ref(false),
  attachment = ref(''),
  error = ref(''),
  sent = ref(0),
  draft = ref(false)
function send() {
  if (!message.value.trim()) {
    error.value = 'Опишите ситуацию, чтобы команда смогла помочь'
    return
  }
  sent.value++
  draft.value = false
}
function file(e) {
  const f = e.target.files?.[0] || e.clipboardData?.files?.[0]
  if (f && f.type.startsWith('image/')) attachment.value = f.name
}
const target = ref('')
</script>
<template>
  <B24App>
    <div :class="['scene', screen, { old }]">
      <template v-if="old">
        <div v-if="screen === 'support'" class="paper legacy">
          <h2>Написать в «Маяк» <span>×</span></h2>
          <p>
            Команда «Маяка» принимает сообщения о сбоях и идеи для новых функций. Опишите ситуацию и приложите пример.
          </p>
          Тип обращения
          <div>🔘 Сбой в работе　 ◯ Пожелание</div>
          <h4>Что случилось? <em>*</em></h4>
          <div class="fake area">Например: нажал «Отправить на проверку» — ничего не произошло</div>
          <h4>Что показала система <span>необязательно</span></h4>
          <div class="fake">Сообщение системы</div>
          <h4><b>Снимок экрана</b></h4>
          <small
            >Скопируйте изображение и вставьте его сюда с помощью Ctrl+V или ⌘V.</small
          >
          <div>☑ Добавить диагностику</div>
          <small>Так мы узнаем версию браузера и код ошибки.</small>
          <p class="blue">　Указать участок　⌘⇧B</p>
          <small>Перед отправкой проверьте, что на снимке нет закрытых данных.</small>
          <footer>
            <B24Button label="Отмена" color="air-secondary" /><B24Button
              label="Отправить"
              color="air-primary"
            />
          </footer>
        </div>
        <template v-else>
          <section v-if="screen !== 'rows'" class="legacytop">
            <div class="news">
              <b>Обновление　 /　 Подготовьте карты к летнему сезону</b>
<p>С 1 июня к новым картам маршрутов нужно добавлять точку разгрузки. Координаты помогут водителям попасть к нужным воротам.</p>
<p>Откройте раздел «Маршруты», выберите склад и поставьте метку на карте. Проверьте адрес и укажите время работы площадки.</p>
<p>Ранее созданные карты остаются действительными. При следующем редактировании можно дополнить их координатами.</p>
<p>Если у склада несколько въездов, выберите тот, который открыт для грузового транспорта.</p>
<p>При возникновении вопросов свяжитесь с диспетчером.</p></div>
            <div class="ad">
              <div class="blue">✧　 МАЯК　 /　 ОБЗОР</div>
              <h2>Как прошла неделя?</h2>
              <p>Лис Финик соберёт отчёт о рейсах, доставках и задержках.</p>
              <B24Button label="Настроить сводку　 ›" color="air-primary" />
              <svg class="fox" viewBox="0 0 240 160" aria-hidden="true">
<circle cx="120" cy="85" r="71" fill="#fff3c5"/><path fill="#d96439" d="M58 8L108 48H149L193 8L180 81L125 142L68 83Z"/>
<path fill="#ff9147" d="M64 89L91 39L155 35L189 87L125 145Z"/>
<path fill="#fffbea" d="M53 85Q100 72 125 126Q143 76 195 84L125 145Z"/>
<path fill="#642e41" d="M113 123Q125 117 137 123L125 135Z"/>
<path stroke="#49223f" stroke-width="5" fill="none" stroke-linecap="round" d="M89 78q7-9 14 0M146 78q7-9 14 0"/>
<path fill="#fff" d="M29 47l4 11 11 4-11 4-4 11-4-11-11-4 11-4ZM207 95l4 12 12 4-12 4-4 12-4-12-12-4 12-4Z"/></svg>
            </div>
          </section>
          <div v-if="screen === 'notes'">
            <h2>Уведомления</h2>
            <center>
              <b>Уведомлений пока нет</b>
              <p>Здесь появятся ответы команды<br />кабинета на ваши обращения.</p>
            </center>
          </div>
          <div v-else>
            <header v-if="list">
              <h2>Приложения</h2>
              <B24Button color="air-primary" label="＋ Создать приложение" />
            </header>
            <div v-if="list" class="many">
              <div v-for="(v, i) in ['Статус', 'Тип', 'Регионы', 'Установок', 'Дата версии']">
                {{ v }}
                <div class="fake">
                  {{
                    [
                      'Все статусы　 ⌄',
                      'Все типы　 ⌄',
                      'Все регионы　 ⌄',
                      'от　　 —　 до',
                      'дд.мм.гггг　–　дд.мм.гггг',
                    ][i]
                  }}
                </div>
              </div>
            </div>
            <div v-if="list" class="fake">⌕　Поиск по названию…</div>
            <p v-if="list">Показано 12 из 12　<span class="blue right">Сохранить фильтр　　 Столбцы</span></p>
            <div class="paper">
              <div class="oldrow" v-if="list">
                ПРИЛОЖЕНИЕ ↕ <span>КОД ↕</span><span>ТИП ↕</span><span>РЕГИОНЫ</span><span>СТАТУС</span>
              </div>
              <div v-for="r in rows.slice(list ? 0 : 6, list ? 6 : 12)" class="oldrow">
                <div><B24Icon :name="'bx24:main-' + r.icon" :size="22" />　{{ r.name }}</div>
                <span>{{ r.code }}</span
                ><span>{{ r.type }}</span
                ><span>{{ r.region.join('　') }}</span
                ><span class="plain">{{ r.status }}</span>
              </div>
            </div>
            <center class="pages">≪　 ‹　 1　 <b>2</b>　 ›　 ≫</center>
          </div>
        </template>
      </template>
      <template v-else>
        <template v-if="screen === 'support'">
          <section class="paper compact" @paste="file">
            <template v-if="draft"
              ><h2>Черновик сохранён</h2>
              <p>Данные остаются в этой вкладке.</p>
              <B24Button label="Продолжить" @click="draft = false"
            /></template>
            <template v-else-if="sent"
              ><h2>Обращение создано</h2>
              <p>Демонстрация. Ничего не отправлено.</p></template
            >
            <template v-else>
              <header>
                <span class="kicker"><B24Icon name="bx24:main-chat-message" :size="20" /> Поддержка</span
                ><button aria-label="Закрыть форму" @click="draft = true">×</button>
              </header>
              <h2>Обращение в «Маяк»</h2>
              <div class="tabs">
                <button v-for="v in ['Ошибка', 'Пожелание']" :aria-pressed="issue === v" @click="issue = v">
                  {{ v }}
                </button>
              </div>
              <B24FormField
                :label="issue === 'Ошибка' ? 'Что случилось?' : 'Что улучшить?'"
                required
                :error="error || undefined"
                ><B24Textarea
                  v-model="message"
                  :rows="3"
                  class="w-full"
                  placeholder="Опишите ситуацию"
                  @update:model-value="error = ''"
              /></B24FormField>
              <details>
                <summary>Дополнительные сведения</summary>
                <B24Textarea class="w-full" v-model="details" placeholder="Что показала система?" />
              </details>
              <input ref="upload" type="file" accept="image/*" hidden @change="file" />
              <B24Button
                icon="i-bx24-main-attach"
                class="attach-shot"
                color="air-secondary"
                :label="attachment || 'Прикрепить скриншот'"
                @click="$refs.upload.click()"
              />
              <div class="consent">
                <B24Checkbox v-model="diag" label="Приложить диагностику" /><small
                  >Адрес страницы и ошибки браузера. По желанию.</small
                >
              </div>
              <footer>
                <B24Button label="Закрыть" color="air-secondary" @click="draft = true" /><B24Button
                  label="Отправить"
                  color="air-primary"
                  @click="send"
                />
              </footer>
            </template>
          </section>
        </template>
        <template v-else-if="screen === 'notes'">
          <header>
            <h1>Уведомления</h1>
            <span class="count">0 новых</span>
          </header>
          <div class="paper notice">
            <div class="tip"><B24Icon :size="25" name="bx24:main-info" /></div>
            <div>
              <h3>Новые правила для карт маршрутов</h3>
              <p>
                С 1 июня отмечайте точку разгрузки на новых картах. Старые карты продолжат работать.
              </p>
              <button class="blue" @click="note = !note">{{ note ? 'Свернуть ↑' : 'Подробнее ↓' }}</button>
              <p v-if="note">
                В «Маршрутах» выберите склад, отметьте грузовой въезд, проверьте адрес и часы работы. Старые карты можно дополнить при редактировании. Если нужна помощь, напишите диспетчеру.
              </p>
            </div>
          </div>
          <div class="paper empty">
            <div class="mail"><B24Icon name="bx24:main-bell" :size="42" /></div>
            <h2>Новых уведомлений нет</h2>
            <p>Здесь появятся ответы поддержки на ваши обращения.</p>
            <B24Button label="Мои обращения" color="air-primary" @click="target = 'Мои обращения'" />
          </div>
          <button class="agent" @click="target = 'Сводка'">
            <B24Icon name="bx24:main-apps" :size="24" /><b>Настроить сводку</b><span>→</span>
          </button>
        </template>
        <template v-else>
          <header>
            <h1>
              Приложения <span class="count">{{ rows.length }}</span>
            </h1>
            <B24Button
              label="Создать приложение"
              icon="i-bx24-outline-plus-l"
              color="air-primary"
              @click="target = 'Создать приложение'"
            />
          </header>
          <div class="paper table">
            <div class="bar">
              <B24FilterPanel
                :key="query"
                :model-value="current"
                :defaults="defaults"
                :fields="fields"
                @apply="apply"
              >
                <template #field="{ field, condition, update, invalid }"
                  ><B24FilterField
                    :field="field"
                    :model-value="condition"
                    @update:model-value="update"
                    @invalid="invalid" /></template
              ></B24FilterPanel>
              <button
                class="blue"
                @click="
                  apply(defaults);
                  query += 'r'
                "
              >
                Сбросить всё
              </button>
            </div>
            <div class="filters">
              <button
                v-for="s in ['Все', ...statuses]"
                :aria-pressed="
                  s === 'Все'
                    ? !current.applied.conditions.length
                    : current.applied.conditions.some((c) => c.field === 'app.status' && c.value.includes(s))
                "
                @click="
                  apply(
                    s === 'Все'
                      ? defaults
                      : {
                          ...defaults,
                          applied: {
                            logic: 'and',
                            conditions: [{ field: 'app.status', operator: 'in', value: [s] }],
                          },
                          summary: {
                            tokens: [
                              { id: 'field:app.status', kind: 'condition', label: s, field: 'app.status' },
                            ],
                          },
                        },
                  );
                  query += 's'
                "
              >
                {{ s === 'Черновик' ? 'Черновики' : s }}</button
              ><span>Найдено {{ matches.length }}</span>
            </div>
            <div class="row head">
              <span>Приложение</span><span>Регионы</span><span>Установки</span><span>Статус</span>
            </div>
            <button v-for="r in slice" :key="r.code" class="row" @click="selected = r">
              <div class="name">
                <span class="mark"><B24Icon :name="'bx24:main-' + r.icon" :size="25" /></span>
                <div>
                  {{ r.name }}<small>{{ r.code }} · {{ r.type }}</small>
                </div>
              </div>
              <div class="regions">{{ r.region.join(' · ') }}</div>
              <span class="installs">{{ r.count }}</span
              ><span :class="'pill p' + statuses.indexOf(r.status)">{{ r.status }}</span>
            </button>
            <div class="empty" v-if="!matches.length">
              <h2>Ничего не найдено</h2>
              <button
                class="blue"
                @click="
                  apply(defaults);
                  query += 'a'
                "
              >
                Очистить фильтр
              </button>
            </div>
            <footer v-else>
              <span
                >{{ (page - 1) * limit + 1 }}–{{ (page - 1) * limit + slice.length }} из
                {{ matches.length }}</span
              ><B24Button
                :disabled="page === 1"
                color="air-secondary"
                label="Назад"
                @click="page--"
              /><B24Button
                :disabled="page * limit >= matches.length"
                color="air-secondary"
                label="Далее"
                @click="page++"
              />
            </footer>
          </div>
        </template>
        <B24Slideover
          :open="!!target || !!selected"
          :title="target || selected?.name"
          side="right"
          :b24ui="{ content: 'md:max-w-md' }"
          @update:open="
            if (!$event) {
              target = '';
              selected = null
            }
          "
        >
          <template #body
            ><template v-if="selected"
              ><p>{{ selected.code }} · {{ selected.type }}</p>
              <p>Установок — {{ selected.count }}</p>
              <p>Дата версии — {{ selected.date }}</p></template
            >
            <p v-else>Демонстрационный раздел</p></template
          ></B24Slideover
        >
      </template>
    </div>
  </B24App>
</template>
