import { samePlayProject } from './playground-url.mjs'
import { deflateSync } from 'node:zlib'
import { contrastResult } from './playground-air.mjs'

export async function isolatedPreview(page) {
  const frame = page.locator('.vue-repl iframe').first()
  if (await frame.getAttribute('sandbox', { timeout: 15000 }) !== 'allow-scripts allow-forms') {
    throw new Error('Unexpected Play sandbox permissions')
  }
  return frame
}

export async function checkRenderedContrast(context, site) {
  for (const theme of ['light', 'dark']) {
    const page = await context.newPage()
    try {
      await page.setViewportSize({ width: 1280, height: 800 })
      const code = `<template>
  <div id="contrast-surface" class="${theme} bg-(--ui-color-bg-content-primary)">
    <B24Button id="success" color="air-primary-success">Сохранено</B24Button>
    <B24Button id="alert" color="air-primary-alert">Ошибка</B24Button>
    <p id="secondary" class="text-description">Вторичный текст</p>
  </div>
</template>`
      const preview = new URL('play/', site)
      // Vue REPL identifies compressed state by its level-9 zlib header.
      preview.hash = deflateSync(JSON.stringify({ 'App.vue': code }), { level: 9 }).toString('base64')
      const response = await page.goto(preview.href, { waitUntil: 'domcontentloaded', timeout: 20_000 })
      if (!response?.ok()) throw new Error(`Playground HTTP ${response?.status()}`)

      // Only the literal fixture above is submitted to Play.
      if (response.request().redirectedFrom() || !samePlayProject(preview, page.url())) throw new Error('Unexpected Play navigation')
      const previewFrame = await isolatedPreview(page)
      const surface = previewFrame.contentFrame().locator('#contrast-surface')
      await surface.waitFor({ timeout: 60_000 })
      // The REPL can mount Vue before the frame has applied the Air stylesheet.
      // Wait for the tokens and the surface, not a particular contrast result.
      const frame = await (await previewFrame.elementHandle()).contentFrame()
      if (!frame) throw new Error('Missing Play frame')
      await frame.waitForFunction(() => {
        const root = document.querySelector('#contrast-surface')
        if (!root || getComputedStyle(root).backgroundColor === 'rgba(0, 0, 0, 0)') return false
        return ['success', 'alert'].every((id) => {
          const button = root.querySelector(`#${id}`)
          return button && getComputedStyle(button).getPropertyValue('--ui-btn-background').trim()
            && !button.getAnimations().some(animation => animation.playState === 'running')
        })
      }, undefined, { timeout: 15000 })
      const samples = await surface.evaluate((root) => {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 1
        const context = canvas.getContext('2d', { willReadFrequently: true })
        const surfaceColor = getComputedStyle(root).backgroundColor
        const paint = (...layers) => {
          context.clearRect(0, 0, 1, 1)
          for (const layer of layers) {
            context.fillStyle = layer
            context.fillRect(0, 0, 1, 1)
          }
          return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3)
        }
        const luma = rgb => rgb
          .map(channel => channel / 255)
          .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
          .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0)

        const surfaceRgb = paint(surfaceColor)
        return ['success', 'alert', 'secondary'].map((id) => {
          const style = getComputedStyle(root.querySelector(`#${id}`))
          const background = paint(surfaceColor, style.backgroundColor)
          const hasFill = background.some((channel, index) => channel !== surfaceRgb[index])
          const text = luma(paint(surfaceColor, style.backgroundColor, style.color))
          const fill = luma(background)
          const white = style.color === 'rgb(255, 255, 255)' && style.opacity === '1'
          return { id, white, hasFill, ratio: (Math.max(text, fill) + 0.05) / (Math.min(text, fill) + 0.05) }
        })
      })
      for (const sample of samples) {
        const result = contrastResult(theme, sample)
        console.log(`Rendered contrast ${result}`)
        if (sample.ratio < 4.5) console.warn(`::warning title=Air contrast::${result}`)
      }
    } finally {
      await page.close()
    }
  }
}
