const {chromium,VPS,pool,open}=require('./lib.js'); const fs=require('fs'); const axeSrc=fs.readFileSync('node_modules/axe-core/axe.min.js','utf8');
const U='https://b24-ui.bx-shef.by',S='https://b24-js-sdk.bx-shef.by',I='https://b24-icons.bx-shef.by';
const pages=[...['/','/templates/','/vibecoding/','/showcase/','/docs/getting-started/','/docs/components/modal/','/docs/components/button/','/docs/components/navigation-menu/'].map(p=>U+p),
 ...['/','/docs/getting-started','/docs/getting-started/ai/mcp','/docs/getting-started/ai/skills','/docs/actions/call','/docs/examples','/docs/api-reference','/request'].map(p=>S+p),
 ...['/','/icons/','/icons/actions-arrow-down','/ai','/icons/main-calendar-1','/icons/outline-search','/this-404','/icons/crm-deal'].map(p=>I+p)];
const combos=[];for(const url of pages)for(const t of ['light','dark'])combos.push({url,t});
(async()=>{const b=await chromium.launch();const out=[];
 await pool(combos,2,async c=>{const {ctx,p,status}=await open(b,c.url,{vp:VPS.d,theme:c.t,wait:2500});
  await p.addScriptTag({content:axeSrc}); const res=await p.evaluate(async()=>{const r=await axe.run(document,{resultTypes:['violations']});return {htmlClass:document.documentElement.className,v:r.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,n:v.nodes.length,ex:v.nodes.slice(0,4).map(n=>({t:n.target.join(' '),s:(n.any[0]?.message||n.failureSummary||'').slice(0,160)}))}))}});
  out.push({...c,status,...res}); console.log(c.url,c.t,status,res.htmlClass,res.v.filter(v=>['serious','critical'].includes(v.impact)).map(v=>v.id+':'+v.n).join(' ')); await ctx.close();});
 fs.writeFileSync('axe.json',JSON.stringify(out,null,1)); await b.close();})();
