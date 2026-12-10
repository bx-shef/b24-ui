const {chromium,open,go}=require('./lib'); const fs=require('fs');
// find low-contrast text: computed color vs. pixel bg sampled next to text (uses screenshot)
const {execSync}=require('child_process');
(async()=>{ const b=await chromium.launch(); const all={};
 for(const [n,u] of [['sdk-home','https://b24-js-sdk.bx-shef.by/'],['ui-home','https://b24-ui.bx-shef.by/'],['ic-home','https://b24-icons.bx-shef.by/'],['ui-button','https://b24-ui.bx-shef.by/docs/components/button/'],['sdk-frame','https://b24-js-sdk.bx-shef.by/docs/entry-points/frame'],['ui-templates','https://b24-ui.bx-shef.by/templates/'],['ic-icon','https://b24-icons.bx-shef.by/icons/outline-check-l']]) for(const theme of ['light','dark']){
  const {ctx,page}=await open(b,{theme}); await go(page,u);
  const items=await page.evaluate(()=>{const out=[]; const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let nd; while(nd=w.nextNode()){ const t=nd.textContent.trim(); if(t.length<3) continue; const e=nd.parentElement; if(!e.checkVisibility()) continue; const r=document.createRange(); r.selectNodeContents(nd); const rc=r.getClientRects()[0]; if(!rc||rc.width<8||rc.top<0||rc.bottom>innerHeight||rc.left<0||rc.right>innerWidth) continue; const s=getComputedStyle(e); if(parseFloat(s.opacity)===0) continue; out.push({t:t.slice(0,40),x:rc.left,y:rc.top,w:rc.width,h:rc.height,color:s.color,fs:parseFloat(s.fontSize),fw:s.fontWeight,grad:s.backgroundClip==='text'||s.webkitBackgroundClip==='text'}); } return out;});
  const f=`../shots/crops/_lc_${n}_${theme}.png`; await page.screenshot({path:f}); all[n+'_'+theme]={shot:f,items}; await ctx.close(); }
 fs.writeFileSync('../data/_lc_raw.json',JSON.stringify(all)); await b.close(); })();
