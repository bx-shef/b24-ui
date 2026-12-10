const {chromium,VPS}=require('./lib.js');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:VPS.d,deviceScaleFactor:1});const p=await ctx.newPage();
const reqs={};let n=0;const errs=[];p.on('request',r=>{n++;const u=new URL(r.url());const k=r.frame()===p.mainFrame()?'main':'sub';const key=k+' '+u.pathname.replace(/[A-Za-z0-9_-]{8}\.(js|css)/,'*.$1').slice(0,60);reqs[key]=(reqs[key]||0)+1});p.on('pageerror',e=>errs.push(e.message.slice(0,200)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200))});
await p.goto(process.argv[2],{waitUntil:'load',timeout:60000}).catch(e=>console.log('goto',e.message));await p.waitForTimeout(8000);
const fr=p.frames().map(f=>f.url());console.log('requests',n,'frames',fr.length);const fc={};for(const f of fr){fc[f.slice(0,110)]=(fc[f.slice(0,110)]||0)+1}console.log(Object.entries(fc).sort((a,b)=>b[1]-a[1]).slice(0,12));
console.log(Object.entries(reqs).sort((a,b)=>b[1]-a[1]).slice(0,12));console.log([...new Set(errs)].slice(0,6));
const depth=f=>{let d=0;while(f.parentFrame()){d++;f=f.parentFrame()}return d};console.log('maxDepth',Math.max(...p.frames().map(depth)));
await p.screenshot({path:'shots/dashboard-sidebar_d_light.png'});await b.close();})();
