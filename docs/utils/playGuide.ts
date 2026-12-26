// Only canonical names from the inventory reach this resolver.
import { kebabCase } from 'scule'

const typography: Record<string, string[]> = {
  'headers-and-text': ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'A', 'Strong', 'Em', 'Blockquote', 'Hr'],
  'lists-and-tables': ['Table', 'Tr', 'Th', 'Td', 'Tbody', 'Thead', 'Ul', 'Ol', 'Li'],
  'images-and-embeds': ['Img'],
  'callout': ['Note', 'Caution', 'Warning', 'Tip'],
  'accordion': ['AccordionItem'],
  'tabs': ['TabsItem'],
  'code': ['Pre', 'CodeIcon']
}

const legacy = /^B24(?:Navbar(?:Divider|Section|Spacer)?|Sidebar(?:Layout|Body|Footer|Header|Heading|Section|Spacer))$/

export function componentPage(tag: string) {
  if (tag.startsWith('Prose')) {
    if (tag === 'ProseScript') return
    const name = tag.slice(5)
    const slug = Object.entries(typography).find(([, names]) => names.includes(name))?.[0] ?? kebabCase(name)
    return { section: 'typography', slug }
  }
  if (legacy.test(tag)) return { section: 'components', slug: 'sidebar-layout' }
  if (['B24ContextMenuContent', 'B24DropdownMenuContent', 'B24Icon', 'B24LinkBase', 'B24ModalDialogClose', 'B24OverlayProvider', 'B24Toaster'].includes(tag)) return
  return { section: 'components', slug: kebabCase(tag.slice(3)) }
}

export function typographyHeading(tag: string) {
  if (/^ProseH[1-6]$/.test(tag)) return 'Заголовки'
  if (/^Prose(?:P|Strong|Em)$/.test(tag)) return 'Форматирование текста'
  if (/^Prose(?:Ul|Ol|Li)$/.test(tag)) return 'Списки'
  if (/^Prose(?:Table|Tr|Th|Td|Tbody|Thead)$/.test(tag)) return 'Таблицы'
  switch (tag) {
    case 'ProseA': return 'Ссылки'
    case 'ProseBlockquote': return 'Цитаты'
    case 'ProseHr': return 'Горизонтальные линии'
    case 'ProseImg': return 'Изображения'
    case 'ProseCode': return 'Встроенный код'
    case 'ProsePre':
    case 'ProseCodeIcon': return 'Блоки кода'
    default: return 'usage'
  }
}

// Evidence for the model, never additional permissions for the patch renderer.
export function interactionHint(tag: string) {
  if (legacy.test(tag)) return 'Устаревшая раскладка. Для SidebarLayout рассмотри DashboardGroup, DashboardSidebar и DashboardPanel. Для дочернего элемента сверь замену в его строке usage. Не называй версию удаления. При точечной правке не мигрируй весь экран.'
  if (tag.startsWith('Prose')) return 'Типографика. Учитывай семантику и вложенность Markdown. Не переноси API одноимённого B24-компонента.'
  switch (tag) {
    case 'B24Form': return 'Свяжи state, имя поля и значение. Проверь ошибку, исправление и повторную отправку. При loadingAuto событие error приходит до снятия блокировки, фокус ставь после обновления DOM.'
    case 'B24FormField': return 'Сверь name с путём в state и ошибкой валидации. Подсказка не заменяет подпись.'
    case 'B24AuthForm': return 'submit задаёт вид кнопки, @submit обрабатывает отправку. Не смешивай их.'
    case 'B24Button': return 'По умолчанию type="button" даже в форме. Для отправки нужен type="submit". onClick является свойством.'
    case 'B24Table': return 'Сверь data с accessorKey. Слоты вида #имя-cell зависят от id столбца и могут отсутствовать в списке. Различай загрузку и пустую выдачу.'
    case 'B24Chip': return 'text задаёт содержимое метки, v-model:show управляет видимостью. По умолчанию show=true даже без text.'
    case 'B24Toast': return 'Проверь, есть ли вызов useToast в коде. toast.add(данные) синхронно возвращает объект Toast с id. Допустимо const { id } = toast.add(данные), затем toast.update(id, данные) или toast.remove(id). Тег B24Toast для этого не нужен.'
    case 'B24Alert': return 'По умолчанию встроенной кнопки B24Alert нет. Она появляется при close=true или объекте параметров кнопки, если слот #close не переопределён. При нажатии она всегда отправляет update:open со значением false. Компонент сам не скрывается. В script setup импортируй ref из vue, если ещё не импортирован, и объяви const visible = ref(true). В шаблоне используй <B24Alert v-if="visible" close @update:open="visible = $event" />. Не связывай флаг с экземпляром компонента через атрибут ref. У компонента нет входного open и v-model:open.'
    case 'B24CommandPalette': return 'update:open сообщает о запросе закрытия. Используй v-if и @update:open. Не предлагай v-model:open, входного open нет.'
    case 'B24Calendar': return 'Для выбранной даты используй modelValue. update:startValue и update:validModelValue сообщают о диапазоне, у них нет одноимённых входных свойств.'
    case 'B24ContentNavigation': return 'update:modelValue без входного modelValue не подтверждает двустороннюю привязку.'
    case 'B24SelectMenu':
    case 'B24InputMenu': return 'Сверь valueKey с типом значения, одиночный и множественный выбор. Поисковый запрос и выбранное значение хранятся отдельно.'
    case 'B24PromoModal': return 'Проверь значение title в открывающем теге, не путай required с отсутствующим значением. Произвольные подписи и слушатели не создают кнопки. Для двух статических подписей и локального toast.add заверши аудит одной строкой «Предлагаю перенести обе кнопки в #actions и сохранить уведомление». Проверь фактическое наличие actions или #actions. В слоте #actions собственная B24Button не закрывает окно автоматически. Передай close из слота в обработчик клика. В массиве actions onClick необязателен. Только для массива компонент сам запрашивает закрытие, кроме closeOnClick=false или синхронного preventDefault(). При управляемом open родитель должен принять update:open.'
    case 'B24Modal':
    case 'B24Slideover':
    case 'B24Drawer': return 'Проверь триггер или внешнее управление open, доступное имя, закрытие и возврат фокуса. Не дублируй #content и его части.'
    case 'B24Tabs': return 'После смены вкладки проверь соответствие панели выбранному значению и сохранение введённых данных при размонтировании.'
    case 'B24Sidebar': return 'open сворачивает меню на десктопе и управляет его видимостью на телефоне.'
  }
}
