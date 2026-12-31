// Caller selects the top-level Slideover. Only numeric geometry leaves the browser.
export async function measurePanel(dialog) {
  return dialog.evaluate((root) => {
    const body = root.querySelector(':scope > [data-slot="body"]')
    const footer = root.querySelector(':scope > [data-slot="footer"]')
    const visible = el => el?.checkVisibility({ visibilityProperty: true, opacityProperty: true })
    if (![root, body, footer].every(visible)) return null
    const rect = root.getBoundingClientRect()
    const area = body.getBoundingClientRect()
    const actions = footer.getBoundingClientRect()
    if (!rect.width || !area.height || !actions.height || body.scrollTop || actions.top < area.top) return null
    const view = root.ownerDocument.defaultView
    const walker = root.ownerDocument.createTreeWalker(body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
    let bottom = area.top
    const range = root.ownerDocument.createRange()
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.nodeType === Node.TEXT_NODE
      const el = text ? node.parentElement : node
      if (text ? !node.textContent.trim() : !el.matches('input,textarea,select,button,img,svg,canvas,video,[role="button"]')) continue
      if (!visible(el)) continue
      if (text) range.selectNodeContents(node)
      let { left, top, right, bottom: end } = area
      for (let parent = text ? el : el.parentElement; parent && parent !== body; parent = parent.parentElement) {
        const style = view.getComputedStyle(parent)
        if (style.overflowX === 'visible' && style.overflowY === 'visible') continue
        const clip = parent.getBoundingClientRect()
        if (style.overflowX !== 'visible') {
          left = Math.max(left, clip.left)
          right = Math.min(right, clip.right)
        }
        if (style.overflowY !== 'visible') {
          top = Math.max(top, clip.top)
          end = Math.min(end, clip.bottom)
        }
      }
      for (const box of (text ? range : el).getClientRects()) {
        if (Math.min(right, box.right) <= Math.max(left, box.left)) continue
        const edge = Math.min(end, box.bottom)
        if (edge > Math.max(top, box.top)) bottom = Math.max(bottom, edge)
      }
    }
    if (bottom <= area.top) return null
    return {
      viewport: view.innerWidth,
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      gap: Math.max(0, Math.round(actions.top - bottom))
    }
  })
}

// Heuristics trigger comparison, never automatic approval or a change of layout.
export function panelReview(metrics, layout) {
  if (!['short', 'wide', 'sheet'].includes(layout)
    || !['viewport', 'width', 'height', 'gap'].every(key => Number.isFinite(metrics?.[key]) && metrics[key] >= (key === 'gap' ? 0 : 1))) return null
  const { viewport, width, height, gap } = metrics
  const review = []
  if (width > viewport) review.push('overflow')
  if (layout === 'short' && width > 720 && width > viewport * 0.65) review.push('width')
  if (gap > 160 && gap > height / 3) review.push('gap')
  return review
}
