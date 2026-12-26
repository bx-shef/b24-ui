// Serialized into the opaque frame. Reply to the parent with one bit only.
// A preview is untrusted; this is a rendering check, never an authorization.
export function installPartProbe() {
  window.addEventListener('message', (event) => {
    const marker = event.data?.playPart
    const port = event.ports[0]
    if (event.source !== parent || !port || typeof marker !== 'string' || !/^[a-f0-9-]{36}$/.test(marker)) return
    const part = document.querySelector('[data-play-part="' + marker + '"]')
    const visible = part && !document.documentElement.hasAttribute('data-play-error')
      && Array.from(part.querySelectorAll('*')).slice(0, 512).some((node) => {
        if (!node.matches('button,input,textarea,select,svg,img,canvas,[role]') && !Array.from(node.childNodes).some(c => c.nodeType === 3 && c.textContent?.trim())) return false
        const rect = node.getBoundingClientRect()
        if (!rect.width || !rect.height) return false
        for (let parent: Element | null = node; parent; parent = parent.parentElement) {
          const style = getComputedStyle(parent)
          if (style.visibility !== 'visible' || style.opacity === '0') return false
        }
        // A new sibling is often below the fold. Bring it into view, then
        // verify a point in the visible part, including ancestor clipping.
        if (rect.bottom <= 0 || rect.top >= innerHeight) node.scrollIntoView({ block: 'nearest', behavior: 'instant' })
        const box = node.getBoundingClientRect()
        const x = (Math.max(0, box.left) + Math.min(innerWidth, box.right)) / 2
        const y = (Math.max(0, box.top) + Math.min(innerHeight, box.bottom)) / 2
        return box.right > 0 && box.left < innerWidth && box.bottom > 0 && box.top < innerHeight
          && node.contains(document.elementFromPoint(x, y))
      })
    port.postMessage(!!visible)
    port.close()
  })
}

function probe(marker: string) {
  const frame = document.querySelector<HTMLIFrameElement>('.vue-repl .iframe-container iframe')
  const child = frame?.contentWindow
  if (!child || !frame?.clientWidth || !frame.clientHeight) return false
  return new Promise<boolean>((resolve) => {
    const { port1, port2 } = new MessageChannel()
    const done = (success: boolean) => {
      clearTimeout(timer)
      port1.close()
      resolve(success && frame.isConnected && frame.contentWindow === child)
    }
    const timer = setTimeout(() => done(false), 350)
    port1.onmessage = event => done(event.data === true)
    try {
      child.postMessage({ playPart: marker }, '*', [port2])
    } catch {
      done(false)
    }
  })
}

export async function checkPart(marker: string) {
  for (const delay of [250, 500, 900, 1600, 2600]) {
    await new Promise(resolve => setTimeout(resolve, delay))
    if (await probe(marker)) return true
  }
  return false
}
