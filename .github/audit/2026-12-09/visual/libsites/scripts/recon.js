const {chromium,open,go}=require('./lib');
(async()=>{
 const b=await chromium.launch();
 for(const u of ['https://b24-ui.bx-shef.by/','https://b24-js-sdk.bx-shef.by/','https://b24-icons.bx-shef.by/','https://b24-ui.bx-shef.by/templates/']){
  for(const theme of ['dark']){
   const {ctx,page}=await open(b,{theme});
   await go(page,u);
   const r=await page.evaluate(()=>({cls:document.documentElement.className, ls:Object.fromEntries(Object.entries(localStorage)), bg:getComputedStyle(document.body).backgroundColor,
     header:[...document.querySelectorAll('header a, header button')].map(e=>(e.tagName+'|'+(e.getAttribute('aria-label')||'')+'|'+e.innerText.trim().slice(0,30)+'|'+(e.getAttribute('href')||''))).slice(0,60),
     links:[...new Set([...document.querySelectorAll('a[href^="/"]')].map(a=>a.getAttribute('href')))].slice(0,150)}));
   console.log('=====',u,theme,JSON.stringify(r,null,0));
   await ctx.close();
  }
 }
 await b.close();
})();
