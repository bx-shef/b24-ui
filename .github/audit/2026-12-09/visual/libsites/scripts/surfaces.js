const {chromium,open,go}=require('./lib'); const fs=require('fs');
const UI='https://b24-ui.bx-shef.by', SDK='https://b24-js-sdk.bx-shef.by', IC='https://b24-icons.bx-shef.by';
const out='../shots/surfaces'; fs.mkdirSync(out,{recursive:true});
// targets: [key, js expression returning element]
const T={
 'ui-button':[UI+'/docs/components/button/',{
   header:`document.querySelector('header')`,
   sidebar:`document.querySelector('aside')||document.querySelector('nav[aria-label*="авигац"]')`,
   sidebarInput:`[...document.querySelectorAll('input')].find(e=>/Фильтр/.test(e.placeholder)&&e.checkVisibility())`,
   sidebarActive:`[...document.querySelectorAll('aside a, nav a')].find(a=>a.getAttribute('aria-current')==='page'&&a.getBoundingClientRect().left<300)`,
   sidebarItem:`[...document.querySelectorAll('aside a, nav a')].find(a=>a.innerText.trim()==='Container')`,
   pageHeaderCard:`document.querySelector('h1').closest('[class*="rounded"]')||document.querySelector('h1').parentElement`,
   h2:`document.querySelector('main h2')||document.querySelector('h2')`,
   example:`document.querySelector('main pre').closest('[class*="my-5"]')||document.querySelector('main pre').parentElement.parentElement`,
   pre:`document.querySelector('main pre')`,
   inlineCode:`document.querySelector('main p code')`,
   propsTable:`[...document.querySelectorAll('main table')][0]`,
   propsTh:`document.querySelector('main table th')`,
   propsTd:`document.querySelector('main table tbody tr:nth-child(2) td')`,
   toc:`[...document.querySelectorAll('nav a[href^="#"]')].find(a=>a.checkVisibility()&&a.getBoundingClientRect().left>1000)`,
   themeBlock:`[...document.querySelectorAll('main pre')].pop()`,
 }],
 'sdk-frame':[SDK+'/docs/entry-points/frame',{
   header:`document.querySelector('header')`,
   sidebarActive:`[...document.querySelectorAll('aside a, nav a')].find(a=>a.getAttribute('aria-current')==='page'&&a.getBoundingClientRect().left<300&&a.getBoundingClientRect().top>200)`,
   sidebarItem:`[...document.querySelectorAll('aside a, nav a')].find(a=>a.innerText.trim()==='Dialog')`,
   pageHeaderCard:`document.querySelector('h1').closest('[class*="rounded"]')||document.querySelector('h1').parentElement`,
   callout:`document.querySelector('main [class*="callout"], main [data-slot="callout"]')||[...document.querySelectorAll('main div')].find(d=>/Не вызывайте/.test(d.innerText)&&d.children.length<4)`,
   inlineCodeHl:`[...document.querySelectorAll('main p code')].find(c=>c.innerText.trim()==='B24Frame')`,
   inlineCode:`[...document.querySelectorAll('main p code')].find(c=>c.innerText.trim()==='postMessage')`,
   pre:`document.querySelector('main pre')`,
   table:`document.querySelector('main table')`,
   th:`document.querySelector('main table th')`,
   td:`document.querySelector('main table tbody tr:nth-child(2) td')`,
 }],
 'ic-home':[IC+'/',{
   header:`document.querySelector('header')`,
   heroCode:`document.querySelector('main pre')`,
   searchInput:`[...document.querySelectorAll('main input')].find(e=>e.checkVisibility())`,
   select:`[...document.querySelectorAll('main button[role=combobox], main select')].find(e=>e.checkVisibility())`,
   filterActive:`[...document.querySelectorAll('main button, main a')].find(e=>/^Все темы/.test(e.innerText.trim()))`,
   filterItem:`[...document.querySelectorAll('main button, main a')].find(e=>/^Действия/.test(e.innerText.trim()))`,
   card:`[...document.querySelectorAll('main a[href^="/icons/"], main button')].find(e=>/achievement/.test(e.innerText)&&e.getBoundingClientRect().height>50)`,
 }],
 'ic-icon':[IC+'/icons/outline-check-l',{
   preview:`document.querySelector('main [class*="rounded-xl"]')`,
   codeField:`document.querySelector('main pre, main code')`,
   copyBtn:`[...document.querySelectorAll('main button')].find(b=>b.innerText.trim()==='Копировать')`,
   variantActive:`[...document.querySelectorAll('main a, main button')].find(b=>/outline\\s*·\\s*L/.test(b.innerText))`,
   bgSwitch:`[...document.querySelectorAll('main button')].find(b=>b.innerText.trim()==='Светлый').parentElement`,
 }],
};
(async()=>{ const b=await chromium.launch(); const data={};
 for(const [name,[url,targets]] of Object.entries(T)) for(const theme of ['dark','light']){
  const {ctx,page}=await open(b,{vp:'d',theme,dpr:2}); await go(page,url); data[name+'_'+theme]={};
  for(const [k,expr] of Object.entries(targets)){
   try{
    const h=await page.evaluateHandle(expr); const el=h.asElement(); if(!el){data[name+'_'+theme][k]={missing:true}; continue;}
    await el.evaluate(e=>e.scrollIntoView({block:'center'})); await page.mouse.move(700,5); await page.waitForTimeout(350);
    const m=await el.evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e); return {rect:{x:r.x,y:r.y,w:r.width,h:r.height},bg:s.backgroundColor,color:s.color,border:s.borderTopWidth+' '+s.borderTopColor,ring:s.boxShadow.slice(0,140),radius:s.borderRadius,fs:s.fontSize,fw:s.fontWeight,pad:s.padding}});
    const r=m.rect; const pad=20; const clip={x:Math.max(0,r.x-pad),y:Math.max(0,r.y-pad),width:Math.min(1440-Math.max(0,r.x-pad),r.w+pad*2),height:Math.min(900-Math.max(0,r.y-pad),Math.min(r.h,520)+pad*2)};
    if(clip.height>4&&clip.width>4) await page.screenshot({path:`${out}/${name}_${theme}_${k}.png`,clip});
    m.clip=clip; data[name+'_'+theme][k]=m;
    if(/sidebarItem|filterItem|card|copyBtn|propsTd|td$/.test(k)){ await page.mouse.move(r.x+r.w/2,r.y+Math.min(r.h/2,12)); await page.waitForTimeout(300); await page.screenshot({path:`${out}/${name}_${theme}_${k}_hover.png`,clip}); m.hoverBg=await el.evaluate(e=>getComputedStyle(e).backgroundColor); }
    if(/Input/.test(k)){ await el.focus(); await page.waitForTimeout(300); await page.screenshot({path:`${out}/${name}_${theme}_${k}_focus.png`,clip}); m.focus=await el.evaluate(e=>{const s=getComputedStyle(e);return {outline:s.outline,ring:s.boxShadow.slice(0,140),border:s.borderTopColor}}); await page.evaluate(()=>document.activeElement.blur()); }
   }catch(e){ data[name+'_'+theme][k]={err:String(e).slice(0,160)}; }
  }
  await ctx.close();
 }
 fs.writeFileSync('../data/surfaces.json',JSON.stringify(data,null,1));
 for(const k in data) console.log(k, Object.entries(data[k]).map(([a,v])=>a+(v.missing?':MISSING':v.err?':ERR':'')).join(' '));
 await b.close(); })();
