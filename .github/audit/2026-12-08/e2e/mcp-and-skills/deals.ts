import {
  AjaxError,
  EnumCrmEntityTypeId,
  SdkError,
  type BatchCommandsArrayUniversal,
  type TypeB24
} from '@bxshefby/b24jssdk'
import { connectPortal, isInsideFrame, logger } from './b24'

// --- Что нужно экранам -------------------------------------------------------

export interface Deal {
  id: number
  title: string
  stageId: string
  amount: number
  currency: string
  responsibleId: number
  responsible: string
  comment?: string
}

export interface DealStage {
  id: string
  name: string
  /** success — выиграна, failure — проиграна, process — в работе */
  semantics: 'process' | 'success' | 'failure'
}

export interface NewDeal {
  title: string
  amount: number
  stageId: string
  comment?: string
}

export interface DealPatch {
  id: number
  fields: Partial<Pick<Deal, 'title' | 'stageId' | 'amount'>>
}

export interface BatchUpdateReport {
  updated: number
  failed: string[]
}

export interface DealSource {
  /** Откуда данные — интерфейс показывает это, чтобы тестовые не приняли за настоящие. */
  readonly kind: 'mock' | 'portal'
  listStages(): Promise<DealStage[]>
  listDeals(): Promise<Deal[]>
  createDeal(input: NewDeal): Promise<Deal>
  updateDeals(patches: DealPatch[]): Promise<BatchUpdateReport>
}

/** Ошибка слоя данных с текстом для человека; исходная — в `cause`. */
export class DealsApiError extends Error {
  constructor(message: string, readonly code: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'DealsApiError'
  }
}

// --- Портал ------------------------------------------------------------------

interface CrmItemDeal {
  id: number | string
  title?: string | null
  stageId?: string | null
  opportunity?: number | string | null
  currencyId?: string | null
  assignedById?: number | string | null
  comments?: string | null
}

interface CrmStatus {
  ID: string
  STATUS_ID: string
  NAME: string
  SEMANTICS?: string | null
}

interface PortalUser {
  ID: string
  NAME?: string
  LAST_NAME?: string
}

const DEAL_SELECT = ['id', 'title', 'stageId', 'opportunity', 'currencyId', 'assignedById', 'comments']

function toDeal(item: CrmItemDeal, users: Map<number, string>): Deal {
  const responsibleId = Number(item.assignedById ?? 0)
  return {
    id: Number(item.id),
    title: String(item.title ?? ''),
    stageId: String(item.stageId ?? ''),
    // Портал отдаёт сумму строкой или числом — экранам всегда число
    amount: Number(item.opportunity ?? 0),
    currency: String(item.currencyId ?? 'BYN'),
    responsibleId,
    responsible: users.get(responsibleId) ?? `ID ${responsibleId}`,
    comment: item.comments ?? undefined
  }
}

/**
 * Единая обработка ошибок SDK: сбой REST бросает AjaxError, сбой уровня SDK — SdkError.
 * `requestInfo` у AjaxError уже очищен от токенов, поэтому в лог идёт он, а не параметры вызова.
 */
async function guarded<T>(what: string, run: () => Promise<T>): Promise<T> {
  try {
    return await run()
  } catch (error) {
    if (error instanceof DealsApiError) throw error
    if (error instanceof AjaxError) {
      logger.error(`REST error: ${what}`, {
        code: error.code, status: error.status, message: error.message, requestInfo: error.requestInfo
      })
      throw new DealsApiError(`${what}: ${error.message}`, String(error.code), { cause: error })
    }
    if (error instanceof SdkError) {
      logger.error(`SDK error: ${what}`, { code: error.code, message: error.message })
      throw new DealsApiError(`${what}: ${error.message}`, String(error.code), { cause: error })
    }
    throw error
  }
}

async function loadUserNames($b24: TypeB24, ids: number[]): Promise<Map<number, string>> {
  const names = new Map<number, string>()
  if (ids.length === 0) return names

  // Имена ответственных — справочные: сбой не должен ронять список сделок
  try {
    const response = await $b24.actions.v2.callList.make<PortalUser>({
      method: 'user.get',
      params: { filter: { ID: ids } },
      requestId: 'deals-users'
    })
    for (const user of response.getData() ?? []) {
      const name = [user.NAME, user.LAST_NAME].filter(Boolean).join(' ').trim()
      names.set(Number(user.ID), name || `ID ${user.ID}`)
    }
    if (!response.isSuccess) {
      logger.warning('users loaded partially', { errors: response.getErrorMessages() })
    }
  } catch (error) {
    logger.warning('users not loaded', { message: error instanceof Error ? error.message : String(error) })
  }
  return names
}

export function createPortalSource($b24: TypeB24): DealSource {
  let users = new Map<number, string>()

  return {
    kind: 'portal',

    listStages: () => guarded('Стадии сделок', async () => {
      const response = await $b24.actions.v2.callList.make<CrmStatus>({
        method: 'crm.status.list',
        params: { filter: { ENTITY_ID: 'DEAL_STAGE' } },
        requestId: 'deal-stages'
      })
      if (!response.isSuccess) {
        throw new DealsApiError(response.getErrorMessages().join('; '), 'STAGES_NOT_LOADED')
      }
      return (response.getData() ?? []).map(status => ({
        id: status.STATUS_ID,
        name: status.NAME,
        semantics: status.SEMANTICS === 'S' ? 'success' : status.SEMANTICS === 'F' ? 'failure' : 'process'
      }))
    }),

    // Весь список: callList сам листает страницы курсором по id (страница — 50 строк),
    // ручного start/next нет. `order` не передаём — обход задаёт его сам.
    listDeals: () => guarded('Список сделок', async () => {
      const response = await $b24.actions.v2.callList.make<CrmItemDeal>({
        method: 'crm.item.list',
        params: { entityTypeId: EnumCrmEntityTypeId.deal, select: DEAL_SELECT },
        idKey: 'id',
        customKeyForResult: 'items',
        requestId: 'deals-list'
      })
      // Накапливающий обход при ошибке завершается с прочитанными строками —
      // неполный список за полный не выдаём
      if (!response.isSuccess) {
        throw new DealsApiError(response.getErrorMessages().join('; '), 'DEALS_NOT_LOADED')
      }
      const items = response.getData() ?? []
      users = await loadUserNames($b24, [...new Set(items.map(item => Number(item.assignedById ?? 0)).filter(Boolean))])
      return items.map(item => toDeal(item, users))
    }),

    createDeal: input => guarded('Создание сделки', async () => {
      const response = await $b24.actions.v2.call.make<{ item: CrmItemDeal }>({
        method: 'crm.item.add',
        params: {
          entityTypeId: EnumCrmEntityTypeId.deal,
          fields: {
            title: input.title,
            opportunity: input.amount,
            stageId: input.stageId,
            comments: input.comment ?? ''
          }
        },
        requestId: `deal-add-${Date.now()}`
      })
      if (!response.isSuccess) {
        throw new DealsApiError(response.getErrorMessages().join('; '), 'DEAL_NOT_CREATED')
      }
      const item = response.getData()!.result.item
      const missing = Number(item.assignedById ?? 0)
      if (missing && !users.has(missing)) {
        for (const [id, name] of await loadUserNames($b24, [missing])) users.set(id, name)
      }
      return toDeal(item, users)
    }),

    // Много записей: batchByChunk делит команды на пакеты по 50. Он не атомарен,
    // поэтому сбои отдельных команд собираем и возвращаем отчётом.
    updateDeals: patches => guarded('Обновление сделок', async () => {
      if (patches.length === 0) return { updated: 0, failed: [] }

      const calls: BatchCommandsArrayUniversal = patches.map(patch => [
        'crm.item.update',
        {
          entityTypeId: EnumCrmEntityTypeId.deal,
          id: patch.id,
          fields: {
            ...(patch.fields.title !== undefined && { title: patch.fields.title }),
            ...(patch.fields.stageId !== undefined && { stageId: patch.fields.stageId }),
            ...(patch.fields.amount !== undefined && { opportunity: patch.fields.amount })
          }
        }
      ])

      const response = await $b24.actions.v2.batchByChunk.make<{ item: CrmItemDeal }>({
        calls,
        options: { isHaltOnError: false, requestId: `deals-update-${Date.now()}` }
      })
      const failed = response.isSuccess ? [] : response.getErrorMessages()
      return { updated: (response.getData() ?? []).length, failed }
    })
  }
}

// --- Тестовые данные ---------------------------------------------------------

export const MOCK_STAGES: DealStage[] = [
  { id: 'NEW', name: 'Новая', semantics: 'process' },
  { id: 'PREPARATION', name: 'Подготовка документов', semantics: 'process' },
  { id: 'PREPAYMENT_INVOICE', name: 'Счёт на предоплату', semantics: 'process' },
  { id: 'EXECUTING', name: 'В работе', semantics: 'process' },
  { id: 'WON', name: 'Сделка успешна', semantics: 'success' },
  { id: 'LOSE', name: 'Сделка провалена', semantics: 'failure' }
]

const MOCK_TITLES = [
  'Поставка оборудования', 'Сервисный договор', 'Внедрение CRM', 'Аудит продаж', 'Лицензии Битрикс24',
  'Интеграция с 1С', 'Обучение отдела продаж', 'Разработка портала', 'Техподдержка', 'Настройка телефонии'
]
const MOCK_PEOPLE = ['Анна Ковалёва', 'Игорь Шевчик', 'Мария Лис', 'Павел Дрозд', 'Ольга Савич']

function buildMockDeals(count: number): Deal[] {
  // Простая детерминированная последовательность: демо одинаково при каждом запуске
  let seed = 42
  const next = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
  return Array.from({ length: count }, (_, index) => {
    const responsibleId = 1 + Math.floor(next() * MOCK_PEOPLE.length)
    return {
      id: index + 1,
      title: `${MOCK_TITLES[Math.floor(next() * MOCK_TITLES.length)]} №${index + 1}`,
      stageId: MOCK_STAGES[Math.floor(next() * MOCK_STAGES.length)]!.id,
      amount: Math.round(next() * 480 + 20) * 100,
      currency: 'BYN',
      responsibleId,
      responsible: MOCK_PEOPLE[responsibleId - 1]!
    }
  })
}

export function createMockSource(): DealSource {
  // Больше одной страницы портала (50), чтобы экран проверялся на длинном списке
  const deals = buildMockDeals(137)
  const pause = () => new Promise(resolve => setTimeout(resolve, 150))

  return {
    kind: 'mock',
    async listStages() {
      return MOCK_STAGES.map(stage => ({ ...stage }))
    },
    async listDeals() {
      await pause()
      return deals.map(deal => ({ ...deal }))
    },
    async createDeal(input) {
      await pause()
      const deal: Deal = {
        id: Math.max(0, ...deals.map(item => item.id)) + 1,
        title: input.title,
        stageId: input.stageId,
        amount: input.amount,
        currency: 'BYN',
        responsibleId: 1,
        responsible: MOCK_PEOPLE[0]!,
        comment: input.comment
      }
      deals.push(deal)
      return { ...deal }
    },
    async updateDeals(patches) {
      await pause()
      const failed: string[] = []
      let updated = 0
      for (const patch of patches) {
        const deal = deals.find(item => item.id === patch.id)
        if (!deal) {
          failed.push(`Сделка ${patch.id} не найдена`)
          continue
        }
        Object.assign(deal, patch.fields)
        updated++
      }
      return { updated, failed }
    }
  }
}

// --- Выбор источника при запуске ---------------------------------------------

export interface DealSourceChoice {
  source: DealSource
  /** Почему портал не подключён, если так вышло внутри фрейма. */
  fallbackReason?: string
}

/** Во фрейме портала — портал; в обычной вкладке или при отказе рукопожатия — тестовые данные. */
export async function createDealSource(): Promise<DealSourceChoice> {
  if (!isInsideFrame()) return { source: createMockSource() }

  try {
    return { source: createPortalSource(await connectPortal()) }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    logger.error('portal is not connected, using mock data', {
      message,
      stack: error instanceof Error ? error.stack : undefined
    })
    return { source: createMockSource(), fallbackReason: message }
  }
}
