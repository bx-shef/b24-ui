import { randomBytes } from 'node:crypto'
import { createError, getRequestProtocol, useSession } from 'h3'
import type { H3Event } from 'h3'

export const templatePreviewCookie = 'b24-template-preview'

const password = randomBytes(32).toString('hex')

export function templatePreviewPin(event: H3Event) {
  // Nitro decodes numeric environment values before applying runtime config.
  const pin = String(useRuntimeConfig(event).templatePreviewPin ?? '')
  if (!/^\d{4}$/.test(pin)) {
    throw createError({ statusCode: 404 })
  }
  return pin
}

export function templatePreviewSession(event: H3Event) {
  return useSession<{ unlocked?: boolean }>(event, {
    name: templatePreviewCookie,
    password,
    maxAge: 8 * 60 * 60,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: getRequestProtocol(event) === 'https'
    },
    sessionHeader: false
  })
}
