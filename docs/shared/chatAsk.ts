/**
 * Вопрос из ссылки `?ask=<текст>` (запрос bx-shef/b24-ui#139: страницы иконок каталога b24-icons ведут сюда).
 * Текст только подставляется в поле ввода чата — отправляет человек сам. Это строка, не HTML.
 */
export const ASK_PARAM = 'ask'
export const ASK_MAX = 500

/** Значение параметра → текст для поля ввода, или `''`, если подставлять нечего. */
export function normalizeAsk(value: unknown): string {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string') {
    return ''
  }
  // управляющие символы (кроме переноса строки и табуляции) — прочь, пробелы по краям — прочь
  // eslint-disable-next-line no-control-regex
  const text = raw.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim()
  // обрезка по символам Юникода, а не по единицам UTF-16 (не рвать эмодзи)
  return Array.from(text).slice(0, ASK_MAX).join('').trim()
}
