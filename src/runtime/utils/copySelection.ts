// Only called during a copy action when the async Clipboard API cannot write.
export function copySelection(text: string): boolean {
  if (typeof document.execCommand !== 'function') return false

  const active = document.activeElement
  const field = active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement ? active : null
  const start = field?.selectionStart
  const end = field?.selectionEnd
  const direction = field?.selectionDirection
  const selection = document.getSelection()
  const ranges = Array.from({ length: selection?.rangeCount ?? 0 }, (_, i) => selection!.getRangeAt(i).cloneRange())

  const area = document.createElement('textarea')
  area.readOnly = true
  area.value = text
  area.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none;font-size:16px'
  try {
    document.body.append(area)
    area.focus({ preventScroll: true })
    area.select()
    // A focus trap can redirect focus. Never copy an unrelated selection.
    if (document.activeElement !== area) return false
    return document.execCommand('copy')
  } finally {
    area.remove()
    if (active instanceof HTMLElement && active.isConnected) active.focus({ preventScroll: true })
    selection?.removeAllRanges()
    for (const range of ranges) selection?.addRange(range)
    if (field && start != null && end != null) field.setSelectionRange(start, end, direction ?? undefined)
  }
}
