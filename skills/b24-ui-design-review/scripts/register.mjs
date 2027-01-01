// Opt-in heuristics for a populated Russian CRM desktop register.
// Returns no content. A positive signal still needs interaction and visual review.
export async function inspectRegister(page) {
  return page.evaluate(() => {
    const visible = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && el.getClientRects().length
    const all = (selector, root = document) => Array.from(root.querySelectorAll(selector)).filter(visible)
    const box = el => el.getBoundingClientRect()
    const label = el => (el.textContent || el.getAttribute('aria-label') || '').trim()
    const none = { filter: null, create: null, count: null, summary: null, menu: null, pagination: null }
    const tables = all('table')
    const titles = all('h1,[role="heading"][aria-level="1"]')
    if (innerWidth < 1024 || tables.length !== 1 || titles.length !== 1 || all('[aria-modal=true]').length) return none
    const rows = all('tbody tr', tables[0]).filter(row => row.cells.length > 1)
    if (!rows.length) return none
    const title = box(titles[0])
    const table = box(tables[0])
    let bottom = table.bottom
    for (let parent = tables[0].parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      if (getComputedStyle(parent).overflowY !== 'visible') bottom = Math.min(bottom, box(parent).bottom)
    }
    const controls = all('button,a,[role=button],[role=combobox],select')
    const top = controls.filter(el => box(el).bottom <= table.top)
    const footer = controls.filter(el => box(el).top >= bottom - 1)
    const below = all('span,p,div,small,strong').filter(el => box(el).top >= bottom - 1 && !el.querySelector('button,select,[role=combobox]'))
    const create = top.find(el => /создать|добавить/i.test(label(el)))
    const green = (el) => {
      const rgb = getComputedStyle(el).backgroundColor.match(/^rgb\((\d+), (\d+), (\d+)\)$/)
      return rgb ? +rgb[2] > +rgb[1] && +rgb[2] > +rgb[3] : null
    }
    return {
      filter: all('[data-entry] [aria-haspopup=dialog],[data-slot=compactButton][aria-haspopup=dialog]').some(el => box(el).top < table.top),
      create: !!create && Math.abs(box(create).top - title.top) < 32 && box(create).left >= title.left && box(create).left - title.right < 96 && green(create),
      count: !/\d+\s*$/.test(label(titles[0])) && !all('span,small,div').some(el => /^\d+$/.test(label(el)) && Math.abs(box(el).left - title.right) < 45 && box(el).top < title.bottom && box(el).bottom > title.top),
      summary: !all('div,p,span,[role=status]').some(el => box(el).top >= title.bottom && box(el).bottom <= table.top && /^найдено:?\s*\d/i.test(label(el))),
      menu: rows.every(row => all('[aria-haspopup=menu],button', row).some(el => el.getAttribute('aria-haspopup') === 'menu' || /меню|операции|действия/i.test(label(el)))),
      pagination: footer.some(el => /^\d+$/.test(label(el)) && Math.abs(box(el).left - table.left - table.width / 2) < table.width / 5)
        && footer.some(el => box(el).left > table.left + table.width * 0.65 && el.matches('select,[role=combobox],[aria-haspopup=listbox]'))
        && below.some(el => box(el).left < table.left + table.width * 0.4 && /всего|выбрано|из\s+\d|отмечено/i.test(label(el)))
    }
  })
}
