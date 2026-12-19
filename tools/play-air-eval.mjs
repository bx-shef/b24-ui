// One read-only request per pattern. Print JSONL for independent human scoring.
// Only the bundled example and questions are sent. No answer key or user files.
import { createJiti } from 'jiti'

const { buildAir } = createJiti(import.meta.url)('../docs/utils/buildAir.ts')
const { patterns } = buildAir('skills/b24-ui-air/references')
const args = process.argv.slice(2)
if (args.some(id => !patterns.some(p => p.id === id))) throw new Error('Unknown pattern')
for (const { id, title, code, checks } of patterns) {
  if (args.length && !args.includes(id)) continue
  const questions = checks.map((check, i) => (i + 1) + '. ' + check.split(' → ')[0]).join('\n')
  const prompt = 'Проверь Air. ' + title + '. Ответь на каждый вопрос по порядку, одной короткой строкой с номером. Учитывай ограничения примера.\n' + questions
  const tags = [...new Set(code.match(/B24[A-Z]\w+/g))]
  const response = await fetch('https://b24-ui.bx-shef.by/api/ai/play', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(100000),
    body: JSON.stringify({ code, tags, prompt, explain: true })
  })
  if (!response.ok) {
    console.error(id, response.status, 'Retry-After', response.headers.get('retry-after'))
    process.exitCode = 1
    break
  }
  const { message, code: replacement } = await response.json()
  if (!message || replacement) throw new Error('Unexpected review response for ' + id)
  console.log(JSON.stringify({ id, message }))
}
