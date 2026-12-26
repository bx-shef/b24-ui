import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { Window, type HTMLButtonElement } from 'happy-dom'
import { describe, expect, it } from 'vitest'

const script = readFileSync('docs/public/cookie-consent.js', 'utf8')
const fallback = 'https://offer.bx-shef.by/privacy'

describe('cookie policy links', () => {
  it.each([
    [undefined, fallback],
    ['', fallback],
    ['/privacy?lang=ru#cookies', 'https://docs.example.org/privacy?lang=ru#cookies'],
    ['https://policy.example.org/terms', 'https://policy.example.org/terms'],
    ['http://localhost:3000/privacy', 'http://localhost:3000/privacy'],
    ['HTTPS://EXAMPLE.ORG/privacy', 'https://example.org/privacy'],
    ['/privacy policy', fallback],
    ['/privacy%20policy', 'https://docs.example.org/privacy%20policy'],
    ['relative', fallback],
    ['//other.example.org/', fallback],
    ['/\\other.example.org/', fallback],
    ['/\n/other.example.org/', fallback],
    ['javascript:void(0)', fallback],
    ['data:text/plain,policy', fallback],
    ['https:relative', fallback],
    ['https:///other.example.org', fallback],
    ['https://[bad', fallback],
    ['https://user:secret@example.org/', fallback]
  ])('uses a validated URL in both views for %j', async (value, expected) => {
    const window = new Window({ url: 'https://docs.example.org/start' })
    try {
      const { document } = window
      const base = document.createElement('base')
      base.href = 'https://assets.example.org/'
      document.head.appendChild(base)
      const tag = document.createElement('script')
      if (value !== undefined) tag.setAttribute('data-policy', value)
      tag.setAttribute('data-services', 'Analytics <b>example</b>')
      Object.defineProperty(document, 'currentScript', { value: tag })
      runInNewContext(script, { window, document, URL })
      document.dispatchEvent(new window.Event('DOMContentLoaded'))
      document.querySelector<HTMLButtonElement>('button.bxcc__cfg')!.click()
      for (const selector of ['.bxcc', '.bxcs']) {
        const view = document.querySelector(selector)!
        const link = view.querySelector('a')!
        expect(link.href).toBe(expected)
        expect(link.target).toBe('_blank')
        expect(link.relList.contains('noopener')).toBe(true)
        expect(view.querySelector('[class$="__svc"]')?.textContent).toContain('<b>example</b>')
        expect(view.querySelector('[class$="__svc"] b')).toBeNull()
      }
      expect(document.querySelector('.bxcc a .bxcc__long')?.textContent).toBe('в политике cookie')
      expect(document.querySelector('.bxcc a .bxcc__short')?.textContent).toBe('Подробнее')
      expect(document.querySelector('.bxcs a')?.textContent).toBe('Политика cookie')
    } finally {
      await window.happyDOM.close()
    }
  })
})
