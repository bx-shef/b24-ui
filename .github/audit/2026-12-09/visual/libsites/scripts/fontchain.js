const {chromium,open,go}=require('./lib');
(async()=>{ const b=await chromium.launch(); const {ctx,page}=await open(b,{}); await go(page,'https://b24-ui.bx-shef.by/docs/components/button/');
 console.log(await page.evaluate(()=>{const out=[]; let e=document.querySelector('main p'); while(e){const s=getComputedStyle(e); out.push(e.tagName+'.'+String(e.className).slice(0,50)+' | var='+s.getPropertyValue('--ui-font-family-primary').slice(0,40)+' | ff='+s.fontFamily.slice(0,40)); e=e.parentElement;} return out.join('\n')}));
 await b.close(); })();
