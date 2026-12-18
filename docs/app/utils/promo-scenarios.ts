export const promoScenarios = [
  {
    id: 'welcome',
    label: 'Приветствие',
    title: 'Добро пожаловать в команду!',
    description: 'Начните с профиля. Добавьте фотографию и расскажите коллегам, чем вы занимаетесь.',
    object: 'Василёк из семи лепестков с градиентом от фиолетового через синий к бирюзовому.',
    motion: 'Лепестки раскрываются по очереди. Цветок делает оборот, по лепесткам проходит волна света. В конце цветок слегка покачивается.'
  },
  {
    id: 'announcement',
    label: 'Анонс функции',
    title: 'Новые напоминания',
    description: 'Выберите, за сколько минут до встречи получить уведомление.',
    object: 'Синий колокольчик с золотистым язычком и двумя дугами по бокам.',
    motion: 'Колокольчик раскачивается вокруг верхней точки. Дуги расходятся и затихают вместе с движением.'
  },
  {
    id: 'success',
    label: 'Успешный результат',
    title: 'Проект создан',
    description: 'Теперь можно пригласить коллег и распределить задачи.',
    object: 'Белая галочка на зелёном круге с полупрозрачным ореолом.',
    motion: 'Круг появляется с лёгким отскоком. Галочка прорисовывается слева направо. В конце круг один раз пульсирует.'
  }
] as const

export type PromoScenario = (typeof promoScenarios)[number]

export function getPromoScenarioPrompt(scenario: PromoScenario) {
  return [
    'Подготовь рабочее демо B24PromoModal для запуска в песочнице /play/. Верни блок json b24-promo-preview, чтобы я мог открыть окно и увидеть анимацию.',
    `Заголовок окна — ${scenario.title} Текст окна — ${scenario.description}`,
    `Объект — ${scenario.object}`,
    `Сценарий анимации — ${scenario.motion}`,
    'Сохрани заданное число деталей объекта.'
  ].join('\n\n')
}

export function findPromoScenario(prompt: string) {
  return promoScenarios.find(scenario => getPromoScenarioPrompt(scenario) === prompt.trim())
}

/** First-party artwork for the three built-in prompts when the model returns no usable preview. */
export const promoScenarioArtwork = {
  welcome: {
    motion: 'turn',
    shapes: [
      ...Array.from({ length: 7 }, (_, index) => {
        const angle = index * 2 * Math.PI / 7
        const point = (x: number, y: number) => [
          (120 + x * Math.cos(angle) - y * Math.sin(angle)).toFixed(1),
          (108 + x * Math.sin(angle) + y * Math.cos(angle)).toFixed(1)
        ].join(' ')

        return {
          d: `M ${point(0, -10)} C ${point(-28, -39)} ${point(-21, -67)} ${point(0, -86)} C ${point(21, -67)} ${point(28, -39)} ${point(0, -10)} Z`,
          fill: 'gradient',
          motion: 'reveal',
          delay: index * 0.16
        }
      }),
      { d: 'M 107 108 a 13 13 0 1 0 26 0 a 13 13 0 1 0 -26 0 Z', fill: '#64E1F3', motion: 'pulse' },
      { d: 'M 50 107 Q 110 52 181 103', stroke: '#FFFFFF', strokeWidth: 7, motion: 'shine', delay: 1.2 }
    ]
  },
  announcement: {
    motion: 'swing',
    shapes: [
      { d: 'M 109 46 a 11 11 0 1 0 22 0 a 11 11 0 1 0 -22 0 Z', fill: '#2365CE' },
      { d: 'M 102 153 a 18 18 0 1 0 36 0 a 18 18 0 1 0 -36 0 Z', fill: '#FFB434' },
      { d: 'M 66 98 a 54 54 0 0 1 108 0 c 0 35 18 35 18 47 a 11 11 0 0 1 -11 11 H 59 a 11 11 0 0 1 -11 -11 c 0 -12 18 -12 18 -47 Z', fill: '#3289F9' },
      { d: 'M 87 94 q 2 -19 21 -27', stroke: '#99DCFF', strokeWidth: 10 },
      { d: 'M 45 53 Q 25 75 25 105', stroke: '#449BFA', strokeWidth: 8, motion: 'ripple' },
      { d: 'M 195 53 Q 215 75 215 105', stroke: '#449BFA', strokeWidth: 8, motion: 'ripple' }
    ]
  },
  success: {
    shapes: [
      { d: 'M 28 108 a 92 92 0 1 0 184 0 a 92 92 0 1 0 -184 0 Z', fill: '#12B99A', opacity: 0.14 },
      { d: 'M 48 108 a 72 72 0 1 0 144 0 a 72 72 0 1 0 -144 0 Z', fill: '#098C79', motion: 'pop' },
      { d: 'M 82 108 l 26 26 51 -54', stroke: '#FFFFFF', strokeWidth: 14, motion: 'draw', delay: 0.9 }
    ]
  }
}
