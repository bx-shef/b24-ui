// First linked example of each supported page. Keep user data and network actions
// out of probes. A changed fixture should fail visibly, not silently skip a check.
const overlays = {
  'modal': 'dialog',
  'promo-modal': 'dialog',
  'drawer': 'dialog',
  'slideover': 'dialog',
  'popover': 'dialog',
  'dropdown-menu': 'menu',
  'select': 'listbox',
  'select-menu': 'listbox',
  'input-menu': 'listbox'
}

const checks = {
  'checkbox': ['checkbox', 'aria-checked'],
  'checkbox-group': ['checkbox', 'aria-checked'],
  'switch': ['switch', 'aria-checked'],
  'radio-group': ['radio', 'aria-checked'],
  'tabs': ['tab', 'aria-selected'],
  'toggle': ['button', 'aria-pressed'],
  'accordion': ['button', 'aria-expanded'],
  'collapsible': ['button', 'aria-expanded'],
  'listbox': ['option', 'aria-selected']
}

export async function checkInteraction(route, frame, preview) {
  const options = { timeout: 5000 }
  const button = frame.getByRole('button').first()
  if (Object.hasOwn(overlays, route)) {
    const panel = frame.getByRole(overlays[route]).first()
    const trigger = route === 'select' ? frame.getByRole('combobox').first() : button
    await trigger.click(options)
    await panel.waitFor({ ...options, state: 'visible' })
    await preview.keyboard.press('Escape')
    await panel.waitFor({ ...options, state: 'hidden' })
  } else if (Object.hasOwn(checks, route)) {
    const [role, attr] = checks[route]
    const toggle = ['switch', 'checkbox', 'toggle'].includes(route)
    const control = toggle ? frame.getByRole(role).first() : frame.getByRole(role).and(frame.locator(`[${attr}="false"]`)).first()
    const target = await control.elementHandle(options)
    const before = await target.getAttribute(attr)
    await target.click(options)
    const after = await target.getAttribute(attr)
    if (!['true', 'false'].includes(before) || after !== String(before === 'false')) throw new Error(`${attr} did not change`)
  } else if (['input', 'textarea', 'command-palette', 'chat-prompt'].includes(route)) {
    const input = frame.locator('input:visible, textarea:visible').first()
    await input.fill('Пример', options)
    if (await input.inputValue(options) !== 'Пример') throw new Error('Input did not retain the value')
    await input.clear(options)
    if (await input.inputValue(options)) throw new Error('Clear failed')
  } else if (route === 'toast') {
    await button.click(options)
    await frame.locator('[data-slot="title"]').first().waitFor({ ...options, state: 'visible' })
  } else if (route === 'tooltip') {
    await button.hover(options)
    await frame.getByRole('tooltip').first().waitFor({ ...options, state: 'attached' })
  } else if (route === 'range') {
    const slider = frame.getByRole('slider').first()
    const before = await slider.getAttribute('aria-valuenow', options)
    await slider.press('ArrowRight', options)
    if (before === await slider.getAttribute('aria-valuenow', options)) throw new Error('Slider did not change')
  } else if (route === 'pagination') {
    const current = frame.locator('[aria-current="page"]')
    const before = Number(await current.textContent(options))
    await frame.locator('[data-slot="next"]').first().click(options)
    if (Number(await current.textContent(options)) !== before + 1) throw new Error('Next page failed')
  } else {
    return false
  }
  return true
}
