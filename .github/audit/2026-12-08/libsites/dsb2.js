const {chromium,VPS}=require('./lib.js');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:VPS.d,deviceScaleFactor:1});let p=await ctx.newPage();
await p.goto('https://b24-ui.bx-shef.by/docs/components/dashboard-sidebar/',{waitUntil:'domcontentloaded',timeout:60000});await p.waitForTimeout(6000);
const srcs=await p.evaluate(()=>[...document.querySelectorAll('iframe')].map(f=>f.getAttribute('src')+' | loading='+f.loading+' | '+Math.round(f.getBoundingClientRect().top+scrollY)));console.log(srcs.length,srcs);await p.close();
if(srcs.length){p=await ctx.newPage();let n=0,js=0,bytes=0;const errs=[];p.on('response',async r=>{n++;if(/\.js/.test(r.url()))js++;const l=+(r.headers()['content-length']||0);bytes+=l});p.on('pageerror',e=>errs.push(e.message.slice(0,150)));
 const u=new URL(srcs[0].split(' | ')[0],'https://b24-ui.bx-shef.by').href;const t=Date.now();await p.goto(u,{waitUntil:'load',timeout:60000});await p.waitForTimeout(5000);console.log('single iframe',u,'requests',n,'js',js,'bytes(content-length)',bytes,'ms',Date.now()-t,errs);await p.screenshot({path:'shots/example_iframe_single.png'});}
await b.close();})();
