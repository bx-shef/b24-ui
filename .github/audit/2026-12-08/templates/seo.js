const demos = ['starter','starter-vue','dashboard','dashboard-vue','docs','landing','saas','chat','chat-vue','calendar','editor'];
(async()=>{ const out={};
for (const id of demos){ const o=`https://${id}.templates.bx-shef.by`; const h=await (await fetch(o+'/')).text();
 const g=(re)=>{const m=h.match(re);return m?m[1]:null};
 const meta=(n)=>g(new RegExp(`<meta[^>]+(?:name|property)=["']${n}["'][^>]*content=["']([^"']*)["']`,'i'))||g(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["']${n}["']`,'i'));
 const r={title:g(/<title[^>]*>([^<]*)<\/title>/i),desc:meta('description'),canonical:g(/<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']*)["']/i),lang:g(/<html[^>]*lang=["']([^"']*)["']/i),ogt:meta('og:title'),ogd:meta('og:description'),ogi:meta('og:image'),ogu:meta('og:url'),tw:meta('twitter:card'),icon:g(/<link[^>]+rel=["'](?:shortcut )?icon["'][^>]*href=["']([^"']*)["']/i),robots:meta('robots')};
 for (const k of ['ogi','icon']){ let u=r[k]|| (k==='icon'?'/favicon.ico':null); if(!u) continue; u=new URL(u,o).href; try{const x=await fetch(u); const b=await x.arrayBuffer(); r[k+'_st']=x.status+' '+x.headers.get('content-type')+' '+b.byteLength+'b';}catch(e){r[k+'_st']='ERR'} }
 out[id]=r; console.log(id, JSON.stringify(r)); }
require('fs').writeFileSync('seo.json',JSON.stringify(out,null,1)); })();
