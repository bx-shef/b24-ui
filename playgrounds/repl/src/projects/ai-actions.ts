// Локальный пример. Здесь можно подключить свой сервер после согласия пользователя.
// Не храните ключи в проекте Play. Код и файлы входят в общую ссылку.
export function shorten(text: string) {
  const words = text.trim().split(/\s+/)
  if (words.length < 2) return ''
  return words.slice(0, Math.ceil(words.length / 2)).join(' ') + '…'
}
