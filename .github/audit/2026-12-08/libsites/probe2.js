const {chromium,VPS,open}=require('./lib.js');
(async()=>{const b=await chromium.launch();
for(const url of ['https://b24-icons.bx-shef.by/icons/','https://b24-js-sdk.bx-shef.by/docs/getting-started','https://b24-ui.bx-shef.by/templates/']){const {ctx,p}=await open(b,url,{vp:VPS.d,theme:'dark',wait:2500});
 const r=await p.evaluate(async()=>{const a=[...document.querySelectorAll('header a[aria-current=page], header a[data-active]')].filter(x=>/Все иконки|Документация|Шаблоны/.test(x.textContent))[0];
  let css='';for(const l of document.querySelectorAll('link[rel=stylesheet]')){try{css+=await (await fetch(l.href)).text()}catch(e){}} for(const s of document.querySelectorAll('style'))css+=s.textContent;
  const i=css.indexOf('4aa3ff');
  return {cls:a&&a.className,matchH:a&&a.matches('.dark .menu-item-horizontal-active'),hover:a&&a.matches(':hover'),varActive:a&&getComputedStyle(a).getPropertyValue('--menu-item-color-active'),color:a&&getComputedStyle(a).color,has4aa3ff:i>=0,ctx:i>=0?css.slice(Math.max(0,i-160),i+20):null,hasHorizActive:css.includes('menu-item-horizontal-active'),cssLen:css.length,gen:document.querySelector('meta[name=generator]')?.content,ver:(document.body.innerText.match(/v\d+\.\d+\.\d+/g)||[]).slice(0,5)}});
 console.log(url,JSON.stringify(r,null,1)); await ctx.close();}
await b.close();})();
