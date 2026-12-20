// Classify the user's own words before Play adds a component target.
export function auditFrame(prompt: string) {
  const text = prompt.trim().replace(/^пожалуйста[, ]+/i, '')
  if (/ и (?:исправь|улучши|собери|измени)(?:[ ,.!?]|$)/i.test(text)) return false
  if (/^(?:сделай|проведи) (?:ux[- ])?аудит/i.test(text)) return true
  if (/(?:^| и )(?:собери|создай|исправь|воссоздай|повтори|замени|измени|улучши|сделай|build|create)(?:\s|$)/i.test(text)) return false
  return /^(?:проверь|оцени|разбери|проанализируй|объясни|подскажи|что|как|почему|зачем|где|какие|какой|есть ли|аудит|ux[- ]аудит|review|what|why|how)(?:[ ,.!?]|$)/i.test(text) || text.endsWith('?')
}
