const {chromium,open,go}=require('./lib');
(async()=>{ const b=await chromium.launch();
 for(const u of ['https://b24-ui.bx-shef.by/','https://b24-js-sdk.bx-shef.by/','https://b24-icons.bx-shef.by/']){
  const {ctx,page}=await open(b,{}); await go(page,u);
  const before=await page.evaluate(()=>JSON.stringify(localStorage)); 
  await page.getByRole('button',{name:/Отказаться/}).first().click(); await page.waitForTimeout(500);
  const after=await page.evaluate(()=>JSON.stringify(localStorage)); const ck=await ctx.cookies();
  console.log(u,'\n',before,'\n',after,'\n',JSON.stringify(ck.map(c=>[c.name,c.value,c.domain])));
  await ctx.close(); }
 await b.close(); })();
