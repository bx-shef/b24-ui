const {chromium,VPS,open}=require('./lib.js');
(async()=>{const b=await chromium.launch();
for(const c of ['button','select','marquee','badge','checkbox','separator']){const {ctx,p,log}=await open(b,`https://b24-ui.bx-shef.by/docs/components/${c}/`,{vp:VPS.d,theme:'light',wait:2500});
 const bad=[];p.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' len='+r.url().length+' '+r.url().slice(0,110)+' from='+(r.request().frame()===p.mainFrame()?'main':'iframe')+' type='+r.request().resourceType())});
 await p.evaluate(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,300))}});await p.waitForTimeout(4000);
 const r=await p.evaluate(()=>({btns:document.querySelectorAll('a[aria-label="Открыть в песочнице"]').length,groups:document.querySelectorAll('[class*="group/component"]').length,anyPlay:document.querySelectorAll('a[href*="/play/"]').length,brokenImgs:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src.slice(0,100))}));
 console.log(c,JSON.stringify(r),'BAD',JSON.stringify([...log.bad.map(x=>x.slice(0,140)),...bad].slice(0,4)));await ctx.close()}
await b.close()})();
