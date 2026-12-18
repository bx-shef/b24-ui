import { chatConfig, playEnabled, playVisionConfig } from '../../utils/chatAvailability'
import { playDocs, referenceInstructions } from '../../utils/playDocs'
import { chatRateLimiter, clientAddress, readJsonLimited } from '../../utils/chatGuard'
import { explainInstructions, playInstructions, playRequest, renderPlayAnswer } from '../../utils/playAssistant'

export default defineEventHandler(async (event) => {
  if (!playEnabled(event)) throw createError({ statusCode: 404 })
  const chat = chatConfig(event)
  const vision = playVisionConfig(event)
  if (!chat.enabled && !vision.enabled) throw createError({ statusCode: 404 })
  if (getRequestHeader(event, 'content-type')?.split(';')[0] !== 'application/json') throw createError({ statusCode: 415 })

  const limit = chatRateLimiter.hit(clientAddress(getRequestHeader(event, 'x-forwarded-for'), event.node.req.socket?.remoteAddress))
  if (!limit.ok) {
    setResponseHeader(event, 'retry-after', limit.retryAfter)
    throw createError({ statusCode: 429 })
  }
  const read = await readJsonLimited(event.node.req, 1000000)
  if (!read.ok) {
    if (read.status === 413) setResponseHeader(event, 'connection', 'close')
    throw createError({ statusCode: read.status })
  }
  const input = playRequest(read.body)
  if (!input) throw createError({ statusCode: 400 })
  const config = input.image || !chat.enabled ? vision : chat
  if (!config.enabled) throw createError({ statusCode: 422 })

  const text = JSON.stringify({ history: input.explain ? undefined : input.history, prompt: input.prompt, currentApp: input.code })
  const content = input.image
    ? [{ type: 'text', text }, { type: 'image_url', image_url: { url: input.image } }]
    : text
  const controller = new AbortController()
  const { res } = event.node
  const cancel = () => {
    if (!res.writableFinished) controller.abort()
  }
  res.on('close', cancel)
  try {
    const { docs, sources } = await playDocs(input.code, input.prompt, controller.signal)
    controller.signal.throwIfAborted()
    const instructions = [input.explain ? explainInstructions : playInstructions, referenceInstructions, JSON.stringify(docs)].join('\n')
    const response = await fetch(`${config.baseURL.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(90000)]),
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${config.apiKey}` },
      body: JSON.stringify({
        model: config.model,
        messages: [{ role: 'system', content: instructions }, { role: 'user', content }],
        response_format: { type: 'json_object' },
        max_tokens: 4096
      })
    })
    if (!response.ok) throw new Error('Model unavailable')
    const result = await response.json()
    const answer = renderPlayAnswer(result.choices[0].message.content, input.explain)
    return sources.length ? { ...answer, sources } : answer
  } catch {
    throw createError({ statusCode: 502 })
  } finally {
    res.off('close', cancel)
  }
})
