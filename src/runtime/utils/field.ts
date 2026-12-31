// Nested fields receive the same bubbling click. Only the innermost may focus.
const handled = new WeakSet<MouseEvent>()

/** Keep interactive slot content and text selection independent of the field. */
export function isFieldClick(event: MouseEvent) {
  if (event.defaultPrevented || handled.has(event)) return false
  handled.add(event)

  const box = event.currentTarget as HTMLElement
  const target = event.target as Element
  const control = target.closest('input, textarea, select, button, a, label, summary, [tabindex], [contenteditable], [role="button"], [role="link"]')
  if (control && control !== box && box.contains(control)) return false

  return !box.ownerDocument.getSelection()?.toString().trim()
}
