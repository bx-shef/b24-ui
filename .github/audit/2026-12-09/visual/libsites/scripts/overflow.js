const {chromium,open,go}=require('./lib');
(async()=>{ const b=await chromium.launch(); 
 for(const u of ['https://b24-js-sdk.bx-shef.by/','https://b24-js-sdk.bx-shef.by/docs/entry-points/frame']){
 const {ctx,page}=await open(b,{vp:'s'}); await go(page,u);
 console.log(u, await page.evaluate(()=>{const W=innerWidth; const res=[]; for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect(); if(r.right>W+1&&r.width>0&&r.width<W*3&&e.checkVisibility()){res.push([e.tagName,String(e.className).slice(0,70),Math.round(r.left),Math.round(r.right),(e.getAttribute('aria-label')||e.innerText||'').slice(0,30).replace(/\n/g,' ')]);}} return {sw:document.documentElement.scrollWidth,res:res.slice(0,14)}}));
 await page.screenshot({path:'../shots/crops/sdk_s_header_overflow.png',clip:{x:0,y:0,width:342,height:120}});
 await ctx.close(); }
 await b.close(); })();
