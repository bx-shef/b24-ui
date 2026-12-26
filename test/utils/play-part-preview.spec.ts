import { expect, it, vi } from 'vitest'
import { installPartProbe } from '../../playgrounds/repl/src/partPreview'

it('reports only a rendered and reachable element through the parent channel', () => {
  const marker = '12345678-1234-4321-8234-123456789012'
  const part = document.createElement('div')
  part.dataset.playPart = marker
  const box = document.createElement('div')
  const button = document.createElement('button')
  part.append(box)
  document.body.append(part)
  const port = { postMessage: vi.fn(), close: vi.fn() }
  const listen = vi.spyOn(window, 'addEventListener')
  const hit = Object.getOwnPropertyDescriptor(document, 'elementFromPoint')
  try {
    installPartProbe()
    const handler = listen.mock.calls.find(([name]) => name === 'message')![1] as EventListener
    const send = (source: Window | null, playPart = marker) => handler({
      source, data: { playPart }, ports: [port]
    } as unknown as MessageEvent)
    const rect = () => new DOMRect(10, 8, 100, 30)
    box.getBoundingClientRect = rect
    button.getBoundingClientRect = rect
    Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: () => button })
    send(null)
    send(parent, 'invalid')
    expect(port.postMessage).not.toHaveBeenCalled()
    send(parent)
    expect(port.postMessage).toHaveBeenLastCalledWith(false)
    box.append(button)
    for (const node of [button, box, part, document.body, document.documentElement]) node.style.visibility = 'visible'
    send(parent)
    expect(port.postMessage).toHaveBeenLastCalledWith(true)
    box.style.opacity = '0'
    send(parent)
    expect(port.postMessage).toHaveBeenLastCalledWith(false)
    box.style.opacity = '1'
    Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: () => box })
    send(parent)
    expect(port.postMessage).toHaveBeenLastCalledWith(false)
    expect(port.close).toHaveBeenCalledTimes(4)
  } finally {
    const listener = listen.mock.calls.find(([name]) => name === 'message')?.[1]
    if (listener) window.removeEventListener('message', listener)
    listen.mockRestore()
    if (hit) Object.defineProperty(document, 'elementFromPoint', hit)
    else Reflect.deleteProperty(document, 'elementFromPoint')
    part.remove()
    document.body.style.removeProperty('visibility')
    document.documentElement.style.removeProperty('visibility')
  }
})
