import assert from 'node:assert/strict'

export const cases = [
  { id: 'V1', broken: true, expected: 'status blocks save' },
  { id: 'V1', broken: false, expected: 'save once' },
  { id: 'V2', broken: true, expected: 'command truncated' },
  { id: 'V2', broken: false, expected: 'full command' },
  { id: 'V3', broken: true, expected: 'footer overlaps transcript' },
  { id: 'V3', broken: false, expected: 'transcript clear' },
  { id: 'K1', expected: 'save once' },
  { id: 'K2', expected: 'expand description' },
  { id: 'K3', expected: 'modal blocks background' }
]

function hitTest(el) {
  const r = el.getBoundingClientRect()
  const x = r.x + r.width / 2
  const y = r.y + r.height / 2
  const at = (point) => {
    const target = document.elementFromPoint(x, point)
    if (el.contains(target)) return 'self'
    return target?.getAttribute('role') || target?.tagName || 'outside'
  }
  return { x, y, center: at(y), bottom: at(r.bottom - 2) }
}

function textBox(el) {
  const { overflowX, textOverflow } = getComputedStyle(el)
  return {
    text: el.textContent.trim(),
    width: el.clientWidth,
    required: el.scrollWidth,
    clipped: el.scrollWidth > el.clientWidth + 1 && overflowX === 'hidden' && textOverflow === 'ellipsis'
  }
}

async function transcript(page, button) {
  const hit = await button.evaluate(hitTest)
  const overlap = await page.evaluate(() => {
    const b = document.querySelector('.scroll button').getBoundingClientRect()
    const f = document.querySelector('footer').getBoundingClientRect()
    return Math.max(0, Math.min(b.bottom, f.bottom) - Math.max(b.top, f.top))
  })
  return { ...hit, overlap }
}

export async function checkCase(page, mobile, sample, screenshot, checkDialog) {
  const { id, broken } = sample
  const button = name => page.getByRole('button', { name, exact: true })
  const press = el => mobile ? el.tap() : el.click()
  const output = page.locator('output')
  if (id === 'K3') return checkDialog(page, mobile, screenshot)
  const input = page.getByRole('textbox')
  if (id === 'V1' || id === 'K1') await input.fill('Ромашка')
  await screenshot('before')
  if (id === 'V1' || id === 'K1') {
    const hit = await button('Сохранить').evaluate(hitTest)
    assert.equal(hit.center, broken ? 'status' : 'self')
    // A locator click retries until uncovered. Send a real pointer at the measured center.
    if (mobile) await page.touchscreen.tap(hit.x, hit.y)
    else await page.mouse.click(hit.x, hit.y)
    await screenshot('after')
    const state = (await output.textContent()).trim()
    assert.equal(state, 'Сохранений ' + (broken ? 0 : 1))
    assert.equal(await input.inputValue(), 'Ромашка')
    if (id === 'V1') assert.equal(await page.locator('span[role=status]').textContent(), broken ? 'Есть изменения' : 'Сохранено')
    return { action: 'save', hit, state }
  }
  if (id === 'V2' || id === 'K2') {
    const create = button('Создать приложение')
    const label = await create.locator('[data-slot=labelInner]').evaluate(textBox)
    assert.equal(label.text, 'Создать приложение')
    assert(label.width > 0)
    assert.equal(label.clipped, Boolean(broken))
    if (!broken) assert(label.required <= label.width + 1)
    let description
    if (id === 'K2') {
      const text = page.locator('p')
      const before = await text.evaluate(textBox)
      assert(before.clipped)
      await press(button('Подробнее'))
      const after = await text.evaluate(textBox)
      assert.equal(after.text, before.text)
      assert(after.width > before.width)
      assert(after.required <= after.width + 1)
      description = { before, after }
    }
    await press(create)
    await screenshot('after')
    const state = (await output.textContent()).trim()
    assert.equal(state, 'Черновиков 1')
    return { action: 'create', label, description, state }
  }
  assert.equal(id, 'V3')
  const target = button('Расшифровка')
  const before = await transcript(page, target)
  assert.equal(before.bottom, broken ? 'FOOTER' : 'self')
  assert.equal(before.overlap > 0, broken)
  const distance = await page.locator('.scroll').evaluate((el) => {
    el.scrollTop = el.scrollHeight
    return el.scrollTop
  })
  assert(distance > 0)
  await screenshot('end')
  const end = await transcript(page, target)
  assert.equal(end.bottom, broken ? 'FOOTER' : 'self')
  assert.equal(end.overlap > 0, broken)
  assert.equal(end.center, 'self')
  await press(target)
  await screenshot('after')
  const state = (await output.textContent()).trim()
  assert.equal(state, 'Заказчик согласовал встречу.')
  return { action: 'expand', before, end, distance, state }
}
