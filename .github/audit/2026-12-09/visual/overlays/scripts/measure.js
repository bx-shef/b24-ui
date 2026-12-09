// In-page measurement of the topmost open overlay. Returns plain JSON.
module.exports = function measure() {
  const vis = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const dialogs = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter(vis);
  if (!dialogs.length) return null;
  const dlg = dialogs[dialogs.length - 1];
  const R = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left * 10) / 10, y: Math.round(r.top * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, r: Math.round(r.right * 10) / 10, b: Math.round(r.bottom * 10) / 10 }; };
  const cs = (el) => getComputedStyle(el);
  const pad = (el) => { const s = cs(el); return [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(parseFloat); };
  const slot = (name) => { const els = [...dlg.querySelectorAll(`[data-slot="${name}"]`)].filter(vis).filter(e => e.closest('[role="dialog"], [role="alertdialog"]') === dlg); return els[0] || null; };
  const parseRgb = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (m) { const p = m[1].split(/[, /]+/).map(Number); return [p[0], p[1], p[2], p[3] === undefined ? 1 : p[3]]; } return null; };
  // resolve any css color to rgba via canvas
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const toRgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], +(d[3] / 255).toFixed(3)]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const over = (fg, bg) => { const a = fg[3]; return [0, 1, 2].map(i => Math.round(fg[i] * a + bg[i] * (1 - a))).concat([1]); };
  const contrast = (a, b) => { const l1 = lum(a), l2 = lum(b); return +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2); };
  const hex = (c) => '#' + c.slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join('') + (c[3] < 1 ? ` @${c[3]}` : '');
  const bgOf = (el) => { // effective opaque bg walking up
    let cur = el; const layers = [];
    while (cur && cur.nodeType === 1) { const c = toRgba(cs(cur).backgroundColor); if (c[3] > 0) { layers.push(c); if (c[3] >= 1) break; } cur = cur.parentElement; }
    let base = layers.length && layers[layers.length - 1][3] >= 1 ? layers.pop() : [255, 255, 255, 1];
    while (layers.length) base = over(layers.pop(), base);
    return base;
  };
  const vw = window.innerWidth, vh = window.innerHeight;
  const out = { vw, vh, dialogCount: dialogs.length };
  const d = R(dlg), ds = cs(dlg);
  const surface = bgOf(dlg);
  out.dialog = { rect: d, radius: [ds.borderTopLeftRadius, ds.borderTopRightRadius, ds.borderBottomRightRadius, ds.borderBottomLeftRadius].join(' '), bg: hex(surface), bgRaw: ds.backgroundColor, shadow: ds.boxShadow === 'none' ? 'none' : 'yes', ring: ds.boxShadow.includes('0px 0px 0px 1px') ? 'ring' : '', pad: pad(dlg), cls: dlg.className.toString().slice(0, 400), dataSlot: dlg.getAttribute('data-slot'), vaul: dlg.hasAttribute('data-vaul-drawer') };
  out.placement = (d.w >= vw - 1 && d.h >= vh - 1) ? 'fullscreen' : (Math.abs(d.b - vh) <= 1 && d.y > 1 && d.w >= vw - 1) ? 'bottom-sheet' : (Math.abs(d.b - vh) <= 1 && Math.abs(d.y) <= 1) ? (d.x <= 1 ? 'side-left full-height' : 'side-right full-height') : (Math.abs(d.b - vh) <= 1) ? 'bottom-anchored' : (Math.abs((d.x + d.w / 2) - vw / 2) <= 2 && Math.abs((d.y + d.h / 2) - vh / 2) <= 24) ? 'center' : 'other';
  out.margins = { left: d.x, right: +(vw - d.r).toFixed(1), top: d.y, bottom: +(vh - d.b).toFixed(1) };
  // overlay
  const ovs = [...document.querySelectorAll('[data-slot="overlay"], [data-vaul-overlay]')].filter(vis);
  const ov = ovs[ovs.length - 1];
  if (ov) { const s = cs(ov); out.overlay = { bg: s.backgroundColor, image: s.backgroundImage === 'none' ? '' : s.backgroundImage.slice(0, 160), blur: s.backdropFilter, count: ovs.length }; } else out.overlay = null;
  const slots = {};
  for (const n of ['header', 'body', 'footer', 'container', 'contentWrapper', 'wrapper', 'title', 'description', 'handle', 'actions']) {
    const el = slot(n); if (!el) continue; const s = cs(el);
    slots[n] = { rect: R(el), pad: pad(el), gap: s.gap, justify: s.justifyContent, dir: s.flexDirection, position: s.position, bt: [parseFloat(s.borderTopWidth), s.borderTopColor], bb: [parseFloat(s.borderBottomWidth), s.borderBottomColor], bg: s.backgroundColor, shadow: s.boxShadow === 'none' ? '' : s.boxShadow.slice(0, 90), overflowY: s.overflowY, scrollH: el.scrollHeight, clientH: el.clientHeight, fontSize: s.fontSize, lineHeight: s.lineHeight, fontWeight: s.fontWeight, mb: s.marginBottom, cls: el.className.toString().slice(0, 300) };
  }
  out.slots = slots;
  // dividers
  const div = (el, side) => { if (!el) return null; const s = cs(el); const w = parseFloat(side === 't' ? s.borderTopWidth : s.borderBottomWidth); if (!w) return { present: false }; const col = toRgba(side === 't' ? s.borderTopColor : s.borderBottomColor); const bg = bgOf(el); const eff = over(col, bg); return { present: true, width: w, color: hex(col), on: hex(bg), contrast: contrast(eff, bg) }; };
  out.dividers = { headerBottom: div(slot('header'), 'b'), footerTop: div(slot('footer'), 't'), bodyTop: div(slot('body'), 't'), bodyBottom: div(slot('body'), 'b') };
  // close
  let close = slot('close') || [...dlg.querySelectorAll('button')].filter(vis).find(b => /закрыть|close/i.test(b.getAttribute('aria-label') || ''));
  if (!close) { // slideover close may be outside content box but inside dialog
    close = [...document.querySelectorAll('[data-slot="close"]')].filter(vis).pop() || null; }
  if (close) { const c = R(close); out.close = { rect: c, fromTop: +(c.y - d.y).toFixed(1), fromRight: +(d.r - c.r).toFixed(1), fromLeft: +(c.x - d.x).toFixed(1), outside: c.r <= d.x + 1 || c.x >= d.r - 1, label: close.getAttribute('aria-label') || close.textContent.trim() }; } else out.close = null;
  // action buttons
  const allBtns = [...dlg.querySelectorAll('button, a[data-slot="base"], input[type=submit]')].filter(vis).filter(b => b !== close && !b.closest('[data-slot="close"]')).filter(b => b.closest('[role="dialog"], [role="alertdialog"]') === dlg);
  const footer = slot('footer');
  let actions = footer ? allBtns.filter(b => footer.contains(b)) : [];
  let actionsIn = footer && actions.length ? 'footer' : null;
  if (!actions.length) {
    // heuristic: last visual row of "real" buttons (with text label, height>=28) located in the lower part after all fields
    const labelled = allBtns.filter(b => b.textContent.trim().length > 0 && b.getBoundingClientRect().height >= 26 && !b.closest('[role="listbox"],[role="option"],[data-slot="item"]') && b.getAttribute('role') !== 'option' && b.getAttribute('role') !== 'combobox');
    if (labelled.length) {
      const maxB = Math.max(...labelled.map(b => b.getBoundingClientRect().bottom));
      const lastRow = labelled.filter(b => Math.abs(b.getBoundingClientRect().bottom - maxB) < 6);
      // only treat as actions if nothing else (text/inputs) is below this row
      actions = lastRow; actionsIn = slot('body') && slot('body').contains(lastRow[0]) ? 'body' : (slot('container') && slot('container').contains(lastRow[0]) ? 'container' : 'content');
    }
  }
  const leafs = [...dlg.querySelectorAll('input, textarea, select, p, span, label, h1, h2, h3, h4, li, td, time, a, img, svg, canvas, [data-slot="description"], [data-slot="title"], div')].filter(vis).filter(e => {
    if (e.closest('[role="dialog"], [role="alertdialog"]') !== dlg) return false;
    if (actions.some(a => a === e || a.contains(e) || e.contains(a))) return false;
    if (close && (close === e || close.contains(e))) return false;
    if (e.tagName === 'DIV') { return [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); }
    return true;
  });
  if (actions.length) {
    const rs = actions.map(R).sort((a, b) => a.x - b.x);
    const top = Math.min(...rs.map(r => r.y)), bottom = Math.max(...rs.map(r => r.b));
    const left = Math.min(...rs.map(r => r.x)), right = Math.max(...rs.map(r => r.r));
    const above = leafs.map(e => e.getBoundingClientRect()).filter(r => r.bottom <= top + 1 && r.bottom > d.y);
    const lastContentBottom = above.length ? Math.max(...above.map(r => r.bottom)) : null;
    const below = leafs.map(e => e.getBoundingClientRect()).filter(r => r.top >= bottom - 1 && r.bottom <= d.b + 1);
    const gaps = []; const row = actions.map(a => ({ el: a, r: a.getBoundingClientRect() })).sort((a, b) => a.r.left - b.r.left);
    const sameRow = row.every(x => Math.abs(x.r.top - row[0].r.top) < 6);
    if (sameRow) for (let i = 1; i < row.length; i++) gaps.push(+(row[i].r.left - row[i - 1].r.right).toFixed(1));
    else { const col = actions.map(a => a.getBoundingClientRect()).sort((a, b) => a.top - b.top); for (let i = 1; i < col.length; i++) gaps.push(+(col[i].top - col[i - 1].bottom).toFixed(1)); }
    const lg = +(left - d.x).toFixed(1), rg = +(d.r - right).toFixed(1);
    const align = (right - left) >= d.w - lg * 2 - 2 && Math.abs(lg - rg) < 3 ? (actions.length > 1 && sameRow ? 'space-between/full' : 'stretch') : Math.abs(lg - rg) < 3 ? 'center' : lg < rg ? 'left' : 'right';
    out.actions = { in: actionsIn, count: actions.length, layout: sameRow ? 'row' : 'column', order: row.map(x => ({ label: (x.el.textContent.trim() || x.el.getAttribute('aria-label') || '').slice(0, 30), h: +x.r.height.toFixed(1), w: +x.r.width.toFixed(1), bg: hex(toRgba(cs(x.el).backgroundColor)), type: x.el.getAttribute('type') })), heights: [...new Set(row.map(x => +x.r.height.toFixed(1)))], gaps, align, leftGap: lg, rightGap: rg, toDialogBottom: +(d.b - bottom).toFixed(1), toViewportBottom: +(vh - bottom).toFixed(1), fromLastContent: lastContentBottom === null ? null : +(top - lastContentBottom).toFixed(1), contentBelowActions: below.length };
  } else {
    out.actions = null;
    const rs = leafs.map(e => e.getBoundingClientRect()).filter(r => r.bottom <= d.b + 1 && r.height < d.h * 0.9);
    out.lastContentToBottom = rs.length ? +(d.b - Math.max(...rs.map(r => r.bottom))).toFixed(1) : null;
  }
  // first content from left edge / title position
  const title = slot('title'); if (title) { const t = R(title); out.titlePos = { fromTop: +(t.y - d.y).toFixed(1), fromLeft: +(t.x - d.x).toFixed(1), h: t.h }; }
  // scroll
  const scrollers = [dlg, ...dlg.querySelectorAll('*')].filter(e => { const s = cs(e); return /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 1; }).map(e => ({ slot: e.getAttribute('data-slot') || e.tagName.toLowerCase(), scrollH: e.scrollHeight, clientH: e.clientHeight }));
  const ovScroll = ov && /(auto|scroll)/.test(cs(ov).overflowY) && ov.scrollHeight > ov.clientHeight + 1;
  out.scroll = { inner: scrollers.slice(0, 3), overlayScrolls: !!ovScroll, pageOverflowX: document.documentElement.scrollWidth > vw + 1 };
  // safe-area usage: any matching rule on dialog parts
  let safe = [];
  try { for (const ss of document.styleSheets) { let rules; try { rules = ss.cssRules; } catch (e) { continue; } const walk = (rl) => { for (const r of rl) { if (r.cssRules && r.type !== 1) walk(r.cssRules); if (r.type === 1 && r.cssText.includes('safe-area-inset')) { try { if ([dlg, ...dlg.querySelectorAll('*')].some(e => e.matches(r.selectorText))) safe.push(r.selectorText.slice(0, 80)); } catch (e) {} } } }; walk(rules); } } catch (e) {}
  out.safeArea = safe.slice(0, 5);
  out.htmlClass = document.documentElement.className; out.bodyBg = cs(document.body).backgroundColor;
  return out;
};
