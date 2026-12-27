// Old studio links select reviewed fields and policies. They cannot
// supply markup, Vue expressions, draft values or arbitrary attribute names.
export const labels = {
  name: 'Название', phone: 'Телефон', email: 'Рабочая почта', comment: 'Комментарий',
  address: 'Адрес', site: 'Сайт', tax: 'ИНН', contact: 'Контактное лицо', mobile: 'Мобильный телефон'
}
export type Key = keyof typeof labels
export type Field = { id: Key, label: string, required: boolean, extra: boolean }
export type Layout = { fields: Field[], list: boolean, filter: boolean, promo: boolean, wide: boolean }

function key(value: unknown): Key {
  if (typeof value !== 'string' || !Object.hasOwn(labels, value)) throw new Error('Неизвестное поле')
  return value as Key
}
function field(id: Key): Field {
  return { id, label: labels[id], required: false, extra: false }
}
export function initialLayout(): Layout {
  return { fields: [field('name'), field('phone'), field('comment')], list: false, filter: false, promo: false, wide: false }
}

export function serializeLayout(layout: Layout) {
  return [layout.list, layout.filter, layout.promo, layout.wide].map(Number).join('') + '-'
    + layout.fields.map(f => f.id + Number(f.required) + Number(f.extra)).join('-')
}

export function parseLayout(raw: string) {
  if (raw.length > 150) throw new Error('Слишком длинная схема')
  const [flags, ...items] = raw.split('-')
  const fields = items.map((item) => {
    const id = key(item.slice(0, -2))
    return { ...field(id), required: item.at(-2) === '1', extra: item.at(-1) === '1' }
  })
  const layout = { fields, list: flags![0] === '1', filter: flags![1] === '1', promo: flags![2] === '1', wide: flags![3] === '1' }
  const ids = new Set(fields.map(f => f.id))
  if (!ids.has('name') || fields.length !== ids.size || serializeLayout(layout) !== raw || (layout.filter && !layout.list)) throw new Error('Проверьте ссылку на форму')
  return layout
}
