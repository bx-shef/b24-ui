/**
 * Copy text through a temporary field when the Clipboard API cannot write.
 * @param text Plain text to copy, including whitespace.
 * @param container Keeps the field inside the button's focus trap.
 * @param isCurrent Checks that focus handlers did not invalidate the request.
 * @returns Whether the browser accepted the copy command.
 */
export function copySelection(text: string, container: HTMLElement, isCurrent: () => boolean): boolean {
  if (typeof document.execCommand !== 'function') return false

  const active = document.activeElement
  const field = active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement ? active : null
  const start = field?.selectionStart
  const end = field?.selectionEnd
  const direction = field?.selectionDirection
  const selection = document.getSelection()
  const ranges = Array.from({ length: selection?.rangeCount ?? 0 }, (_, i) => selection!.getRangeAt(i).cloneRange())

  // Cloned ranges store ordered boundaries, not the direction of selection.
  const range = ranges.length === 1 ? ranges[0] : undefined
  const backward = range && !range.collapsed && selection?.anchorNode === range.endContainer && selection.anchorOffset === range.endOffset

  const area = document.createElement('textarea')
  area.readOnly = true
  area.value = text
  area.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none;font-size:16px'
  try {
    // Keep the temporary field inside the same focus trap as the button.
    container.append(area)
    area.focus({ preventScroll: true })
    area.select()
    // Focus handlers can synchronously redirect focus or invalidate this write.
    if (document.activeElement !== area || !isCurrent()) return false
    return document.execCommand('copy')
  } finally {
    area.remove()
    try {
      if (active instanceof HTMLElement && active.isConnected) active.focus({ preventScroll: true })
      selection?.removeAllRanges()
      if (backward && selection?.setBaseAndExtent) {
        selection.setBaseAndExtent(range.endContainer, range.endOffset, range.startContainer, range.startOffset)
      } else {
        for (const saved of ranges) selection?.addRange(saved)
      }
      if (field && start != null && end != null) field.setSelectionRange(start, end, direction ?? undefined)
    } catch {
      // Focus handlers can invalidate a saved selection. Keep the copy result.
    }
  }
}
