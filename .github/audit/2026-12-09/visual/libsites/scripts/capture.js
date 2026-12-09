const {chromium,open,go,VP}=require('./lib'); const fs=require('fs'); const pages=require('./pages');
const only=process.argv[2]; const out='../shots/pages'; fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch(); const meta=[];
 const jobs=[];
 for(const [name,url] of pages){ if(only&&!name.startsWith(only))continue; for(const vp of ['d','t','m','s']) for(const theme of ['light','dark']) jobs.push({name,url,vp,theme}); }
 let i=0;
 async function worker(){
  while(i<jobs.length){ const j=jobs[i++];
   const {ctx,page}=await open(b,{vp:j.vp,theme:j.theme});
   try{
    const resp=await page.goto(j.url,{waitUntil:'domcontentloaded',timeout:60000}); await page.waitForLoadState('networkidle',{timeout:12000}).catch(()=>{}); await page.waitForTimeout(800);
    const base=`${out}/${j.name}_${j.vp}_${j.theme}`;
    await page.screenshot({path:base+'_fold.png'});
    const m=await page.evaluate(()=>({cls:document.documentElement.className,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,bg:getComputedStyle(document.body).backgroundColor,title:document.title,h1:document.querySelector('h1')?.innerText}));
    if(j.vp==='d'||j.vp==='m'){ const h=Math.min(m.sh,j.vp==='d'?7000:9000); await page.screenshot({path:base+'_full.png',fullPage:true,clip:{x:0,y:0,width:VP[j.vp][0],height:h}}).catch(async e=>{}); }
    meta.push({...j,status:resp&&resp.status(),...m,overflow:m.sw>m.cw});
   }catch(e){ meta.push({...j,err:String(e).slice(0,200)}); }
   await ctx.close();
  }
 }
 await Promise.all([1,2,3,4,5].map(worker));
 fs.writeFileSync('../data/pages-meta'+(only?'-'+only:'')+'.json',JSON.stringify(meta,null,1));
 for(const m of meta) if(m.err||m.overflow||m.status!==200||!String(m.cls).includes(m.theme)) console.log('ISSUE',JSON.stringify(m));
 console.log('done',meta.length);
 await b.close();
})();
