const {chromium,open,go,VP}=require('./lib'); const fs=require('fs');
const UI='https://b24-ui.bx-shef.by', SDK='https://b24-js-sdk.bx-shef.by', IC='https://b24-icons.bx-shef.by';
const out='../shots/interact'; fs.mkdirSync(out,{recursive:true}); const log=[];
const only=process.argv[2];
async function run(name,vp,theme,dpr,fn){ if(only&&!name.includes(only))return; const b=global.B; const {ctx,page}=await open(b,{vp,theme,dpr});
  try{ await fn(page,`${out}/${name}_${vp}_${theme}`); }catch(e){ log.push({name,vp,theme,err:String(e).slice(0,250)}); console.log('ERR',name,vp,theme,String(e).slice(0,250)); } await ctx.close(); }
(async()=>{ global.B=await chromium.launch();
 for(const theme of ['light','dark']){
  for(const vp of ['d','m']){
   // search
   for(const [site,url,q] of [['ui',UI+'/docs/components/button/','table'],['sdk',SDK+'/docs/getting-started','batch']]){
    await run('search-'+site,vp,theme,1,async(page,base)=>{ await go(page,url);
      await page.locator('header button:visible').filter({hasText:/Поиск/}).or(page.locator('header button[aria-label*="Поиск"]:visible')).first().click(); await page.waitForTimeout(900);
      await page.screenshot({path:base+'_empty.png'});
      await page.keyboard.type(q,{delay:40}); await page.waitForTimeout(1500); await page.screenshot({path:base+'_results.png'});
      const m=await page.evaluate(()=>{const d=document.querySelector('[role=dialog]'); if(!d)return null; const r=d.getBoundingClientRect(); const cs=getComputedStyle(d); const it=d.querySelector('[role=option]'); const its=it&&getComputedStyle(it); const inp=d.querySelector('input'); return {rect:[r.x,r.y,r.width,r.height],bg:cs.backgroundColor,radius:cs.borderRadius,shadow:cs.boxShadow.slice(0,100),opt:it&&{h:it.getBoundingClientRect().height,fs:its.fontSize,lh:its.lineHeight},nOpts:d.querySelectorAll('[role=option]').length,inputFs:inp&&getComputedStyle(inp).fontSize}});
      log.push({name:'search-'+site,vp,theme,m});
    });
   }
   await run('search-icons',vp,theme,1,async(page,base)=>{ await go(page,IC+'/');
      const inp=page.locator('main input[type=search], main input[placeholder*="Поиск"]').filter({visible:true}).first(); await inp.click(); await inp.fill('корзина'); await page.waitForTimeout(1500);
      await inp.scrollIntoViewIfNeeded(); await page.evaluate(()=>{const i=[...document.querySelectorAll('main input')].find(e=>e.checkVisibility()); scrollTo(0, i.getBoundingClientRect().top+scrollY-90)}); await page.waitForTimeout(500);
      await page.screenshot({path:base+'_results.png'});
      await inp.fill('zzzqqq'); await page.waitForTimeout(1200); await page.screenshot({path:base+'_noresults.png'});
      await inp.fill(''); await page.waitForTimeout(800); await page.screenshot({path:base+'_catalog.png'});
   });
  }
  // mobile menus
  for(const vp of ['m','s']) for(const [site,url] of [['ui-home',UI+'/'],['ui-docs',UI+'/docs/components/button/'],['sdk-home',SDK+'/'],['sdk-docs',SDK+'/docs/entry-points/frame'],['ic-home',IC+'/']]){
   await run('menu-'+site,vp,theme,1,async(page,base)=>{ await go(page,url); await page.getByRole('button',{name:'Открыть меню'}).first().click(); await page.waitForTimeout(900); await page.screenshot({path:base+'.png'});
     const m=await page.evaluate(()=>{const d=document.querySelector('[role=dialog]'); if(!d) return null; const links=[...d.querySelectorAll('a,button')].filter(e=>e.checkVisibility()).map(e=>{const r=e.getBoundingClientRect();return {t:(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,24),h:Math.round(r.height),w:Math.round(r.width),fs:getComputedStyle(e).fontSize}}); return {w:d.getBoundingClientRect().width,bg:getComputedStyle(d).backgroundColor,links:links.slice(0,40),sh:d.scrollHeight,ch:d.clientHeight}});
     log.push({name:'menu-'+site,vp,theme,m}); });
  }
  // template preview gate
  for(const vp of ['d','m']) await run('preview-landing',vp,theme,1,async(page,base)=>{ await go(page,UI+'/templates/preview/landing/'); await page.screenshot({path:base+'.png'}); });
  // header closeups DPR2
  for(const [site,url] of [['ui',UI+'/'],['sdk',SDK+'/'],['ic',IC+'/'],['ui-docs',UI+'/docs/components/button/'],['sdk-docs',SDK+'/docs/entry-points/frame']]){
   await run('header-'+site,'d',theme,2,async(page,base)=>{ await go(page,url); const h=await page.evaluate(()=>{const e=document.querySelector('header'); const r=e.getBoundingClientRect(); return r.height}); await page.screenshot({path:base+'_left.png',clip:{x:0,y:0,width:720,height:Math.min(h+8,110)}}); await page.screenshot({path:base+'_right.png',clip:{x:720,y:0,width:720,height:Math.min(h+8,110)}});
     const m=await page.evaluate(()=>[...document.querySelectorAll('header a, header button')].filter(e=>e.checkVisibility()).map(e=>{const r=e.getBoundingClientRect(); const i=e.querySelector('svg, span[class*="i-"], [class*=iconify]'); const ir=i&&i.getBoundingClientRect(); const s=getComputedStyle(e); return {t:(e.getAttribute('aria-label')||e.innerText||'').trim().replace(/\n/g,' ').slice(0,28),x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),icon:ir&&[Math.round(ir.width),Math.round(ir.height)],bg:s.backgroundColor,color:s.color,title:e.getAttribute('title')||''}}));
     log.push({name:'header-'+site,theme,m}); });
   await run('header-'+site,'m',theme,2,async(page,base)=>{ await go(page,url); await page.screenshot({path:base+'.png',clip:{x:0,y:0,width:390,height:110}}); 
     const m=await page.evaluate(()=>[...document.querySelectorAll('header a, header button')].filter(e=>e.checkVisibility()).map(e=>{const r=e.getBoundingClientRect(); return {t:(e.getAttribute('aria-label')||e.innerText||'').trim().replace(/\n/g,' ').slice(0,28),x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}}));
     log.push({name:'header-'+site,vp:'m',theme,m}); });
  }
 }
 fs.writeFileSync('../data/interact'+(only?'-'+only:'')+'.json',JSON.stringify(log,null,1)); console.log('done',log.length, log.filter(l=>l.err).length,'errors');
 await B.close(); })();
