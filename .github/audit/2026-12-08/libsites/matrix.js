const {chromium,VPS,pool,open,measure}=require('./lib.js'); const fs=require('fs');
const U='https://b24-ui.bx-shef.by',S='https://b24-js-sdk.bx-shef.by',I='https://b24-icons.bx-shef.by';
const pages=[...['/','/templates/','/vibecoding/','/showcase/','/docs/getting-started/','/docs/components/','/docs/components/modal/','/docs/components/slideover/','/docs/components/drawer/','/docs/components/table/','/docs/components/form/','/docs/components/input/','/docs/components/select/','/docs/components/button/','/docs/components/calendar/','/docs/components/editor/','/docs/components/chat/','/docs/components/chat-message/','/docs/components/chat-prompt/','/docs/components/navigation-menu/','/docs/components/dashboard-sidebar/','/docs/components/field-group/','/dev-request/'].map(p=>U+p),
 ...['/','/docs/getting-started','/docs/getting-started/ai/mcp','/docs/getting-started/ai/skills','/docs/getting-started/ai/llms-txt','/docs/getting-started/installation/nuxt','/docs/actions/call','/docs/entry-points/frame','/docs/examples','/docs/examples/ai-assistant','/docs/tools/error-codes','/docs/api-reference','/request'].map(p=>S+p),
 ...['/','/icons/','/icons/actions-arrow-down','/ai','/this-page-does-not-exist-404'].map(p=>I+p)];
const combos=[]; for(const url of pages) for(const v of ['d','m','s']) for(const t of ['light','dark']) combos.push({url,v,t});
(async()=>{const b=await chromium.launch(); const out=[];
 await pool(combos,3,async c=>{ const {ctx,p,log,status}=await open(b,c.url,{vp:VPS[c.v],theme:c.t,wait:2500});
  let m={}; try{ await p.evaluate(async()=>{const h=document.documentElement.scrollHeight;for(let y=0;y<h;y+=800){window.scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}window.scrollTo(0,0)}); await p.waitForTimeout(600); m=await measure(p);}catch(e){m={measureError:String(e.message).slice(0,200)}}
  const name=c.url.replace(/https:\/\//,'').replace(/[^\w.-]+/g,'_')+`__${c.v}_${c.t}.png`;
  await p.screenshot({path:'shots/matrix/'+name}).catch(()=>{});
  const hyd=[...log.consoleErrors,...log.warnings].filter(t=>/hydrat/i.test(t));
  const r={...c,status,...m,consoleErrors:log.consoleErrors,pageErrors:log.pageErrors,failed:log.failed,bad:log.bad,hydration:hyd,warningsN:log.warnings.length,gotoError:log.gotoError,shot:'shots/matrix/'+name};
  out.push(r); console.log(c.url,c.v,c.t,status,m.overflow?'OVERFLOW '+m.scrollWidth:'',log.consoleErrors.length,log.pageErrors.length,log.bad.length,log.failed.length,m.htmlClass,m.bodyBg);
  await ctx.close(); });
 fs.writeFileSync('matrix.json',JSON.stringify(out,null,1)); await b.close(); })();
