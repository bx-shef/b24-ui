/**
 * Data layer for the "Сделки" dashboard.
 *
 * Inside the Bitrix24 frame it talks to the portal through `@bxshefby/b24jssdk`
 * (`actions.v2.*` — the non-deprecated surface of SDK 3.x). Outside the frame
 * it falls back to local mock data so the demo runs standalone.
 */
import {
  AjaxError,
  EnumCrmEntityTypeId,
  LoggerFactory,
  SdkError,
  initializeB24Frame,
  type B24Frame,
  type CommandTuple
} from '@bxshefby/b24jssdk'
import type { Deal, DealsPayload, NewDeal, Stage } from '../types'
import { mockApi } from './mock'

export type DataSource = 'b24' | 'mock'

/** One error type for the UI, whatever went wrong below. */
export class DealsApiError extends Error {
  readonly code: string
  readonly status: number
  constructor(message: string, code = 'DEALS_API_ERROR', status = 0, options?: ErrorOptions) {
    super(message, options)
    this.name = 'DealsApiError'
    this.code = code
    this.status = status
  }
}

const logger = LoggerFactory.createForBrowser('Deals', import.meta.env.DEV)

let $b24: B24Frame | null = null
let source: DataSource = 'mock'

const FRAME_INIT_TIMEOUT_MS = 5000

/** REST rows as the portal returns them (crm.item.* is camelCase). */
interface DealRow {
  id: number | string
  title: string | null
  stageId: string
  opportunity: number | string | null
  currencyId: string | null
  assignedById: number | string
  comments?: string | null
}
interface StatusRow {
  STATUS_ID: string
  NAME: string
  SORT: string | number
  SEMANTICS?: string | null
  EXTRA?: { SEMANTICS?: string } | null
}
interface UserRow {
  ID: string
  NAME?: string
  LAST_NAME?: string
}

/** Turns SDK errors (thrown or soft) into `DealsApiError`. */
function toApiError(error: unknown, fallback: string): DealsApiError {
  if (error instanceof DealsApiError) {
    return error
  }
  if (error instanceof AjaxError) {
    // requestInfo is already redacted by the SDK, values are not logged anyway
    logger.error(fallback, { code: error.code, status: error.status, method: error.requestInfo?.method })
    return new DealsApiError(`${fallback}: ${error.message}`, error.code, error.status, { cause: error })
  }
  if (error instanceof SdkError) {
    logger.error(fallback, { code: error.code, status: error.status })
    return new DealsApiError(`${fallback}: ${error.message}`, error.code, error.status, { cause: error })
  }
  const message = error instanceof Error ? error.message : String(error)
  return new DealsApiError(`${fallback}: ${message}`, 'UNKNOWN', 0, { cause: error })
}

/** `Result`/`AjaxResult` do not throw on soft errors — check `isSuccess`. */
function assertSuccess(result: { isSuccess: boolean, getErrors(): IterableIterator<Error>, getErrorMessages(): string[] }, fallback: string): void {
  if (result.isSuccess) {
    return
  }
  const [first] = [...result.getErrors()]
  if (first instanceof SdkError) {
    throw toApiError(first, fallback)
  }
  throw new DealsApiError(`${fallback}: ${result.getErrorMessages().join('; ')}`)
}

function frame(): B24Frame {
  if (!$b24) {
    throw new DealsApiError('Bitrix24 frame is not initialised', 'NOT_INITIALISED')
  }
  return $b24
}

/**
 * Initialises the SDK when the page is opened inside the Bitrix24 frame.
 * Anywhere else (plain browser tab, `vite preview`) resolves to `'mock'`.
 */
export async function initDeals(): Promise<DataSource> {
  // The portal opens an application in an iframe and passes
  // `DOMAIN|PROTOCOL|APP_SID` in `window.name`; no parent — no frame.
  const inIframe = typeof window !== 'undefined' && window.self !== window.top
  if (!inIframe) {
    source = 'mock'
    return source
  }

  try {
    $b24 = await Promise.race([
      initializeB24Frame(),
      new Promise<never>((_, reject) => setTimeout(
        () => reject(new DealsApiError('Bitrix24 did not answer the frame handshake', 'FRAME_INIT_TIMEOUT')),
        FRAME_INIT_TIMEOUT_MS
      ))
    ])
    source = 'b24'
  } catch (error) {
    // JSSDK_CLIENT_SIDE_WARNING — the page is in a frame, but not a Bitrix24 one
    const code = error instanceof SdkError || error instanceof DealsApiError ? error.code : 'UNKNOWN'
    logger.warning('Bitrix24 frame is unavailable, mock data is used', { code })
    $b24 = null
    source = 'mock'
  }
  return source
}

export function getDataSource(): DataSource {
  return source
}

/** Call on unmount: releases the postMessage listeners of the frame. */
export function destroyDeals(): void {
  $b24?.destroy()
  $b24 = null
}

function mapSemantics(row: StatusRow): Stage['semantics'] {
  const value = row.EXTRA?.SEMANTICS ?? row.SEMANTICS ?? ''
  if (value === 'success' || value === 'S') return 'S'
  if (value === 'failure' || value === 'F') return 'F'
  return 'P'
}

async function loadStages(): Promise<Stage[]> {
  const b24 = frame()
  // The default funnel; other funnels use ENTITY_ID `DEAL_STAGE_<categoryId>`
  const response = await b24.actions.v2.callList.make<StatusRow>({
    method: 'crm.status.list',
    params: { filter: { ENTITY_ID: 'DEAL_STAGE' } },
    idKey: 'ID'
  })
  assertSuccess(response, 'Не удалось загрузить стадии')
  return (response.getData() ?? [])
    .sort((a, b) => Number(a.SORT) - Number(b.SORT))
    .map(row => ({ id: row.STATUS_ID, name: row.NAME, semantics: mapSemantics(row) }))
}

async function loadUserNames(ids: number[]): Promise<Map<number, string>> {
  const names = new Map<number, string>()
  if (ids.length === 0) {
    return names
  }
  const b24 = frame()
  const response = await b24.actions.v2.callList.make<UserRow>({
    method: 'user.get',
    params: { filter: { ID: ids } },
    idKey: 'ID'
  })
  assertSuccess(response, 'Не удалось загрузить сотрудников')
  for (const user of response.getData() ?? []) {
    names.set(Number(user.ID), [user.NAME, user.LAST_NAME].filter(Boolean).join(' ') || `#${user.ID}`)
  }
  return names
}

function mapDeal(row: DealRow, names: Map<number, string>): Deal {
  const responsibleId = Number(row.assignedById)
  return {
    id: Number(row.id),
    title: row.title ?? `Сделка #${row.id}`,
    stageId: row.stageId,
    amount: Number(row.opportunity ?? 0),
    currency: row.currencyId ?? '',
    responsibleId,
    responsible: names.get(responsibleId) ?? `#${responsibleId}`,
    comment: row.comments ?? ''
  }
}

/**
 * Loads ALL deals, not the first 50.
 *
 * `callList` walks every page itself with an id cursor (`>id`, ordered by id),
 * which is faster than `start`-based paging and has no ceiling. For very large
 * portals swap it for `actions.v2.fetchList.make` (async generator of pages).
 */
export async function loadDeals(): Promise<DealsPayload> {
  if (source === 'mock') {
    return mockApi.load()
  }
  try {
    const b24 = frame()
    const [response, stages] = await Promise.all([
      b24.actions.v2.callList.make<DealRow>({
        method: 'crm.item.list',
        params: {
          entityTypeId: EnumCrmEntityTypeId.deal,
          select: ['id', 'title', 'stageId', 'opportunity', 'currencyId', 'assignedById']
        },
        idKey: 'id', // crm.item.* returns a lowercase id
        customKeyForResult: 'items' // rows are in result.items
      }),
      loadStages()
    ])
    assertSuccess(response, 'Не удалось загрузить сделки')
    const rows = response.getData() ?? []
    const names = await loadUserNames([...new Set(rows.map(row => Number(row.assignedById)))])
    return { deals: rows.map(row => mapDeal(row, names)), stages }
  } catch (error) {
    throw toApiError(error, 'Не удалось загрузить сделки')
  }
}

/** Creates one deal and returns it as the portal saved it. */
export async function createDeal(input: NewDeal): Promise<Deal> {
  if (source === 'mock') {
    return mockApi.create(input)
  }
  try {
    const b24 = frame()
    const response = await b24.actions.v2.call.make<{ item: DealRow }>({
      method: 'crm.item.add',
      params: {
        entityTypeId: EnumCrmEntityTypeId.deal,
        fields: {
          title: input.title,
          opportunity: input.amount,
          stageId: input.stageId,
          comments: input.comment
        }
      }
    })
    assertSuccess(response, 'Не удалось создать сделку')
    const item = response.getData()?.result.item
    if (!item) {
      throw new DealsApiError('Портал не вернул созданную сделку', 'EMPTY_RESULT')
    }
    const names = await loadUserNames([Number(item.assignedById)])
    return mapDeal(item, names)
  } catch (error) {
    throw toApiError(error, 'Не удалось создать сделку')
  }
}

/**
 * Updates many deals at once. `batchByChunk` splits any number of commands
 * into batches of 50 and sends them one after another.
 *
 * @returns ids of the deals the portal refused to update (empty — all saved).
 */
export async function updateDeals(
  ids: number[],
  fields: Partial<Pick<Deal, 'stageId' | 'amount' | 'title'>>
): Promise<number[]> {
  if (ids.length === 0) {
    return []
  }
  if (source === 'mock') {
    return mockApi.updateMany(ids, fields)
  }
  try {
    const b24 = frame()
    const restFields: Record<string, unknown> = {}
    if (fields.stageId !== undefined) restFields.stageId = fields.stageId
    if (fields.amount !== undefined) restFields.opportunity = fields.amount
    if (fields.title !== undefined) restFields.title = fields.title

    const calls = ids.map<CommandTuple>(id => [
      'crm.item.update',
      { entityTypeId: EnumCrmEntityTypeId.deal, id, fields: restFields }
    ])
    const response = await b24.actions.v2.batchByChunk.make<{ item: DealRow }>({
      calls,
      // keep going: one refused deal must not cancel the rest
      options: { isHaltOnError: false }
    })
    if (response.isSuccess) {
      return []
    }
    // Array-mode batch keys each error by the command position ('0', '1', …)
    const failed: number[] = []
    const byKey = response.getErrorMessagesByKey()
    for (const key of Object.keys(byKey)) {
      const id = ids[Number(key)]
      if (/^\d+$/.test(key) && id !== undefined) {
        failed.push(id)
      }
    }
    if (failed.length === 0) {
      // envelope-level failure: nothing is known about single commands
      throw new DealsApiError(`Не удалось обновить сделки: ${response.getErrorMessages().join('; ')}`, 'BATCH_FAILED')
    }
    logger.warning('Some deals were not updated', { failed: failed.length, total: ids.length })
    return failed
  } catch (error) {
    throw toApiError(error, 'Не удалось обновить сделки')
  }
}
