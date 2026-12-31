const checked = new Set<string>()

export function warnUndetected(name: string, root = document.documentElement) {
  if (checked.has(name)) return
  function missing() {
    const view = root.ownerDocument?.defaultView
    if (!root.isConnected || typeof view?.getComputedStyle !== 'function') return undefined
    const names = view.getComputedStyle(root).getPropertyValue('--b24ui-detected').trim()
    return names ? !names.split(/\s+/).includes(name) : undefined
  }
  const absent = missing()
  if (absent === undefined) return
  checked.add(name)
  // Allow the watcher to refresh CSS before reporting a new component.
  if (!absent) return
  root.ownerDocument.defaultView?.setTimeout(() => {
    if (!missing()) return
    console.warn(`[Bitrix24 UI] Add dynamically resolved components to componentDetection: ['${name[0]!.toUpperCase() + name.slice(1)}']`)
  }, 1000)
}
