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
  'Импорт из клиент-банка',
  'SMS-ассистент',
  'Генератор документов',
  'Телефония REST',
  'Каталог действий CRM',
  'Блокировка полей',
  'Коннектор для CRM',
  'Колибри SMS',
  'Синхронизация с магазином',
  'Генератор лендингов',
  'Календарь встреч',
  'Счета и акты',
]
const codes = [
  'bank',
  'sms',
  'docs',
  'phone',
  'activity',
  'fields',
  'connect',
  'kolibri',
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
          <h2>Сообщить о проблеме или пожелании <span>×</span></h2>
          <p>
            Нашли ошибку или хотите что-то улучшить — напишите здесь, обращение уйдёт команде кабинета. Форма
            всегда под кнопкой в правом нижнем углу.
          </p>
          Тип обращения
          <div>🔘 Ошибка или неточность　 ◯ Пожелание</div>
          <h4>Что случилось? <em>*</em></h4>
          <div class="fake area">Например: нажал «Отправить на модерацию» — ничего не произошло</div>
          <h4>Что вы видите на экране <span>необязательно</span></h4>
          <div class="fake">Текст ошибки или что показано неверно</div>
          <h4><b>Снимок экрана</b></h4>
          <small
            >Вставьте скриншот из буфера (Ctrl+V или ⌘V). Он уйдёт команде в том виде, в котором вы его
            видите.</small
          >
          <div>☑ Приложить разметку экрана</div>
          <small>Поможет найти место ошибки. Значения полей ввода и секреты не отправляются.</small>
          <p class="blue">　Выделить место на экране　⌘⇧B</p>
          <small>С обращением уйдут адрес страницы, последние ошибки и запросы кабинета.</small>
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
              <b>ⓘ　 Проверка безопасности приложений — Режим мониторинга</b>
              <p>
                С 15 декабря в кабинете включается проверка безопасности приложений. Первое время она работает
                в тестовом режиме.
              </p>
              <p>
                При подаче серверного REST-приложения или новой версии сформируйте журнал проверки
                безопасности по нашей инструкции и загрузите его на шаге «Проверки». Приложениям с архивом
                журнал не нужен.
              </p>
              <p>
                В тестовом режиме журнал загружать нужно, но найденные риски не блокируют отправку на
                модерацию. О переходе к обязательной проверке сообщим заранее.
              </p>
              <p>Если будут вопросы, пишите в чат с модератором.</p>
              <p>Инструкция по формированию журнала будет в карточке на этапе загрузки журнала.</p>
            </div>
            <div class="ad">
              <div class="blue">✧　 МОЙ АГЕНТ</div>
              <h2>Меньше рутины. Больше продукта.</h2>
              <p>Подключите ИИ к кабинету: приложения, модерация, отзывы.</p>
              <B24Button label="Подключить своего агента　 ›" color="air-primary" />
              <div class="robot"><i></i></div>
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
              <div v-for="r in rows.slice(0, 8)" class="oldrow">
                <div><B24Icon :name="'bx24:main-' + r.icon" :size="22" />　{{ r.name }}</div>
                <span>{{ r.code }}</span
                ><span>{{ r.type }}</span
                ><span>{{ r.region.join('　') }}</span
                ><span class="plain">{{ r.status }}</span>
              </div>
            </div>
            <center class="pages">≪　 ‹　 <b>1</b>　 2　 ›　 ≫</center>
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
              <h2>Новое обращение</h2>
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
                <B24Textarea class="w-full" v-model="details" placeholder="Что вы видите на экране?" />
              </details>
              <input ref="upload" type="file" accept="image/*" hidden @change="file" />
              <B24Button
                icon="i-bx24-main-attach"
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
              <h3>Проверка безопасности приложений</h3>
              <p>
                С 15 декабря для серверных REST-приложений нужен журнал проверки. В тестовом режиме риски не
                блокируют модерацию.
              </p>
              <button class="blue" @click="note = !note">{{ note ? 'Свернуть ↑' : 'Подробнее ↓' }}</button>
              <p v-if="note">
                Загрузите журнал на шаге «Проверки» в версии приложения. Там же доступна инструкция. Для
                приложений с архивом журнал не нужен. Вопросы можно задать модератору.
              </p>
            </div>
          </div>
          <div class="paper empty">
            <div class="mail"><B24Icon name="bx24:main-bell" :size="42" /></div>
            <h2>Новых уведомлений нет</h2>
            <p>Здесь появятся ответы поддержки на ваши обращения.</p>
            <B24Button label="Мои обращения" color="air-primary" @click="target = 'Мои обращения'" />
          </div>
          <button class="agent" @click="target = 'Мой агент'">
            <B24Icon name="bx24:main-apps" :size="24" /><b>Подключить своего агента</b><span>→</span>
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
