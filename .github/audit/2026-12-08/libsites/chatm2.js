const {chromium,VPS,open}=require('./lib.js');
(async()=>{const b=await chromium.launch();
for(const [path,vk,dismiss] of [['/','m',true],['/','m',false],['/docs/components/modal/','m',true],['/templates/','m',true],['/','d',true]]){const {ctx,p,log}=await open(b,'https://b24-ui.bx-shef.by'+path,{vp:VPS[vk],theme:'light',wait:4000});
 await p.route(/\/api\/ai$/,r=>r.abort());
 if(dismiss){const ck=p.locator('button:has-text("Отказаться")').first();if(await ck.count()&&await ck.isVisible().catch(()=>false)){await ck.click().catch(()=>{});await p.waitForTimeout(400)}}
 const st=()=>p.evaluate(()=>{const t=[...document.querySelectorAll('textarea')].filter(t=>/Спросите о/.test(t.placeholder||'')).find(t=>{const r=t.getBoundingClientRect();return r.width>0&&r.top<innerHeight&&r.bottom>0&&r.left<innerWidth&&r.right>0});return {open:!!t,ls:localStorage.getItem('chat-open'),dialogs:document.querySelectorAll('[role=dialog]').length}});
 const hb=p.locator('header button[aria-label="Спросить AI"]:visible').first();const res={path,vk,dismiss,pressed0:await hb.getAttribute('aria-pressed'),exp0:await hb.getAttribute('aria-expanded')};
 const hit=await hb.evaluate(e=>{const r=e.getBoundingClientRect();const t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return t===e||e.contains(t)?'self':(t&&t.tagName+'.'+String(t.className).slice(0,60))});res.hit=hit;
 for(let i=0;i<3;i++){await hb.click({timeout:5000}).catch(e=>res['err'+i]=e.message.slice(0,80));await p.waitForTimeout(2500);res['click'+i]=await st();if(i===0)await p.screenshot({path:`shots/chat/ui_headerbtn_${vk}${path.replace(/\W+/g,'_')}${dismiss?'':'_banner'}.png`})}
 res.errs=[...log.consoleErrors,...log.pageErrors].slice(0,3);console.log(JSON.stringify(res));await ctx.close()}
await b.close()})();
