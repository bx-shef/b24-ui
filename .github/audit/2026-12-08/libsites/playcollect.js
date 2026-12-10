const {chromium,VPS,pool,open}=require('./lib.js'); const fs=require('fs'); const zlib=require('zlib');
const urls=fs.readFileSync('b24-ui.sitemap.txt','utf8').trim().split('\n').filter(u=>/\/docs\/components\/[^/]+\/$/.test(u));
const dec=h=>{try{return JSON.parse(zlib.inflateSync(Buffer.from(h,'base64')).toString())['App.vue']}catch(e){return null}};
(async()=>{const b=await chromium.launch();const out=[];
 await pool(urls,3,async url=>{const {ctx,p,log,status}=await open(b,url,{vp:VPS.d,theme:'light',wait:2000});
  await p.evaluate(async()=>{const h=document.documentElement.scrollHeight;for(let y=0;y<document.documentElement.scrollHeight;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,220))}});await p.waitForTimeout(1500);let pc=-1;for(let k=0;k<5;k++){const c=await p.locator('a[aria-label="Открыть в песочнице"]').count();if(c===pc)break;pc=c;await p.waitForTimeout(1200)}
  const r=await p.evaluate(()=>{const as=[...document.querySelectorAll('a[aria-label="Открыть в песочнице"]')];return {btns:as.map(a=>({href:a.getAttribute('href'),target:a.target,tabindex:a.getAttribute('tabindex'),op:getComputedStyle(a).opacity,w:Math.round(a.getBoundingClientRect().width),h:Math.round(a.getBoundingClientRect().height)})),previews:document.querySelectorAll('[class*="group/component"]').length,codeBlocks:document.querySelectorAll('main pre').length,iframes:document.querySelectorAll('main iframe').length}});
  const comp=url.split('/').slice(-2)[0]; const pas=comp.split('-').map(s=>s[0].toUpperCase()+s.slice(1)).join('');
  const btns=r.btns.map(x=>{const code=dec((x.href||'').split('#')[1]||'');return {...x,hrefLen:(x.href||'').length,codeLen:code?code.length:null,decodes:!!code,mentions:code?code.includes('B24'+pas):null,code}});
  out.push({url,comp,status,n:btns.length,previews:r.previews,iframes:r.iframes,consoleErrors:log.consoleErrors,pageErrors:log.pageErrors,btns}); console.log(comp,status,btns.length,r.previews,'maxHref',Math.max(0,...btns.map(x=>x.hrefLen)),log.consoleErrors.length+log.pageErrors.length); await ctx.close();});
 fs.writeFileSync('play_buttons.json',JSON.stringify(out)); await b.close();})();
