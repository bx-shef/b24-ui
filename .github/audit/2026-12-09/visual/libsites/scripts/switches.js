const {chromium,open,go}=require('./lib'); const fs=require('fs');
const UI='https://b24-ui.bx-shef.by', SDK='https://b24-js-sdk.bx-shef.by', IC='https://b24-icons.bx-shef.by';
const out='../shots/switch'; fs.mkdirSync(out,{recursive:true});
// instance: id, url, vp, selector of container, segment selector (relative), menu(open mobile menu)
const INST=[
 {id:'family-ui-desktop',url:UI+'/',vp:'d',sel:'header [data-family-switch]',seg:'a'},
 {id:'family-sdk-desktop',url:SDK+'/',vp:'d',sel:'header [data-family-switch]',seg:'a'},
 {id:'family-icons-desktop',url:IC+'/',vp:'d',sel:'header [data-family-switch]',seg:'a'},
 {id:'family-ui-mobile',url:UI+'/',vp:'m',menu:true,sel:'[data-family-switch]',seg:'a'},
 {id:'family-sdk-mobile',url:SDK+'/',vp:'m',menu:true,sel:'[data-family-switch]',seg:'a'},
 {id:'family-icons-mobile',url:IC+'/',vp:'m',menu:true,sel:'[data-family-switch]',seg:'a'},
 {id:'fw-templates-desktop',url:UI+'/templates/',vp:'d',sel:'main [role=radiogroup]',seg:'label'},
 {id:'fw-templates-mobile',url:UI+'/templates/',vp:'m',sel:'main [role=radiogroup]',seg:'label'},
 {id:'fw-docs-desktop',url:UI+'/docs/components/button/',vp:'d',sel:'header [role=radiogroup]',seg:'label'},
 {id:'fw-docs-mobilemenu',url:UI+'/docs/components/button/',vp:'m',menu:true,sel:'[role=dialog] [role=radiogroup]',seg:'label'},
 {id:'fwtabs-vibecoding-desktop',url:UI+'/vibecoding/',vp:'d',sel:'main [role=tablist]',seg:'button'},
 {id:'fwtabs-home-desktop',url:UI+'/',vp:'d',sel:'main [role=tablist]',seg:'button'},
 {id:'rest-sdk-desktop',url:SDK+'/docs/actions/batch',vp:'d',sel:'[role=radiogroup]',seg:'label'},
 {id:'tabs-icons-home-desktop',url:IC+'/',vp:'d',sel:'main [role=tablist]',seg:'button'},
];
const only=process.argv[2];
(async()=>{ const b=await chromium.launch(); const data={};
 for(const I of INST){ if(only&&!I.id.includes(only))continue;
  for(const theme of ['light','dark']){
   const {ctx,page}=await open(b,{vp:I.vp,theme,dpr:2});
   try{
    await go(page,I.url);
    if(I.menu){ await page.getByRole('button',{name:'Открыть меню'}).first().click(); await page.waitForTimeout(700); }
    const loc=page.locator(I.sel).filter({visible:true}).first();
    await loc.waitFor({state:'visible',timeout:8000}); await loc.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
    const segs=loc.locator(I.seg);
    const n=await segs.count();
    // pick inactive index
    const info=async()=>page.evaluate(([sel,seg])=>{
      const vis=[...document.querySelectorAll(sel)].find(e=>e.getBoundingClientRect().width>0&&e.checkVisibility());
      const cs=e=>getComputedStyle(e); const R=e=>{const r=e.getBoundingClientRect();return {x:+r.x.toFixed(1),y:+r.y.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1)}};
      const st=e=>{const s=cs(e);return {rect:R(e),bg:s.backgroundColor,color:s.color,fs:s.fontSize,fw:s.fontWeight,lh:s.lineHeight,ff:s.fontFamily.split(',')[0],radius:s.borderRadius,pad:s.padding,border:s.borderTopWidth+' '+s.borderTopColor,shadow:s.boxShadow.slice(0,120),outline:s.outlineStyle+' '+s.outlineWidth+' '+s.outlineColor+' off '+s.outlineOffset}};
      const segsEl=[...vis.querySelectorAll(seg)];
      return {container:st(vis),segs:segsEl.map(e=>{const lab=e.querySelector('[data-slot=label]')||e; const active=e.getAttribute('aria-current')==='page'||e.getAttribute('data-state')==='active'||!!e.querySelector('[data-state=checked]'); return {text:e.innerText.trim(),active,...st(e),label:{color:cs(lab).color,fs:cs(lab).fontSize,fw:cs(lab).fontWeight,lh:cs(lab).lineHeight}, icons:e.querySelectorAll('svg,[class*=i-]').length}}), parentRect:R(vis.parentElement), parentCls:String(vis.parentElement.className).slice(0,100), vw:innerWidth};
    },[I.sel,I.seg]);
    const base=await info(); const ia=base.segs.findIndex(s=>!s.active);
    const c=base.container.rect; const pad=16;
    const clip={x:Math.max(0,c.x-pad),y:Math.max(0,c.y-pad),width:Math.min(c.w+pad*2,base.vw-Math.max(0,c.x-pad)),height:c.h+pad*2};
    const shot=async(state)=>{ await page.waitForTimeout(350); await page.screenshot({path:`${out}/${I.id}_${theme}_${state}.png`,clip}); };
    const rec={default:base,clip};
    await page.mouse.move(2,2); await shot('default');
    const inactive=segs.nth(ia); const bb=await inactive.boundingBox();
    await page.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2); await page.waitForTimeout(250); rec.hover=(await info()).segs[ia]; await shot('hover');
    await page.mouse.down(); await page.waitForTimeout(150); rec.active=(await info()).segs[ia]; await shot('active'); 
    await page.mouse.move(2,2); await page.mouse.up().catch(()=>{}); await page.waitForTimeout(300);
    // focus-visible
    await page.evaluate(()=>getSelection().removeAllRanges()); await page.keyboard.press('Shift'); 
    const fEl = I.seg==='label' ? inactive.locator('button[role=radio]') : inactive;
    await page.keyboard.press('Tab'); await fEl.focus().catch(()=>{}); await page.waitForTimeout(250);
    rec.focus=(await info()); rec.focusMatches=await fEl.evaluate(e=>e.matches(':focus-visible')).catch(()=>null);
    await shot('focus');
    data[I.id+'_'+theme]=rec;
   }catch(e){ data[I.id+'_'+theme]={err:String(e).slice(0,300)}; console.log('ERR',I.id,theme,String(e).slice(0,200)); }
   await ctx.close();
  }
 }
 const f='../data/switches'+(only?'-'+only:'')+'.json'; fs.writeFileSync(f,JSON.stringify(data,null,1));
 for(const k in data){const d=data[k]; if(d.err)continue; const c=d.default.container; console.log(k,'| box',c.rect.w+'×'+c.rect.h,'r',c.radius,'pad',c.pad,'bg',c.bg,'| segs',d.default.segs.map(s=>`${s.text}${s.active?'*':''} ${s.rect.w}×${s.rect.h} pad ${s.pad} r ${s.radius} ${s.label.fs}/${s.label.lh}/${s.label.fw} c ${s.label.color} bg ${s.bg}`).join(' ; '),'| focusVisible',d.focusMatches);}
 await b.close(); })();
