import { timingSafeEqual } from 'node:crypto'
import { loadTemplatePreview } from '../../data/loadTemplatePreview'
import { clientAddress, createRateLimiter, readJsonLimited } from '../../utils/chatGuard'

const limiter = createRateLimiter({ perKey: 10, global: 30, daily: 100 })

export default defineEventHandler(async (event) => {
  const pin = templatePreviewPin(event)
  if (getRequestHeader(event, 'sec-fetch-site') === 'cross-site') {
    throw createError({ statusCode: 403 })
  }

  const address = clientAddress(getRequestHeader(event, 'x-forwarded-for'), event.node.req.socket.remoteAddress)
  const limit = limiter.hit(address)
  if (!limit.ok) {
    setResponseHeader(event, 'Retry-After', limit.retryAfter)
    throw createError({ statusCode: 429 })
  }

  const result = await readJsonLimited(event.node.req, 128)
  if (!result.ok) throw createError({ statusCode: result.status })
  const body = result.body as { pin?: unknown, id?: unknown } | null
  const candidate = body?.pin
  if (typeof candidate !== 'string' || !/^\d{4}$/.test(candidate) || !timingSafeEqual(Buffer.from(candidate), Buffer.from(pin))) {
    throw createError({ statusCode: 422, data: { code: 'invalid-pin' } })
  }

  const resultPreview = await loadTemplatePreview(event, typeof body?.id === 'string' ? body.id : undefined)
  const session = await templatePreviewSession(event)
  await session.update({ unlocked: true })
  return resultPreview
})
