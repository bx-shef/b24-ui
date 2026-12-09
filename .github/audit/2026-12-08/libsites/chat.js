const {chromium,VPS,open}=require('./lib.js'); const fs=require('fs');
const site=process.argv[2], q=process.argv[3], send=process.argv[4]==='send', vpk=process.argv[5]||'d';
(async()=>{const b=await chromium.launch(); const {ctx,p,log}=await open(b,site,{vp:VPS[vpk],theme:'light',wait:3000});
 const api=[]; p.on('response',r=>{if(/\/api\/ai/.test(r.url()))api.push(r.request().method()+' '+r.status()+' '+r.url())});
 const tag=site.replace(/https:\/\//,'').replace(/[^\w]+/g,'_')+'_'+vpk; const out={site,vp:vpk,q};
 // dismiss cookie banner if present
 const ck=p.locator('button:has-text("Отказаться от всех")').first(); if(await ck.count()&&await ck.isVisible().catch(()=>false)){await ck.click().catch(()=>{});await p.waitForTimeout(400);out.cookieBanner=true}
 const btn=p.locator('button[aria-label="Спросить AI"]:visible').first(); out.entryCount=await p.locator('button[aria-label="Спросить AI"]').count(); out.entryVisible=await btn.count()>0;
 if(!out.entryVisible){ await p.screenshot({path:`shots/chat/${tag}_noentry.png`}); console.log(JSON.stringify(out));await b.close();return}
 const bb=await btn.boundingBox(); out.entrySize=bb&&{w:Math.round(bb.width),h:Math.round(bb.height)};
 await btn.click(); await p.waitForTimeout(1500);
 const ta=p.locator('textarea:visible').last(); out.textarea=await ta.count()>0; out.placeholder=out.textarea?await ta.getAttribute('placeholder'):null;
 out.panel=await p.evaluate(()=>{const t=[...document.querySelectorAll('textarea')].filter(x=>x.getBoundingClientRect().width>0).pop(); if(!t)return null; let e=t; while(e.parentElement&&e.parentElement!==document.body){const r=e.parentElement.getBoundingClientRect(); if(r.height>=innerHeight*0.6){e=e.parentElement;break} e=e.parentElement} const r=e.getBoundingClientRect(); return {rect:[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)],iw:innerWidth,ih:innerHeight,role:e.getAttribute('role'),docOverflow:document.documentElement.scrollWidth>innerWidth+1,suggest:[...e.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(Boolean).slice(0,8)}});
 await p.screenshot({path:`shots/chat/${tag}_open.png`});
 if(send&&out.textarea){ await ta.fill(q); await p.keyboard.press('Enter'); const t0=Date.now(); let last='',stable=0,txt='';
  for(let i=0;i<90;i++){await p.waitForTimeout(1000); txt=await p.evaluate(()=>{const arts=[...document.querySelectorAll('article,[data-role=assistant],[class*="chat-message"]')];return arts.map(a=>a.innerText.trim()).join('\n-----\n')}); if(txt.length>q.length+40&&txt===last){stable++; if(stable>=5)break}else stable=0; last=txt}
  out.elapsedMs=Date.now()-t0; out.answer=txt.slice(0,3000); out.answerLen=txt.length; await p.screenshot({path:`shots/chat/${tag}_answer.png`}); }
 // close with Escape
 await p.keyboard.press('Escape'); await p.waitForTimeout(600); out.closedByEsc=!(await p.locator('textarea:visible').count());
 out.api=api; out.consoleErrors=log.consoleErrors; out.pageErrors=log.pageErrors; out.bad=log.bad;
 fs.writeFileSync(`chat_${tag}${send?'_send':''}.json`,JSON.stringify(out,null,1)); console.log(JSON.stringify(out,null,1).slice(0,4500)); await b.close();})();
