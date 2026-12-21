import type { Target } from './playTarget'

// Stringified into the opaque REPL. No field values, text, HTML or arbitrary
// messages. The host requests a single sample and validates every identifier.
export function installMeasure() {
  window.addEventListener('message', (event) => {
    if (event.source !== parent || event.data !== 'play:measure' || !event.ports[0]) return
    const port = event.ports[0]
    const nodes: (string | number | null)[][] = []
    const dialog = document.querySelector('[role="dialog"][data-state="open"]')
    for (const node of Array.from((dialog ?? document).querySelectorAll('[data-play-node]')).slice(0, 64)) {
      const r = node.getBoundingClientRect()
      if (!r.width || !r.height || r.bottom < 0 || r.top >= innerHeight) continue
      const x = r.left + r.width / 2
      const y = r.top + r.height / 2
      const top = document.elementFromPoint(x, y)
      const control = node.matches('button,input,textarea,[role=button]')
      nodes.push([
        node.getAttribute('data-play-node'),
        Number(r.left < -1 || r.right > innerWidth + 1 || node.scrollWidth > node.clientWidth + 1),
        Number(control && !!top && !node.contains(top)),
        Number(control && !node.hasAttribute('aria-label') && !node.hasAttribute('aria-labelledby')
          && !node.textContent?.trim() && !node.closest('label') && !node.querySelector('img[alt]')),
        Number(node.contains(document.activeElement))
      ])
    }
    port.postMessage([Number(document.documentElement.scrollWidth > innerWidth + 1), nodes])
    port.close()
  })
}

export function observations(data: unknown, choices: Target[], width: number, height: number) {
  if (!Array.isArray(data) || data.length !== 2 || ![0, 1].includes(data[0]) || !Array.isArray(data[1]) || data[1].length > 64) return
  const rows: string[] = []
  const warnings: string[] = []
  let matched = false
  for (const row of data[1]) {
    if (!Array.isArray(row) || row.length !== 5 || ![1, 2, 3, 4].every(i => row[i] === 0 || row[i] === 1)) return
    const target = choices.find(t => t.id === row[0])
    if (!target) return
    matched = true
    const flags = ['overflow', 'covered', 'checkName', 'focus'].filter((_, i) => row[i + 1])
    if (flags.length) (row[1] || row[2] ? warnings : rows).push(target.component + '#' + target.index + ' ' + flags.join(','))
  }
  if (!matched) return
  return { width, height, overflow: !!data[0], rows: [...warnings, ...rows].slice(0, 8) }
}

export function measurePreview(choices: Target[]) {
  const frame = document.querySelector<HTMLIFrameElement>('.vue-repl .iframe-container iframe')
  const child = frame?.contentWindow
  if (!child || !frame || !frame.clientWidth || !frame.clientHeight || !choices.length) return
  const { clientWidth: width, clientHeight: height } = frame
  return new Promise<ReturnType<typeof observations>>((resolve) => {
    const { port1, port2 } = new MessageChannel()
    const finish = (data?: unknown) => {
      clearTimeout(timer)
      port1.close()
      try {
        resolve(frame.isConnected && frame.contentWindow === child && width === frame.clientWidth && height === frame.clientHeight
          ? observations(data, choices, width, height)
          : undefined)
      } catch {
        resolve(undefined)
      }
    }
    const timer = setTimeout(finish, 350)
    port1.onmessage = e => finish(e.data)
    port1.onmessageerror = () => finish()
    try {
      child.postMessage('play:measure', '*', [port2])
    } catch {
      finish()
    }
  })
}
