import type { Locale, Messages } from '../types/locale'
import en from '../locale/en'
import { translate } from './locale'

/** Translate progress safely for apps that still provide a locale without chatTurn messages. */
export function turnLabel(locale: Locale<Messages>, key: keyof NonNullable<Messages['chatTurn']>, count = 0) {
  const name = typeof key === 'string' && Object.hasOwn(en.messages.chatTurn!, key) ? key : 'error'
  return translate(`chatTurn.${name}`, { count }, locale.messages.chatTurn ? locale : en)
}
