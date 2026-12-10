// Диагностика: почему в годовом виде на ≥sm у «сегодня» нет кружка
const L = require('./lib.cjs')
;(async () => { const b = await L.chromium.launch(); const res = {}
for (const vp of ['desktop','tablet','phone']) {
 const { page, ctx } = await L.open(b, { theme: 'light', vp, dsf: 1, touch: vp==='phone' }); await L.go(page, 'year')
 res[vp] = await page.evaluate(() => { const g=document.querySelector('section[data-month="12"] .grid.mt-1'); const as=[...g.querySelectorAll('a')]; const a=as.find(a=>a.textContent.trim()==='9'); const s=getComputedStyle(a); const r=a.getBoundingClientRect(); const gs=getComputedStyle(g)
   const rules=[]; for (const sh of document.styleSheets){ let cr; try{cr=sh.cssRules}catch{continue}; const walk=(list,ctx)=>{for(const rule of list){ if(rule.cssRules&&rule.cssRules.length&&!rule.selectorText) walk(rule.cssRules, ctx+' '+(rule.conditionText||rule.name||'')); else if(rule.selectorText&&/^\.(sm\\:size-6|size-6|w-full|max-w-4|sm\\:max-w-none|aspect-square)$/.test(rule.selectorText)) {rules.push(ctx.trim()+' '+rule.cssText.slice(0,160)); if(rule.cssRules) walk(rule.cssRules, ctx+' '+rule.selectorText)}}}; walk(cr,'') }
   return { width:s.width,height:s.height,minWidth:s.minWidth,maxWidth:s.maxWidth,aspect:s.aspectRatio,display:s.display, rect:[r.x,r.y,r.width,r.height], gridCols:gs.gridTemplateColumns, justifyItems:gs.justifyItems, allWidths:[...new Set(as.map(x=>x.getBoundingClientRect().width))], rules } })
 await ctx.close() }
console.log(JSON.stringify(res,null,1)); L.save('year-today-diagnosis.json', res)
await b.close() })()
