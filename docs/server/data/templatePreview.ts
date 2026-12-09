import { templateSourceUrl } from '../../shared/templates'
import type { TemplateRecord } from '../../shared/templates'

/**
 * Живой пример — страница самого шаблона (решение владельца 07.12.2026, bx-shef/b24-ui#254): код, тексты
 * и картинки примера лежат в репозитории шаблона, документация только ведёт туда — на демо и на исходник
 * страницы на закреплённой ревизии. Копий примеров в docs нет (держит test/utils/docs-template-preview-source.spec.ts).
 */
export interface TemplatePreviewExample {
  /** Маршрут страницы на демо шаблона. */
  path: string
  /** Файл страницы в репозитории шаблона. */
  file: string
  title: string
  description: string
}

export const templatePreviewContent: Record<string, {
  description: string
  captureRevision: string
  desktop: string
  mobile: string
  scenario: { path: string, label: string, description: string }
  examples: TemplatePreviewExample[]
}> = {
  landing: {
    description: 'Готовый проект на Nuxt и Битрикс24 UI для сайта продукта или услуги. Внутри — посадочная «Пульс» с анимированным терминалом, блоками возможностей и показателей, отдельная страница акции с формой и пример ремонта комнаты с расчётом сметы.',
    captureRevision: 'de9e83197e965740f1d43ef3010444aa92b0a934',
    desktop: '/assets/templates/preview/landing-desktop.webp',
    mobile: '/assets/templates/preview/landing-mobile.webp',
    scenario: {
      path: '/offers',
      label: 'Попробовать акцию',
      description: 'Выберите предложение по монтажу кухни и отправьте тестовую заявку. Подтверждение появится в браузере.'
    },
    examples: [
      {
        path: '/renovation',
        file: 'app/pages/renovation.vue',
        title: 'Ремонт с понятной сметой',
        description: 'Рекламная посадочная одной услуги: расчёт стоимости по площади и пакету работ, сравнение комнаты до и после ремонта и тестовая заявка с подтверждением.'
      }
    ]
  }
}

/**
 * Примеры, которые есть на закреплённой ревизии шаблона. Признак — ссылка на страницу в `links` каталога
 * (docs/content/templates.yml): её добавляют вместе с новой `revision`, так что до этого пример не показывается
 * и не ведёт на страницу, которой на демо и в исходниках этой ревизии ещё нет.
 */
export function previewExamples(item: TemplateRecord, examples: readonly TemplatePreviewExample[]) {
  const source = templateSourceUrl(item)
  return examples.flatMap((example) => {
    const href = item.links?.find(link => link.to && URL.canParse(link.to) && new URL(link.to).pathname === example.path)?.to
    return href && source ? [{ title: example.title, description: example.description, href, source: `${source}/${example.file}` }] : []
  })
}
