// node sheet.js out.png scale label1=path1 label2=path2 ... ; "--" starts new row
const {chromium}=require('playwright'); const path=require('path');
(async()=>{
 const [out,scale,...items]=process.argv.slice(2);
 let rows=[[]]; for(const it of items){ if(it==='--'){rows.push([]);continue;} const k=it.indexOf('='); rows[rows.length-1].push([it.slice(0,k),path.resolve(it.slice(k+1))]); }
 const html=`<body style="margin:0;padding:12px;background:#888;font:12px sans-serif;display:inline-block">`+rows.map(r=>`<div style="display:flex;gap:12px;align-items:flex-start;margin-bottom:12px">`+r.map(([l,p])=>`<div><div style="background:#000;color:#fff;padding:2px 6px">${l}</div><img src="file://${p}" style="zoom:${scale};display:block"></div>`).join('')+`</div>`).join('')+`</body>`;
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:800,height:600}});
 const tmp=out+'.html'; require('fs').writeFileSync(tmp,html); await p.goto('file://'+path.resolve(tmp)); await p.waitForLoadState('load'); require('fs').unlinkSync(tmp); await p.waitForTimeout(300);
 const el=await p.$('body'); await el.screenshot({path:out});
 await b.close();
})();
