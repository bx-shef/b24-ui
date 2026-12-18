import { chatConfig, playVisionConfig } from '../../utils/chatAvailability'

export default defineEventHandler((event) => {
  setResponseHeader(event, 'cache-control', 'no-store')
  const vision = playVisionConfig(event).enabled
  return { enabled: vision || chatConfig(event).enabled, vision }
})
