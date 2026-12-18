import { chatConfig, playEnabled, playVisionConfig } from '../../utils/chatAvailability'

export default defineEventHandler((event) => {
  setResponseHeader(event, 'cache-control', 'no-store')
  if (!playEnabled(event)) return { enabled: false, vision: false }
  const vision = playVisionConfig(event).enabled
  return { enabled: vision || chatConfig(event).enabled, vision }
})
