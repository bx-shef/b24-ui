const {chromium,VPS,pool,open}=require('./lib.js'); const fs=require('fs');
const U='https://b24-ui.bx-shef.by'; const comps=(process.argv[2]||'modal,slideover,drawer').split(',');
const combos=[];for(const c of comps)for(const v of ['d','m'])for(const t of ['light','dark'])combos.push({c,v,t});
const dlgInfo=()=>{const ds=[...document.querySelectorAll('[role=dialog]:not(.bxcc),[role=alertdialog]')].filter(d=>{const r=d.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(d).visibility!=='hidden'});
  if(!ds.length)return null; const d=ds[ds.length-1]; const r=d.getBoundingClientRect(); const iw=innerWidth,ih=innerHeight;
  const btns=[...d.querySelectorAll('button,a[href],input,select,textarea,[role=button]')].filter(b=>{const x=b.getBoundingClientRect();return x.width>0&&x.height>0});
  const small=btns.filter(b=>{const x=b.getBoundingClientRect();return x.height<40||x.width<40}).map(b=>({label:(b.getAttribute('aria-label')||b.textContent||b.tagName).trim().slice(0,30),w:Math.round(b.getBoundingClientRect().width),h:Math.round(b.getBoundingClientRect().height)}));
  const out=btns.filter(b=>{const x=b.getBoundingClientRect();return x.right>iw+1||x.left<-1||x.right>r.right+1||x.left<r.left-1}).map(b=>({label:(b.getAttribute('aria-label')||b.textContent||'').trim().slice(0,30),l:Math.round(b.getBoundingClientRect().left),r:Math.round(b.getBoundingClientRect().right)}));
  // footer group: last container with >=2 buttons
  let footer=null; const groups=[...d.querySelectorAll('*')].filter(e=>[...e.children].filter(c=>c.matches('button,a')).length>=2); if(groups.length){const g=groups[groups.length-1];const ch=[...g.children].filter(c=>c.matches('button,a')).map(c=>c.getBoundingClientRect());const gr=g.getBoundingClientRect();footer={n:ch.length,rows:new Set(ch.map(c=>Math.round(c.top))).size,groupW:Math.round(gr.width),scrollW:g.scrollWidth,clientW:g.clientWidth,overflowX:g.scrollWidth>g.clientWidth+1,beyond:ch.some(c=>c.right>gr.right+1||c.right>iw+1)}}
  const be=document.body,he=document.documentElement; const bs=getComputedStyle(be),hs=getComputedStyle(he);
  return {count:ds.length,rect:{l:Math.round(r.left),t:Math.round(r.top),r:Math.round(r.right),b:Math.round(r.bottom),w:Math.round(r.width),h:Math.round(r.height)},fits:r.left>=-1&&r.top>=-1&&r.right<=iw+1&&r.bottom<=ih+1,ariaModal:d.getAttribute('aria-modal'),labelled:!!(d.getAttribute('aria-labelledby')||d.getAttribute('aria-label')),described:!!d.getAttribute('aria-describedby'),small,out,footer,lock:{bodyOverflow:bs.overflow,htmlOverflow:hs.overflow,attr:be.hasAttribute('data-scroll-locked'),pointer:bs.pointerEvents},focusInside:d.contains(document.activeElement),scrollY:scrollY,docOverflow:he.scrollWidth>iw+1};};
(async()=>{const b=await chromium.launch();const out=[];
 await pool(combos,2,async c=>{const url=`${U}/docs/components/${c.c}/`;const {ctx,p,log}=await open(b,url,{vp:VPS[c.v],theme:c.t,wait:3000});
  {const ck=p.locator('.bxcc button:has-text("Отказаться")').first();if(await ck.count()&&await ck.isVisible().catch(()=>false)){await ck.click().catch(()=>{});await p.waitForTimeout(400)}}
  await p.evaluate(async()=>{const h=document.documentElement.scrollHeight;for(let y=0;y<h;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,80))}scrollTo(0,0)});
  const trig=p.locator('main button:visible').filter({hasText:/^(Открыть|Open)/}); const n=Math.min(await trig.count(),24); console.log(c.c,c.v,c.t,'triggers',n);
  for(let i=0;i<n;i++){const r={...c,i,url}; try{const t=trig.nth(i); await t.scrollIntoViewIfNeeded({timeout:5000}); r.trigger=(await t.textContent()).trim().slice(0,40); r.heading=await t.evaluate(e=>{let x=e;while(x){let s=x.previousElementSibling;while(s){if(/^H[234]$/.test(s.tagName))return s.textContent.trim().slice(0,50);s=s.previousElementSibling}x=x.parentElement}return ''});
    const y0=await p.evaluate(()=>scrollY); await t.click({timeout:5000}); await p.waitForTimeout(700);
    r.open=await p.evaluate(dlgInfo); if(!r.open){r.note='no dialog after click';out.push(r);await p.keyboard.press('Escape');continue}
    r.shot=`shots/overlay/${c.c}_${c.v}_${c.t}_${i}.png`; await p.screenshot({path:r.shot});
    // scroll lock: wheel
    await p.mouse.move(VPS[c.v].width/2,5); await p.mouse.wheel(0,600); await p.waitForTimeout(300); const y1=await p.evaluate(()=>scrollY); r.scrollMoved=y1-r.open.scrollY;
    // focus trap
    let escaped=0; for(let k=0;k<10;k++){await p.keyboard.press('Tab'); const inside=await p.evaluate(()=>{const ds=[...document.querySelectorAll('[role=dialog]:not(.bxcc),[role=alertdialog]')];return ds.some(d=>d.contains(document.activeElement))}); if(!inside)escaped++} r.focusEscaped=escaped;
    await p.keyboard.press('Escape'); await p.waitForTimeout(500); let after=await p.evaluate(dlgInfo); r.escCloses=!after;
    if(after){ // try second esc for nested? no: close via button
    }
    // reopen and close via button
    if(!after){await t.click({timeout:5000}).catch(()=>{}); await p.waitForTimeout(800);} 
    const closeBtn=p.locator('[role=dialog]:not(.bxcc) button[aria-label="Закрыть"], [role=dialog]:not(.bxcc) button[aria-label="Close"], [role=dialog]:not(.bxcc) button:has-text("Закрыть"), [role=dialog]:not(.bxcc) button:has-text("Отмена")').last();
    if(await closeBtn.count()){ r.closeBtn=(await closeBtn.getAttribute('aria-label'))||(await closeBtn.textContent()).trim(); const bb=await closeBtn.boundingBox(); r.closeBtnSize=bb&&{w:Math.round(bb.width),h:Math.round(bb.height)}; await closeBtn.click({timeout:4000}).catch(e=>{r.closeBtnErr=String(e.message).slice(0,120)}); await p.waitForTimeout(700); r.btnCloses=!(await p.evaluate(dlgInfo)); } else r.closeBtn=null;
    // ensure closed
    for(let k=0;k<3&&await p.evaluate(dlgInfo);k++){await p.keyboard.press('Escape');await p.waitForTimeout(400)} if(await p.evaluate(dlgInfo)){ r.stuck=true; await p.mouse.click(3,3); await p.waitForTimeout(500); if(await p.evaluate(dlgInfo)){await p.reload({waitUntil:'load'});await p.waitForTimeout(2500)} }
    r.focusReturned=await t.evaluate(e=>e===document.activeElement||e.contains(document.activeElement)).catch(()=>null);
   }catch(e){r.error=String(e.message).slice(0,200); await p.keyboard.press('Escape').catch(()=>{})}
   out.push(r);}
  out.push({...c,summary:true,consoleErrors:log.consoleErrors,pageErrors:log.pageErrors}); await ctx.close();});
 fs.writeFileSync(`overlay_${comps.join('_')}.json`,JSON.stringify(out,null,1)); await b.close();})();
