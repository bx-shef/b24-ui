const { chromium } = require('playwright');
(async()=>{
const b = await chromium.launch();
for (const u of ['https://b24-ui.bx-shef.by/docs/components/modal/','https://b24-js-sdk.bx-shef.by/docs/getting-started/','https://b24-icons.bx-shef.by/']) {
  const p = await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
  const errs=[]; p.on('console',m=>{if(m.type()==='error')errs.push(m.text())}); p.on('pageerror',e=>errs.push('PE '+e.message));
  const r = await p.goto(u,{waitUntil:'networkidle',timeout:60000}).catch(e=>console.log('ERR',e.message));
  console.log('==',u,r&&r.status(), p.url());
  const info = await p.evaluate(()=>({
    htmlClass: document.documentElement.className, lang: document.documentElement.lang,
    ls: Object.fromEntries(Object.entries(localStorage)),
    header: [...document.querySelectorAll('header a')].map(a=>a.getAttribute('href')+' | '+a.textContent.trim().slice(0,30)+' | '+(a.getAttribute('aria-label')||'')),
    headerBtns: [...document.querySelectorAll('header button')].map(a=>(a.getAttribute('aria-label')||'')+' | '+a.textContent.trim().slice(0,30)),
    allBtns: [...document.querySelectorAll('button')].filter(b=>!b.closest('header')).slice(0,40).map(a=>(a.getAttribute('aria-label')||'')+' | '+a.textContent.trim().slice(0,30)),
    footer: [...document.querySelectorAll('footer a')].map(a=>a.getAttribute('href')),
    asideCount: document.querySelectorAll('aside a, nav a').length,
    gen: document.querySelector('meta[name=generator]')?.content,
    title: document.title,
  }));
  console.log(JSON.stringify(info,null,1)); console.log('errs',errs.slice(0,10));
  await p.close();
}
await b.close();
})();
