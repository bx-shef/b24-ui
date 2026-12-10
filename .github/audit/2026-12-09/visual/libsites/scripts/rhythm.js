const {chromium,open,go}=require('./lib'); const fs=require('fs'); const pages=Object.fromEntries(require('./pages'));
const names=['ui-gs','ui-install-nuxt','ui-button','ui-table','ui-modal','ui-form','sdk-gs','sdk-install','sdk-frame','sdk-batch','ic-icon','ic-ai','ic-home','ui-home','sdk-home','ui-templates','ui-vibecoding'];
(async()=>{ const b=await chromium.launch(); const out={};
 for(const vp of ['d','m']) for(const n of names){
  const {ctx,page}=await open(b,{vp,theme:'light'}); await go(page,pages[n]);
  out[n+'_'+vp]=await page.evaluate(()=>{
   const cs=e=>getComputedStyle(e);
   const kind=e=>{const t=e.tagName.toLowerCase(); if(/^h[1-6]$/.test(t))return t; if(t==='p')return 'p'; if(t==='ul'||t==='ol')return 'list'; if(t==='table'||e.querySelector(':scope > table'))return 'table'; if(t==='pre'||e.querySelector('pre'))return e.querySelector('[data-slot="preview"], .preview')?'example':'code'; if(t==='blockquote'||/callout|note|tip|warning|caution|alert/i.test(e.className))return 'callout'; if(t==='hr')return 'hr'; return t+'.'+(String(e.className).split(' ')[0]||'')};
   const h=document.querySelector('main h2, article h2, h2'); if(!h) return {none:true};
   // prose container = closest ancestor having >=4 children incl. several h2/p
   let c=h.parentElement; while(c && c.children.length<4) c=c.parentElement;
   const kids=[...c.children].filter(e=>e.getBoundingClientRect().height>0);
   const blocks=kids.map(e=>{const r=e.getBoundingClientRect(),s=cs(e);return {k:kind(e),top:Math.round(r.top+scrollY),bottom:Math.round(r.bottom+scrollY),fs:s.fontSize,lh:s.lineHeight,fw:s.fontWeight,mt:s.marginTop,mb:s.marginBottom,color:s.color,txt:e.innerText.slice(0,30).replace(/\n/g,' ')}});
   const gaps={}; for(let i=1;i<blocks.length;i++){const g=blocks[i].top-blocks[i-1].bottom; const key=blocks[i-1].k+'→'+blocks[i].k; (gaps[key]=gaps[key]||{})[g]=(gaps[key][g]||0)+1;}
   const types={}; const add=(sel,name)=>{const e=document.querySelector(sel); if(e){const s=cs(e); types[name]={fs:s.fontSize,lh:s.lineHeight,fw:s.fontWeight,ff:s.fontFamily.split(',')[0],color:s.color,ls:s.letterSpacing}}};
   add('h1','h1'); add('main h2, h2','h2'); add('main h3, h3','h3'); add('main h4','h4'); 
   const p=[...c.children].find(e=>e.tagName==='P'); if(p){const s=cs(p); types.p={fs:s.fontSize,lh:s.lineHeight,fw:s.fontWeight,ff:s.fontFamily.split(',')[0],color:s.color}}
   add('main pre code, pre code, pre','pre'); add('main p code, p code','inlineCode'); add('main table th, table th','th'); add('main table td, table td','td');
   add('aside a, nav[aria-label] a','sidebarLink'); add('header nav a','headerLink'); add('main li','li');
   const proseW=Math.round(c.getBoundingClientRect().width); const pw=p?Math.round(p.getBoundingClientRect().width):null;
   return {container:c.tagName+'.'+String(c.className).slice(0,80),n:blocks.length,gaps,types,proseW,pw,first:blocks.slice(0,14)};
  });
  await ctx.close();
 }
 fs.writeFileSync('../data/rhythm.json',JSON.stringify(out,null,1)); 
 for(const k in out){ const o=out[k]; if(o.none){console.log(k,'NONE');continue;} console.log('\n##',k,o.container,'blocks',o.n,'proseW',o.proseW,'pW',o.pw); console.log(' types',Object.entries(o.types).map(([a,t])=>`${a}:${t.fs}/${t.lh}/${t.fw}`).join('  ')); console.log(' gaps',Object.entries(o.gaps).map(([a,g])=>a+'='+Object.entries(g).map(([px,c])=>px+(c>1?'×'+c:'')).join(',')).join(' | ')); }
 await b.close(); })();
