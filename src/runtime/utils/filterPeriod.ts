import { CalendarDate, fromDate, parseDate, startOfWeek, toCalendarDate } from '@internationalized/date'
import type { FilterPeriod } from '../types/filter'

/** Display names for the calendar periods accepted by periodBounds. */
export const periods = {
  any: 'Любая дата', yesterday: 'Вчера', today: 'Сегодня', tomorrow: 'Завтра',
  thisWeek: 'Текущая неделя', thisMonth: 'Текущий месяц', thisQuarter: 'Текущий квартал',
  last7: 'Последние 7 дней', last30: 'Последние 30 дней', last60: 'Последние 60 дней', last90: 'Последние 90 дней',
  lastN: 'Последние N дней', nextN: 'Следующие N дней', month: 'Месяц', quarter: 'Квартал', year: 'Год',
  exact: 'Точная дата', previousWeek: 'Прошлая неделя', previousMonth: 'Прошлый месяц', range: 'Диапазон',
  nextWeek: 'Следующая неделя', nextMonth: 'Следующий месяц'
}

function positive(value: number | undefined, max: number) {
  if (!value || !Number.isInteger(value) || value < 1 || value > max) throw new RangeError('Проверьте параметры периода')
  return value
}

/** Calendar arithmetic precedes conversion to instants. Last N includes today, next N starts tomorrow. */
export function periodBounds(p: FilterPeriod, locale: string, now = new Date()) {
  if (p.period === 'any') return
  if (!p.timezone) throw new RangeError('Укажите часовой пояс')
  const today = toCalendarDate(fromDate(now, p.timezone))
  let start = today
  let duration = { days: 1 } as { days?: number, months?: number }
  switch (p.period) {
    case 'today': break
    case 'yesterday':
      start = today.subtract({ days: 1 })
      break
    case 'tomorrow':
      start = today.add({ days: 1 })
      break
    case 'thisWeek':
    case 'previousWeek':
    case 'nextWeek':
      start = startOfWeek(today, locale).add({ weeks: p.period === 'thisWeek' ? 0 : p.period === 'nextWeek' ? 1 : -1 })
      duration = { days: 7 }
      break
    case 'thisMonth':
    case 'previousMonth':
    case 'nextMonth':
      start = today.set({ day: 1 }).add({ months: p.period === 'thisMonth' ? 0 : p.period === 'nextMonth' ? 1 : -1 })
      duration = { months: 1 }
      break
    case 'thisQuarter':
      start = today.set({ month: today.month - (today.month - 1) % 3, day: 1 })
      duration = { months: 3 }
      break
    case 'last7':
    case 'last30':
    case 'last60':
    case 'last90':
    case 'lastN': {
      const days = p.period === 'lastN' ? positive(p.n, 3652059) : Number(p.period.slice(4))
      start = today.subtract({ days: days - 1 })
      duration = { days }
      break
    }
    case 'nextN':
      start = today.add({ days: 1 })
      duration = { days: positive(p.n, 3652059) }
      break
    case 'month':
    case 'quarter':
    case 'year':
      start = new CalendarDate(positive(p.year, 9999), p.period === 'month' ? positive(p.month, 12) : p.period === 'quarter' ? positive(p.quarter, 4) * 3 - 2 : 1, 1)
      duration = { months: p.period === 'year' ? 12 : p.period === 'quarter' ? 3 : 1 }
      break
    case 'exact':
    case 'range':
      start = parseDate(p.start ?? '')
      break
    default: throw new RangeError('Неизвестный период')
  }
  const end = p.period === 'range' ? parseDate(p.end ?? '').add({ days: 1 }) : start.add(duration)
  const from = start.toDate(p.timezone)
  const to = end.toDate(p.timezone)
  if (start.era !== 'AD' || from >= to || (duration.days && end.compare(start) !== duration.days && p.period !== 'range')) throw new RangeError('Проверьте границы периода')
  return { from: from.toISOString(), to: to.toISOString(), start: start.toString(), endExclusive: end.toString() }
}
