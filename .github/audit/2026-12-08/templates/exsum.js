const r = require('./explore.json'); const f = process.argv[2]; const mode = process.argv[3] || 'issues';
for (const k in r) { if (f && !k.startsWith(f)) continue; const v = r[k]; const lines = [];
  for (const i of v.items) { const fl = [];
    if (i.err) fl.push('ERR ' + i.err);
    for (const o of i.ov || []) { if (o.offX) fl.push(`offX ${o.role} l=${o.l} r=${o.r}`); if (o.offY && !o.scrollable) fl.push(`offY ${o.role} t=${o.t} b=${o.b}`); else if (o.offY) fl.push(`offY(scroll) ${o.role} t=${o.t} b=${o.b}`); if (o.innerOut.length) fl.push('innerOut ' + JSON.stringify(o.innerOut.slice(0, 2))); }
    if (i.ov && i.escCloses === false) fl.push('ESC-noclose still=' + i.stillOpen);
    if (i.focusTrap === false) fl.push('focusTrap=false'); if (i.scrollLock === false) fl.push('scrollLock=false'); if (i.overlayCloses === false) fl.push('overlayClick-noclose');
    if (mode === 'all' || fl.length) lines.push(`   [${i.label || '(no name)'}] ${i.w}x${i.h} ${i.nav ? 'NAV ' + i.nav : ''} ${(i.ov || []).map(o => `${o.role}${o.modal ? '(modal)' : ''} ${o.w}x${o.h}@${o.l},${o.t} "${o.title || o.text.slice(0, 30)}" trap=${i.focusTrap} lock=${i.scrollLock} esc=${i.escCloses} ovl=${i.overlayCloses} small=${o.small}`).join(' + ')} ${fl.join(' ; ')} ${i.shot || ''}`.slice(0, 420)); }
  console.log(k, 'trig=' + v.nTriggers, 'noName=' + v.noName, 'cons=' + v.cons.length, v.cons[0] || ''); lines.forEach(l => console.log(l)); }
