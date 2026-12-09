const m = require('./matrix.json'); const f = process.argv[2];
for (const k in m) { if (f && !k.startsWith(f)) continue; const v = m[k];
  const flags = [];
  if (v.status !== 200) flags.push('st=' + v.status);
  if (v.pageOverflow) flags.push('OVERFLOW ' + v.scrollW + '>' + v.vw + ' ' + JSON.stringify(v.offenders.slice(0, 3)));
  if (v.cons?.length) flags.push('cons=' + v.cons.length + ' ' + v.cons[0].slice(0, 100));
  if (v.failed?.length) flags.push('failed=' + v.failed.length + ' ' + v.failed[0]);
  if (v.bad?.length) flags.push('bad=' + v.bad.length + ' ' + v.bad[0]);
  if (v.clippedHidden?.length) flags.push('clip=' + JSON.stringify(v.clippedHidden.slice(0, 2)));
  if (v.nSmallText) flags.push('small<12=' + v.nSmallText + ' ' + JSON.stringify(v.smallText[0]));
  if (v.edgeText?.length) flags.push('edge=' + JSON.stringify(v.edgeText[0]));
  if (v.truncated?.length) flags.push('trunc=' + JSON.stringify(v.truncated[0]));
  const dark = /dark/.test(v.htmlClass || '');
  console.log(k, '| dark=' + dark, v.bodyBg, '| tap<40=' + v.nSmallTargets, '| h1=' + (v.h?.h1 || ''), 'h2=' + (v.h?.h2 || ''), '|', flags.join(' ; ').slice(0, 600));
}
