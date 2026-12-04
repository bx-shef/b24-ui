/**
 * Продукты линейки для переключателя в шапке (bx-shef/b24-ui#116).
 * Без Nuxt-рантайма: компонент только рисует этот список, тест — test/utils/docs-family-switch.spec.ts.
 */

export interface FamilyProduct {
  /** Код продукта (data-product). */
  code: 'ui' | 'sdk' | 'icons'
  /** Подпись в переключателе. */
  label: string
  /** Адрес: свой сайт — путь, соседи — полный https-адрес. */
  to: string
  /** Что делает продукт — для подсказки и экранного диктора. */
  title: string
}

/** Продукт, на сайте которого мы находимся. */
export const CURRENT_PRODUCT: FamilyProduct['code'] = 'ui'

export const FAMILY_PRODUCTS: readonly FamilyProduct[] = [
  { code: 'ui', label: 'UI', to: '/', title: 'Bitrix24 UI — компоненты для приложений' },
  { code: 'sdk', label: 'JS SDK', to: 'https://b24-js-sdk.bx-shef.by/', title: 'B24 JS SDK — работа с REST API Битрикс24' },
  { code: 'icons', label: 'Icons', to: 'https://b24-icons.bx-shef.by/', title: 'B24 Icons — иконки в стиле Битрикс24' }
]
