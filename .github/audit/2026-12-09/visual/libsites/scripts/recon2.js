const {chromium,open,go}=require('./lib');
(async()=>{
 const b=await chromium.launch();
 for(const u of ['https://b24-js-sdk.bx-shef.by/docs/getting-started','https://b24-ui.bx-shef.by/docs/getting-started/','https://b24-icons.bx-shef.by/icons/','https://b24-ui.bx-shef.by/templates/']){
   const {ctx,page}=await open(b,{});
   await go(page,u);
   const r=await page.evaluate(()=>[...new Set([...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')))].filter(h=>!h.startsWith('#')).slice(0,400));
   console.log('=====',u,r.join(' '));
   await ctx.close();
 }
 await b.close();
})();
