import { expect, it, vi } from 'vitest'
import { warnUndetected } from '../../src/runtime/utils/detectionWarning'

it('only schedules missing names and tolerates a partially disposed window', () => {
  const setTimeout = vi.fn()
  const view = { setTimeout, getComputedStyle: vi.fn() }
  const root = { isConnected: true, ownerDocument: { defaultView: view } } as unknown as HTMLElement
  let names = ''
  view.getComputedStyle.mockReturnValue({ getPropertyValue: (key: string) => key === '--b24ui-themes' ? 'input button table carousel' : names })
  warnUndetected('button', root)
  names = 'input'
  warnUndetected('input', root)
  expect(setTimeout).not.toHaveBeenCalled()
  // A mount before CSS arrived must not suppress a later diagnostic.
  warnUndetected('button', root)
  expect(setTimeout).toHaveBeenCalledOnce()
  Reflect.deleteProperty(view, 'getComputedStyle')
  expect(() => setTimeout.mock.calls[0]![0]()).not.toThrow()
})

it('rechecks after HMR and warns once for an unresolved name', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  try {
    let names = 'button'
    const setTimeout = vi.fn()
    const view = { setTimeout, getComputedStyle: () => ({ getPropertyValue: (key: string) => key === '--b24ui-themes' ? 'input button table carousel' : names }) }
    const root = { isConnected: true, ownerDocument: { defaultView: view } } as unknown as HTMLElement
    warnUndetected('projectWidget', root)
    expect(setTimeout).not.toHaveBeenCalled()
    warnUndetected('table', root)
    warnUndetected('carousel', root)
    warnUndetected('carousel', root)
    names = 'button table'
    for (const [run] of setTimeout.mock.calls) run()
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('Carousel'))
  } finally {
    warn.mockRestore()
  }
})
