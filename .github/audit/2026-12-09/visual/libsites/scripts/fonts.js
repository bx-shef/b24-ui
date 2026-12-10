const {chromium,open,go}=require('./lib');
(async()=>{ const b=await chromium.launch(); const res={};
 for(const [n,u] of [['ui','https://b24-ui.bx-shef.by/docs/components/button/'],['sdk','https://b24-js-sdk.bx-shef.by/docs/entry-points/frame'],['ic','https://b24-icons.bx-shef.by/'],['ic-icon','https://b24-icons.bx-shef.by/icons/outline-check-l']]) for(const theme of ['light','dark']){
  const {ctx,page}=await open(b,{theme}); await go(page,u);
  res[n+'_'+theme]=await page.evaluate(()=>{const cs=e=>getComputedStyle(e); const g=(sel)=>{const e=document.querySelector(sel); if(!e) return null; const s=cs(e); return `${s.fontFamily.split(',').slice(0,2).join(',')} ${s.fontSize}/${s.lineHeight}/${s.fontWeight} ls ${s.letterSpacing} c ${s.color}`};
   const hl=[...document.querySelectorAll('main p code span, main [class*=callout] code span, main code span')].filter(s=>s.closest('p,div')&&!s.closest('pre')).slice(0,6).map(s=>({t:s.innerText,c:cs(s).color,bg:cs(s.closest('code')).backgroundColor,codeColor:cs(s.closest('code')).color,cls:String(s.closest('code').className).slice(0,120)}));
   const smallest=[...document.querySelectorAll('main *')].filter(e=>e.children.length===0&&e.innerText&&e.innerText.trim().length>2&&e.checkVisibility()).map(e=>({fs:parseFloat(cs(e).fontSize),t:e.innerText.trim().slice(0,20)})); const hist={}; smallest.forEach(s=>hist[s.fs]=(hist[s.fs]||0)+1);
   return {body:g('body'),h1:g('h1'),p:g('main p'),nav:g('header nav a'),pre:g('pre'),hl,fontHist:hist,rootVars:['--ui-font-family-primary','--ui-color-bg-content-primary','--ui-color-bg-content-secondary','--ui-color-divider-default','--ui-color-design-tinted-na-bg'].map(v=>v+'='+cs(document.documentElement).getPropertyValue(v)), mainCls:String(document.querySelector('main')?.className).slice(0,100), htmlCls:document.documentElement.className, bodyCls:document.body.className.slice(0,120)}});
  await ctx.close(); }
 require('fs').writeFileSync('../data/fonts.json',JSON.stringify(res,null,1)); console.log(JSON.stringify(res,null,1).slice(0,9000));
 await b.close(); })();
