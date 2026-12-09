const id = process.argv[2]; const d = require('../data/measures-' + id + '.json');
for (const k of Object.keys(d).filter(k => k.endsWith('light'))) { const v = d[k]; console.log('\n==', k, 'bodyH', v.body.sh, 'header', v.header[0] && v.header[0].h);
  for (const h of v.head) console.log('  ', h.tag, parseFloat(h.fs) + '/' + parseFloat(h.lh), h.fw, 'x' + h.x, 'y' + h.y, 'w' + h.w, h.ta, 'mt' + h.mt, '|', h.t.slice(0, 34));
  console.log('  containers:', [...new Set(v.containers.map(c => c.x + '..' + (c.x + c.w)))].join(' , '));
  console.log('  p:', Object.entries(v.p.reduce((a, p) => { const k = parseFloat(p.fs) + '/' + parseFloat(p.lh) + ' ' + p.color; a[k] = (a[k] || 0) + 1; return a; }, {})).map(e => e.join(' x')).join(' ; '));
  console.log('  btn:', v.btn.filter(b => b.t).map(b => b.t.slice(0, 16) + ' h' + b.h + ' ' + parseFloat(b.fs)).join(' | '));
  console.log('  inputs:', v.inputs.map(b => b.tag + ' x' + b.x + ' y' + b.y + ' w' + b.w + ' h' + b.h + ' ' + parseFloat(b.fs) + ' bc ' + b.bc + ' ' + b.t.slice(0, 14)).join(' | ')); }
