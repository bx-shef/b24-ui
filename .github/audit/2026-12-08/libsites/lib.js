const { chromium } = require('playwright'); const fs=require('fs'); const path=require('path');
exports.chromium=chromium;
exports.VPS={d:{width:1440,height:900},m:{width:390,height:844},s:{width:320,height:640}};
exports.pool=async function(items,n,fn){let i=0;const res=[];await Promise.all(Array.from({length:n},async()=>{while(i<items.length){const k=i++;try{res[k]=await fn(items[k],k)}catch(e){res[k]={error:String(e.message).slice(0,300)}}}}));return res};
exports.open=async function(browser,url,{vp,theme,wait=1500,extraInit}={}){
  const ctx=await browser.newContext({viewport:vp,deviceScaleFactor:1,colorScheme:theme==='dark'?'dark':'light',isMobile:vp.width<500,hasTouch:vp.width<500});
  await ctx.addInitScript(t=>{try{localStorage.setItem('vueuse-color-scheme',t);localStorage.setItem('nuxt-color-mode',t)}catch(e){}},theme);
  const p=await ctx.newPage(); const log={consoleErrors:[],warnings:[],pageErrors:[],failed:[],bad:[]};
  p.on('console',m=>{const t=m.text(); if(m.type()==='error')log.consoleErrors.push(t.slice(0,300)); else if(m.type()==='warning'||/hydrat/i.test(t))log.warnings.push(t.slice(0,300))});
  p.on('pageerror',e=>log.pageErrors.push(String(e.message).slice(0,300)));
  p.on('requestfailed',r=>log.failed.push(r.url().slice(0,200)+' :: '+(r.failure()?.errorText||'')));
  p.on('response',r=>{if(r.status()>=400)log.bad.push(r.status()+' '+r.url().slice(0,200))});
  let status=null; try{const r=await p.goto(url,{waitUntil:'load',timeout:60000}); status=r&&r.status();}catch(e){log.gotoError=String(e.message).slice(0,200)}
  await p.waitForTimeout(wait);
  return {ctx,p,log,status};
};
exports.measure=p=>p.evaluate(()=>{
  const iw=window.innerWidth, de=document.documentElement; const sw=Math.max(de.scrollWidth,document.body?document.body.scrollWidth:0);
  const sel=e=>{let s=e.tagName.toLowerCase(); if(e.id)s+='#'+e.id; const c=(e.getAttribute('class')||'').trim().split(/\s+/).slice(0,4).join('.'); if(c)s+='.'+c; return s.slice(0,140)};
  const off=[]; if(sw>iw+1){ for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect(); if(r.width===0||r.height===0)continue; if(r.right>iw+1||r.left<-1){ // skip if clipped by ancestor
      let a=e.parentElement,clipped=false; while(a&&a!==document.body){const cs=getComputedStyle(a); if(/(hidden|auto|scroll|clip)/.test(cs.overflowX)){const ar=a.getBoundingClientRect(); if(ar.right<=iw+1&&ar.left>=-1){clipped=true;break}} a=a.parentElement}
      if(!clipped&&getComputedStyle(e).position!=='fixed') off.push({sel:sel(e),left:Math.round(r.left),right:Math.round(r.right),w:Math.round(r.width),text:(e.textContent||'').trim().slice(0,40)}) } } }
  // keep deepest offenders
  const cs=getComputedStyle(document.body);
  return {innerWidth:iw,scrollWidth:sw,overflow:sw>iw+1,offenders:off.slice(0,60).filter((o,i,a)=>i>=a.length-8||true).slice(-10),htmlClass:de.className,bodyBg:cs.backgroundColor,bodyColor:cs.color,colorScheme:getComputedStyle(de).colorScheme,textLen:(document.body.innerText||'').length,h1:(document.querySelector('h1')?.textContent||'').trim().slice(0,80),title:document.title};
});
