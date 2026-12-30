import type { NavigationMenuItem } from '@bxshefby/b24ui-nuxt'
import { createSharedComposable } from '@vueuse/core'
import { showcaseListed } from '../../shared/showcase'
import { VIBECODING_PATH } from '../../shared/vibecoding'

/** Посадочная разработки на заказ (решение владельца 29.11: пункт «Ресурсы» ведёт сюда). */
const OFFER_URL = 'https://offer.bx-shef.by/'

const _useHeader = () => {
  const route = useRoute()
  const hasCases = showcaseListed && useRuntimeConfig().public.showcase.length > 0

  const tgLink = computed(() => 'https://t.me/bitrix24apps')
  // Сайт русскоязычный: документация REST API — русская, одна и та же на сервере и в браузере.
  const b24DocsLink = computed(() => 'https://apidocs.bitrix24.ru/')

  const desktopLinks = computed<NavigationMenuItem[]>(() => [
    {
      label: 'Документация',
      to: '/docs/getting-started/',
      active: route.path.startsWith('/docs/getting-started')
    },
    {
      label: 'Шаблоны',
      to: '/templates/'
    },
    ...(hasCases
      ? [{
          label: 'Решения',
          to: '/showcase/',
          active: route.path.startsWith('/showcase')
        }]
      : []),
    {
      label: 'Создать с AI',
      to: VIBECODING_PATH
    },
    {
      label: 'Ресурсы',
      type: 'trigger',
      children: [
        {
          label: 'Bitrix24 UI',
          description: 'Vue-компоненты для приложений Битрикс24',
          icon: 'i-bx24-outline-form',
          to: '/'
        },
        {
          label: 'B24 JS SDK',
          description: 'для работы с REST API Bitrix24 в приложениях',
          icon: 'i-bx24-outline-developer-resources',
          to: 'https://b24-js-sdk.bx-shef.by/',
          target: '_blank'
        },
        {
          label: 'B24 Icons',
          description: 'Оформляйте приложения в стиле Bitrix24.',
          icon: 'i-bx24-outline-barcode',
          to: 'https://b24-icons.bx-shef.by/',
          target: '_blank'
        },
        {
          label: 'Запрос на разработку',
          description: 'Разработка приложений и доработок для Битрикс24 на заказ',
          icon: 'i-bx24-outline-complete-task-list',
          to: OFFER_URL,
          target: '_blank'
        },
        {
          label: 'Сообщество',
          description: 'Bitrix24 UI в Telegram',
          icon: 'i-bx24-outline-earth',
          to: tgLink.value,
          target: '_blank'
        },
        {
          label: 'REST API',
          description: 'REST API Bitrix24 и приложения Маркета',
          icon: 'i-bx24-common-service-bitrix24',
          to: b24DocsLink.value,
          target: '_blank'
        }
      ]
    }
  ])

  const mobileLinks = computed<NavigationMenuItem[]>(() => [
    {
      label: 'Начало работы',
      to: '/docs/getting-started/',
      icon: 'i-bx24-outline-play-l',
      active: route.path.startsWith('/docs/getting-started')
    },
    {
      label: 'Компоненты',
      to: '/docs/components/',
      icon: 'i-bx24-outline-developer-resources',
      active: route.path.startsWith('/docs/components')
    },
    {
      label: 'Композаблы',
      to: '/docs/composables/',
      icon: 'i-bx24-editor-viewmode-code',
      active: route.path.startsWith('/docs/composables')
    },
    {
      label: 'Типографика',
      to: '/docs/typography/',
      icon: 'i-bx24-editor-formatting',
      active: route.path.startsWith('/docs/typography')
    },
    {
      label: 'Шаблоны',
      to: '/templates/',
      icon: 'i-bx24-outline-form'
    },
    ...(hasCases
      ? [{
          label: 'Решения',
          to: '/showcase/',
          active: route.path.startsWith('/showcase'),
          icon: 'i-bx24-outline-form'
        }]
      : []),
    {
      label: 'Создать с AI',
      to: VIBECODING_PATH,
      icon: 'i-bx24-outline-ai-stars'
    },
    {
      label: 'B24 JS SDK',
      to: 'https://b24-js-sdk.bx-shef.by/',
      icon: 'i-bx24-outline-developer-resources',
      target: '_blank'
    },
    {
      label: 'B24 Icons',
      to: 'https://b24-icons.bx-shef.by/',
      icon: 'i-bx24-outline-barcode',
      target: '_blank'
    },
    {
      label: 'Запрос на разработку',
      to: OFFER_URL,
      icon: 'i-bx24-outline-complete-task-list',
      target: '_blank'
    },
    {
      label: 'GitHub',
      to: 'https://github.com/bx-shef/b24-ui',
      icon: 'i-bx24-social-github',
      target: '_blank',
      b24ui: {
        linkLeadingIcon: 'size-[20px] ms-[4px] me-[4px]'
      }
    }
  ])

  return {
    desktopLinks,
    mobileLinks,
    b24DocsLink,
    tgLink
  }
}

export const useHeader = /* @__PURE__ */ createSharedComposable(_useHeader)
