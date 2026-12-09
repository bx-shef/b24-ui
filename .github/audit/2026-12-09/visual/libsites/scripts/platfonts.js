const {chromium,open,go}=require('./lib');
(async()=>{ const b=await chromium.launch(); const out={};
 for(const [n,u,sels] of [
  ['ui','https://b24-ui.bx-shef.by/docs/components/button/',{h1:'h1',p:'main p',h2:'main h2',sidebar:'aside a, nav a[href*="/docs/components/app"]',headerNav:'header a[href="/docs/getting-started/"]',family:'[data-family-switch] a',btn:'main button',toc:'nav a[href^="#"]',td:'main table td'}],
  ['ui-home','https://b24-ui.bx-shef.by/',{h1:'h1',p:'main p',h2:'main h2',btn:'main a.ui-btn, main button'}],
  ['ui-templates','https://b24-ui.bx-shef.by/templates/',{h1:'h1',h2:'main h2',desc:'main h1 + div'}],
  ['sdk','https://b24-js-sdk.bx-shef.by/docs/entry-points/frame',{h1:'h1',p:'main p',h2:'main h2',headerNav:'header a[href="/docs/getting-started"]',family:'[data-family-switch] a'}],
  ['ic','https://b24-icons.bx-shef.by/',{h1:'h1',p:'main p',family:'[data-family-switch] a',headerNav:'header a[href="/icons/"]'}]]){
  const {ctx,page}=await open(b,{}); await go(page,u); const cdp=await ctx.newCDPSession(page); await cdp.send('DOM.enable'); await cdp.send('CSS.enable'); const {root}=await cdp.send('DOM.getDocument'); out[n]={};
  for(const [k,sel] of Object.entries(sels)){ try{ const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:sel}); if(!nodeId){out[n][k]='none';continue;} const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId}); const css=await page.evaluate(s=>{const e=document.querySelector(s);const c=getComputedStyle(e);return c.fontFamily.split(',')[0]+' '+c.fontSize+'/'+c.fontWeight},sel); out[n][k]=css+' → '+fonts.map(f=>f.familyName+(f.isCustomFont?'(web)':'(sys)')+'×'+f.glyphCount).join(', ');}catch(e){out[n][k]='err '+String(e).slice(0,80)} }
  await ctx.close(); }
 console.log(JSON.stringify(out,null,1)); require('fs').writeFileSync('../data/platform-fonts.json',JSON.stringify(out,null,1)); await b.close(); })();
