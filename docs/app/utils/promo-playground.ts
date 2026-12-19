import { buildPromoPreview } from '../../shared/promoArtwork'
import { PROMO_PLAYGROUND_FENCE } from '../../shared/promo-playground'
import { getPlaygroundUrl } from './playground'
import type { PlaygroundSite } from './playground'
import { promoScenarioArtwork } from './promo-scenarios'
import type { PromoScenario } from './promo-scenarios'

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

  const { source, title, description } = preview
  const card = { title, description }
  return { text, requested: true, url: getPlaygroundUrl(source, site, 'preview'), card }
}

export function getPromoScenarioPlayground(scenario: PromoScenario, site: PlaygroundSite) {
  const preview = buildPromoPreview({
    title: scenario.title,
    description: scenario.description,
    ...promoScenarioArtwork[scenario.id]
  })
  if (!preview) return null

  const { source, title, description } = preview
  const card = { title, description }
  return { url: getPlaygroundUrl(source, site, 'preview'), card }
}

export function getPromoPlaygroundAnswer(value: string, site: PlaygroundSite, scenario?: PromoScenario) {
  const answer = parsePromoPlaygroundAnswer(value, site)
  if (answer.url || !scenario) return answer

  const preview = getPromoScenarioPlayground(scenario, site)
  return preview ? { ...answer, ...preview, requested: true, fallback: true } : answer
}
