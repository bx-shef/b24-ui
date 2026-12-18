import { PROMO_PLAYGROUND_FENCE } from '../../shared/promo-playground'
import { getPlaygroundUrl } from './playground'
import type { PlaygroundSite } from './playground'
import { promoScenarioArtwork } from './promo-scenarios'
import type { PromoScenario } from './promo-scenarios'

const motions = ['reveal', 'swing', 'pop', 'pulse', 'draw', 'shine', 'ripple']
const pathData = /^[\s\d.,+\-mlhvcsqtaze]+$/i
const initialMove = /^\s*m\s*[+-]?(?:\d+(?:\.\d*)?|\.\d+)[\s,]+[+-]?(?:\d+(?:\.\d*)?|\.\d+)/i
const color = /^(?:#[0-9a-f]{6}|none)$/i

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function escapeAttribute(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function parseShape(value: unknown) {
  if (!record(value)) return null
  const { d, fill = 'none', stroke = 'none', strokeWidth = 2, opacity = 1, motion, delay = 0 } = value
  if (typeof d !== 'string' || d.length > 2000 || !pathData.test(d) || !initialMove.test(d)) return null
  if (typeof fill !== 'string' || (!color.test(fill) && fill !== 'gradient')) return null
  if (typeof stroke !== 'string' || !color.test(stroke)) return null
  if (typeof strokeWidth !== 'number' || !(strokeWidth >= 0 && strokeWidth <= 16)) return null
  if (typeof opacity !== 'number' || !(opacity >= 0 && opacity <= 1)) return null
  if (typeof delay !== 'number' || !Number.isFinite(delay)) return null
  if (motion !== undefined && (typeof motion !== 'string' || !motions.includes(motion))) return null

  return { d, fill, stroke, strokeWidth, opacity, motion, delay: Math.min(Math.max(delay, 0), 2.4) }
}

type PromoPlaygroundShape = NonNullable<ReturnType<typeof parseShape>>

function svgPath({ d, fill, stroke, strokeWidth, opacity, motion, delay }: PromoPlaygroundShape) {
  const durationSeconds = (3.6 - delay).toFixed(2)
  const animation = motion === undefined ? '' : ` class="motion-${motion}" style="--delay: ${delay}s; --duration: ${durationSeconds}s"`
  return `<path d="${d}" fill="${fill === 'gradient' ? 'url(#promo-colors)' : fill}" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}" pathLength="1" stroke-linecap="round" stroke-linejoin="round"${animation} />`
}

function buildPromoPreview(value: unknown) {
  if (!record(value)) return null
  const { title, description, shapes, motion } = value
  if (typeof title !== 'string' || !title.trim() || title.length > 100) return null
  if (typeof description !== 'string' || description.length > 300) return null
  if (!Array.isArray(shapes) || !shapes.length || shapes.length > 24) return null
  if (motion !== undefined && motion !== 'turn' && motion !== 'swing') return null
  const parsedShapes = shapes.map(parseShape).filter(shape => shape !== null)
  if (parsedShapes.length !== shapes.length) return null
  const thumbnail = parsedShapes.filter(shape => shape.motion !== 'shine' && shape.motion !== 'ripple'
    && shape.opacity > 0 && (shape.fill !== 'none' || (shape.stroke !== 'none' && shape.strokeWidth > 0)))
  if (!thumbnail.length) return null

  const source = `<template>
  <div class="p-4">
    <B24PromoModal title="${escapeAttribute(title)}" description="${escapeAttribute(description)}" default-open :actions="[{ label: 'Закрыть', color: 'air-primary' }]">
      <B24Button label="Открыть промомодалку" color="air-primary" />
      <template #character>
        <svg viewBox="0 0 240 216" class="block w-full" aria-hidden="true">
          <defs>
            <linearGradient id="promo-colors" x2="1" y2="1">
              <stop stop-color="#7556EF" />
              <stop offset=".5" stop-color="#338CFE" />
              <stop offset="1" stop-color="#24CCBD" />
            </linearGradient>
          </defs>
          <g${motion === undefined ? '' : ` class="promo-${motion}"`}>
${parsedShapes.map(shape => `            ${svgPath(shape)}`).join('\n')}
          </g>
        </svg>
      </template>
    </B24PromoModal>
  </div>
</template>

<style scoped>
.motion-ripple, .motion-shine { opacity: 0; }
@media (prefers-reduced-motion: no-preference) {
  [class^="motion-"] {
    transform-box: fill-box;
    transform-origin: center;
    animation-duration: var(--duration);
    animation-delay: var(--delay);
    animation-timing-function: ease-out;
    animation-fill-mode: both;
  }
  .motion-reveal { animation-name: reveal; }
  .motion-swing { animation-name: swing; transform-origin: center top; }
  .motion-pop { animation-name: pop; }
  .motion-pulse { animation-name: pulse; }
  .motion-draw { animation-name: draw; stroke-dasharray: 1; }
  .motion-shine { animation-name: shine; }
  .motion-ripple { animation-name: ripple; }
  .promo-turn { transform-origin: center; animation: turn 3.6s ease-in-out; }
  .promo-swing { transform-box: fill-box; transform-origin: center top; animation: swing 3.6s ease-in-out; }
}
@keyframes reveal { from { opacity: 0; scale: .35; } 45%, to { scale: 1; } }
@keyframes swing { 14% { rotate: 15deg; } 37% { rotate: -12deg; } 58% { rotate: 7deg; } 80% { rotate: -4deg; } }
@keyframes pop { from { opacity: 0; scale: .4; } 40% { scale: 1.08; } 62%, to { scale: 1; } 82% { scale: 1.05; } }
@keyframes pulse { 60% { scale: 1.08; } }
@keyframes draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes shine { from, 65%, to { opacity: 0; } 35% { opacity: .45; } }
@keyframes ripple { from { opacity: 0; scale: .88; } 35% { opacity: .55; } to { opacity: 0; scale: 1.12; } }
@keyframes turn { 15% { rotate: 0deg; } 85% { rotate: 365deg; } to { rotate: 360deg; } }
</style>`

  return { source, title, description, shapes: thumbnail }
}

// Tool calls can split a reply between the prose and the opening fence.
const fenceStart = new RegExp(`\\x60{3}${PROMO_PLAYGROUND_FENCE}[\\t ]*\\r?\\n`)

export function isPromoPlaygroundAnswer(value: string) {
  return fenceStart.test(value)
}

function parsePromoPlaygroundAnswer(value: string, site: PlaygroundSite) {
  const fences = [...value.matchAll(new RegExp(fenceStart, 'g'))]
  if (!fences.length) return { text: value, requested: false, url: null }

  let text = ''
  let cursor = 0
  let preview: ReturnType<typeof buildPromoPreview> = null
  for (const [index, fence] of fences.entries()) {
    text += value.slice(cursor, fence.index)
    const next = fences[index + 1]?.index ?? value.length
    const start = fence.index + fence[0].length
    const contents = value.slice(start, next)
    const end = /^```[\t ]*\r?$/m.exec(contents)
    cursor = end ? start + end.index + end[0].length : next

    if (!preview && end && end.index <= 12_000) {
      try {
        preview = buildPromoPreview(JSON.parse(contents.slice(0, end.index)))
      } catch {
        // Another block may contain a complete, valid preview.
      }
    }
  }
  text = (text + value.slice(cursor)).trim()
  if (!preview) return { text, requested: true, url: null }

  const { source, ...card } = preview
  return { text, requested: true, url: getPlaygroundUrl(source, site, 'preview'), card }
}

export function getPromoScenarioPlayground(scenario: PromoScenario, site: PlaygroundSite) {
  const preview = buildPromoPreview({
    title: scenario.title,
    description: scenario.description,
    ...promoScenarioArtwork[scenario.id]
  })
  if (!preview) return null

  const { source, ...card } = preview
  return { url: getPlaygroundUrl(source, site, 'preview'), card }
}

export function getPromoPlaygroundAnswer(value: string, site: PlaygroundSite, scenario?: PromoScenario) {
  const answer = parsePromoPlaygroundAnswer(value, site)
  if (answer.url || !scenario) return answer

  const preview = getPromoScenarioPlayground(scenario, site)
  return preview ? { ...answer, ...preview, requested: true, fallback: true } : answer
}
