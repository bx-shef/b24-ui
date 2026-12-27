import { guestProgram } from './guestProgram'

self.onmessage = (event: MessageEvent<Record<string, string>>) => {
  try {
    self.postMessage(guestProgram(event.data))
  } catch {
    self.postMessage(null)
  }
}
