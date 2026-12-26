import libs from 'virtual:play-types'
import { checkScripts } from './typeProgram'

self.onmessage = (event: MessageEvent<{ scripts: Record<string, string>, before?: Record<string, string> }>) => {
  try {
    const { scripts, before } = event.data
    const results = new Set(checkScripts(scripts, libs, before))
    const priority = (item: string) => Number(item.startsWith('Нет деклараций'))
    self.postMessage([...results].sort((a, b) => priority(a) - priority(b)).slice(0, 4))
  } catch {
    self.postMessage(null)
  }
}
