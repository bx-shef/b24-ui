export function trackAction(name: string) {
  document.dispatchEvent(new CustomEvent('template-action', { detail: { name } }))
}
