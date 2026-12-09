const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const u of ['https://dashboard.templates.bx-shef.by/','https://dashboard-vue.templates.bx-shef.by/','https://saas.templates.bx-shef.by/','https://landing.templates.bx-shef.by/']) {
    const c = await b.newContext({ viewport:{width:1440,height:900}, colorScheme:'dark', ignoreHTTPSErrors:false });
    const p = await c.newPage();
    const errs=[]; p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200))});
    try { const r = await p.goto(u,{waitUntil:'networkidle',timeout:60000}); console.log(u, r.status()); } catch(e){ console.log(u,'ERR',e.message.slice(0,200)); continue; }
    await p.waitForTimeout(1500);
    console.log(' html class:', await p.evaluate(()=>document.documentElement.className), '| ls:', await p.evaluate(()=>JSON.stringify(Object.fromEntries(Object.entries(localStorage)))).then(s=>s.slice(0,400)));
    console.log(' cookies:', (await c.cookies()).map(c=>c.name).join(','));
    console.log(' errs', errs.slice(0,5));
    await c.close();
  }
  await b.close();
})();
