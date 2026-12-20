import type { SFCParseResult, SFCTemplateCompileOptions } from 'vue/compiler-sfc'

export type Target = { offset: number, component: string, index: number, label: string, repeated: boolean }

const supported = /^B24[A-Z]\w*$/
const marker = 'data-play-node'
type Transform = NonNullable<NonNullable<SFCTemplateCompileOptions['compilerOptions']>['nodeTransforms']>[number]

// Only compiled output contains markers. Replacing the node avoids adding
// attributes to the props array shared with the editor's parsed SFC.
export const markTarget: Transform = (node, ctx) => {
  if (ctx.filename !== 'src/App.vue' || node.type !== 1 || !supported.test(node.tag)
    || node.props.some(p => p.name === marker)) return
  const loc = node.loc
  ctx.replaceNode({ ...node, props: [...node.props, {
    type: 6, name: marker, nameLoc: loc, loc, value: { type: 2, content: String(loc.start.offset), loc }
  }] })
}

export function targets({ descriptor, errors }: SFCParseResult) {
  const result: Target[] = []
  const counts = new Map<string, number>()
  if (errors.length) return result
  const queue = (descriptor.template?.ast?.children ?? []).map(node => ({ node, loop: false }))
  while (queue.length) {
    const { node, loop } = queue.shift()!
    if (node.type !== 1) continue
    const repeated = loop || node.props.some(p => p.type === 7 && p.name === 'for')
    queue.unshift(...node.children.map(child => ({ node: child, loop: repeated })))
    const key = node.tag.replaceAll('-', '').toLowerCase()
    const index = counts.get(key) ?? 0
    counts.set(key, index + 1)
    if (!supported.test(node.tag)) continue
    const prop = node.props.find(p => p.type === 6 && ['label', 'title', 'placeholder', 'aria-label'].includes(p.name))
    const caption = prop?.type === 6 ? prop.value?.content.slice(0, 45) : ''
    const label = node.tag + ' №' + (index + 1) + (caption ? ' · ' + caption : '') + (repeated ? ' (весь цикл)' : '')
    result.push({ component: node.tag, index, offset: node.loc.start.offset, label, repeated })
  }
  return result
}

// Runs only inside the opaque iframe. It cannot read or submit the prompt.
// The one-shot port carries a template offset or cancellation, never DOM text.
export function installPicker() {
  // Keep focus local. Never take it from the chat or reopen the mobile
  // keyboard on an edit. Restore only when the preview itself regains focus.
  let last: HTMLElement | undefined
  window.addEventListener('focusin', (event) => {
    last = event.target instanceof HTMLElement ? event.target : undefined
  })
  window.addEventListener('focus', () => {
    if (document.activeElement === document.body && last?.isConnected && last.getClientRects().length) {
      last.focus({ preventScroll: true })
    }
  })
  let stop: (() => void) | undefined
  window.addEventListener('message', (event) => {
    if (event.source !== parent || event.data !== 'play:pick' || !event.ports[0]) return
    stop?.()
    const port = event.ports[0]
    const controller = new AbortController()
    const options = { capture: true, signal: controller.signal }
    const style = document.createElement('style')
    style.textContent = '[data-play-node]:hover { outline: 2px solid #0075ed !important; cursor: crosshair !important }'
    document.head.append(style)
    const finish = (value = -1) => {
      controller.abort()
      style.remove()
      port.postMessage(value)
      port.close()
      stop = undefined
    }
    stop = finish
    port.onmessage = () => finish()
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopImmediatePropagation()
      finish()
    }, options)
    window.addEventListener('click', (e) => {
      e.preventDefault()
      e.stopImmediatePropagation()
      const el = e.target instanceof Element && e.target.closest('[data-play-node]')
      finish(el ? Number(el.getAttribute('data-play-node')) : -2)
    }, options)
  })
}
