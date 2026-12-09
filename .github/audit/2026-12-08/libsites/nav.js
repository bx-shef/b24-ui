const { chromium } = require('playwright'); const fs=require('fs');
const sites={ 'b24-ui':['/','/docs/getting-started/','/docs/components/','/docs/components/modal/','/docs/composables/','/docs/typography/','/templates/','/vibecoding/','/showcase/'],
 'b24-js-sdk':['/','/docs/getting-started','/docs/examples','/docs/tools','/docs/actions','/docs/entry-points','/docs/api-reference','/request'],
 'b24-icons':['/','/icons/','/ai'] };
(async()=>{ const b=await chromium.launch(); const out={};
for(const [s,pages] of Object.entries(sites)){ out[s]={}; const origin=`https://${s}.bx-shef.by`;
 for(const pth of pages){ const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
  try{ const r=await p.goto(origin+pth,{waitUntil:'networkidle',timeout:60000}); 
   // open Ресурсы
   const res=p.locator('header button:has-text("Ресурсы")').first(); if(await res.count()){ await res.click({timeout:3000}).catch(()=>{}); await p.waitForTimeout(600);} 
   const links=await p.evaluate(()=>[...document.querySelectorAll('a[href]')].map(a=>{let region=a.closest('header')?'header':a.closest('footer')?'footer':a.closest('aside')?'aside':a.closest('nav')?'nav':a.closest('[role=menu],[data-reka-popper-content-wrapper]')?'menu':'body';return {href:a.href,raw:a.getAttribute('href'),text:a.textContent.trim().slice(0,50),region}}));
   out[s][pth]={status:r.status(),final:p.url(),links}; console.log(s,pth,r.status(),links.length);
  }catch(e){out[s][pth]={error:e.message};console.log(s,pth,'ERR',e.message)} await p.close(); } }
fs.writeFileSync('nav_links.json',JSON.stringify(out,null,1)); await b.close(); })();
