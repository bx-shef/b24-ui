export const scenarios = [
  'starter', 'starter-vue', 'dashboard', 'dashboard-vue', 'docs', 'landing', 'saas', 'chat', 'calendar', 'editor', 'chat-vue'
] as const

export type Scenario = typeof scenarios[number]

export const deals = [
  { id: 1, title: 'Продление договора', stage: 'В работе', amount: 1800 },
  { id: 2, title: 'Внедрение CRM', stage: 'Новая', amount: 4500 },
  { id: 3, title: 'Обучение команды', stage: 'Завершена', amount: 900 }
]

export const articles = [
  { title: 'Начало работы', body: 'Выберите сценарий и пройдите его на демонстрационных данных.' },
  { title: 'Подключение портала', body: 'Подключение портала вынесено в отдельный этап после проверки интерфейса.' }
]
