export interface Deal {
  id: number
  title: string
  stage: string
  amount: number
  date: string
}

export interface DashboardUser {
  name: string
  notifications: boolean
}

export const profile: DashboardUser = { name: 'Анна Смирнова', notifications: true }

const deals: Deal[] = [
  { id: 1, title: 'Набор посуды', stage: 'Принят', amount: 280, date: '2026-11-10' },
  { id: 2, title: 'Посылка с текстилем', stage: 'Сборка', amount: 140, date: '2026-11-12' },
  { id: 3, title: 'Кофемолка ручная', stage: 'Сборка', amount: 350, date: '2026-11-15' },
  { id: 4, title: 'Набор для выпечки', stage: 'Принят', amount: 220, date: '2026-11-18' },
  { id: 5, title: 'Светильник настольный', stage: 'Сборка', amount: 450, date: '2026-11-24' },
  { id: 6, title: 'Кресло для кабинета', stage: 'Передан курьеру', amount: 950, date: '2026-10-30' }
]

export async function loadDeals(fail = false): Promise<Deal[]> {
  await new Promise((resolve) => setTimeout(resolve, 250))
  if (fail) throw new Error('Не удалось загрузить сделки.')
  return deals.map((deal) => ({ ...deal }))
}
