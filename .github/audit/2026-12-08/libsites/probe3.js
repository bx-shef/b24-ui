const {chromium,VPS,open}=require('./lib.js');
(async()=>{const b=await chromium.launch();const {ctx,p}=await open(b,'https://b24-ui.bx-shef.by/docs/components/modal/',{vp:VPS.d,theme:'light',wait:2500});
for(const t of [0,3000,6000]){await p.waitForTimeout(t?3000:0);console.log(t,await p.evaluate(()=>{const as=[...document.querySelectorAll('a[href*="/play/"]')];return {n:as.length,first:as[0]&&as[0].outerHTML.slice(0,400)}}))}
await p.evaluate(async()=>{const h=document.documentElement.scrollHeight;for(let y=0;y<h;y+=900){scrollTo(0,y);await new Promise(r=>setTimeout(r,50))}});await p.waitForTimeout(1000);console.log('after scroll',await p.evaluate(()=>document.querySelectorAll('a[href*="/play/"]').length));
await b.close()})();
