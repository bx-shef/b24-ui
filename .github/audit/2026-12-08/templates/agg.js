const m = require('./matrix.json');
const by = {};
for (const k in m) { const [id, p, vw, th] = k.split('|'); const v = m[k]; const d = by[id] ||= { n: 0, routes: new Set(), overflow: [], cons: {}, bad: {}, failed: {}, darkFail: [], small: {}, clip: {}, trunc: {}, tap: {}, h1: {}, edge: {} };
  d.n++; d.routes.add(p);
  if (v.pageOverflow) d.overflow.push(`${p}@${vw}/${th} ${v.scrollW} ${JSON.stringify(v.offenders.slice(0, 2))}`);
  for (const c of v.cons || []) d.cons[c.slice(0, 110)] = (d.cons[c.slice(0, 110)] || 0) + 1;
  for (const c of v.bad || []) d.bad[c] = (d.bad[c] || 0) + 1;
  for (const c of v.failed || []) d.failed[c] = (d.failed[c] || 0) + 1;
  if (th === 'dark' && !/dark/.test(v.htmlClass || '')) d.darkFail.push(p + '@' + vw + ' ' + v.bodyBg);
  for (const s of v.smallText || []) d.small[s.fs + 'px ' + s.t] = (d.small[s.fs + 'px ' + s.t] || 0) + 1;
  for (const s of v.clippedHidden || []) { const kk = `${p}@${vw} "${s.t}" r=${s.r}`; d.clip[kk] = s.by; }
  for (const s of v.truncated || []) { const kk = `${p}@${vw} "${s.t}" ${s.sw}>${s.cw}`; d.trunc[kk] = s.s; }
  for (const s of v.edgeText || []) { const kk = `${p}@${vw} "${s.t}" l=${s.l} r=${s.r}`; d.edge[kk] = s.s; }
  d.tap[`${p}@${vw}`] = v.nSmallTargets;
  d.h1[`${vw}`] ||= new Set(); (v.h?.h1 || []).forEach(x => d.h1[vw].add(x));
}
const f = process.argv[2]; const lim = +process.argv[3] || 8;
for (const id in by) { if (f && id !== f) continue; const d = by[id];
  console.log(`\n=== ${id}: loads=${d.n} routes=${d.routes.size}`);
  console.log(' overflow', d.overflow.length); d.overflow.slice(0, lim).forEach(x => console.log('   ', x.slice(0, 330)));
  console.log(' cons', Object.entries(d.cons).slice(0, lim).map(([a, b]) => b + 'x ' + a));
  console.log(' bad', Object.entries(d.bad).slice(0, lim).map(([a, b]) => b + 'x ' + a));
  console.log(' failed', Object.entries(d.failed).slice(0, 4).map(([a, b]) => b + 'x ' + a));
  console.log(' darkFail', d.darkFail.length, d.darkFail.slice(0, 3));
  console.log(' small<12', Object.entries(d.small).slice(0, lim).map(([a, b]) => b + 'x ' + a));
  console.log(' clip', Object.keys(d.clip).length, Object.entries(d.clip).slice(0, lim).map(([a, b]) => a + ' by ' + b.slice(0, 50)));
  console.log(' trunc', Object.keys(d.trunc).length, Object.entries(d.trunc).slice(0, lim).map(([a]) => a));
  console.log(' edge', Object.keys(d.edge).length, Object.entries(d.edge).slice(0, lim).map(([a]) => a));
  console.log(' h1', Object.entries(d.h1).map(([a, b]) => a + ':' + [...b].join(',')).join(' | '));
  const taps = Object.entries(d.tap).filter(([a]) => !a.endsWith('@1440')).sort((a, b) => b[1] - a[1]).slice(0, 4); console.log(' tap<40 top', taps.map(x => x.join('=')).join(' '));
}
