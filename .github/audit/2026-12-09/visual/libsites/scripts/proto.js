// Прототип предложения: только в браузере аудитора (классы DOM), production не меняется.
const {chromium,open,go}=require('./lib'); const fs=require('fs'); const out='../shots/switch-proposal'; fs.mkdirSync(out,{recursive:true});
const UI='https://b24-ui.bx-shef.by';
const CASES=[['templates-desktop',UI+'/templates/','d',false,'main [role=radiogroup]',false],['templates-mobile',UI+'/templates/','m',false,'main [role=radiogroup]',false],['docs-desktop',UI+'/docs/components/button/','d',false,'header [role=radiogroup]',false],['docs-mobilemenu',UI+'/docs/components/button/','m',true,'[role=dialog] [role=radiogroup]',true]];
(async()=>{ const b=await chromium.launch(); const data={};
 for(const [id,url,vp,menu,sel,block] of CASES) for(const theme of ['light','dark']){
  const {ctx,page}=await open(b,{vp,theme,dpr:2}); await go(page,url);
  if(menu){ await page.getByRole('button',{name:'Открыть меню'}).first().click(); await page.waitForTimeout(700); }
  const loc=page.locator(sel).filter({visible:true}).first(); await loc.scrollIntoViewIfNeeded();
  const m=await loc.evaluate((root,block)=>{
    root.className='relative'+(block?' w-full':'');
    const fs=root.querySelector('fieldset'); fs.className=(block?'flex w-full':'inline-flex')+' items-center gap-px rounded-full p-0.5 bg-(--ui-color-bg-content-secondary) ring ring-inset ring-(--ui-color-divider-default)';
    for(const l of fs.querySelectorAll('label')){ const on=!!l.querySelector('[data-state=checked]');
      l.className='rounded-full px-3 py-1 text-sm leading-[18px] whitespace-nowrap text-center cursor-pointer transition-colors '+(block?'flex-1 py-1.5 ':'')+(on?'bg-(--ui-color-bg-content-primary) text-(--b24ui-typography-label-color) font-(--ui-font-weight-bold) shadow-xs':'text-(--b24ui-typography-description-color) hover:text-(--b24ui-typography-label-color)');
      l.querySelector('[data-slot=container]').style.display='none'; const w=l.querySelector('[data-slot=wrapper]'); w.className=''; const s=l.querySelector('[data-slot=label]'); s.className=''; }
    if(block){ root.parentElement.className='flex'; }
    const r=fs.getBoundingClientRect(); const segs=[...fs.querySelectorAll('label')].map(l=>{const q=l.getBoundingClientRect(),c=getComputedStyle(l);return {t:l.innerText.trim(),w:+q.width.toFixed(1),h:q.height,fs:c.fontSize,fw:c.fontWeight,bg:c.backgroundColor,color:c.color}});
    return {x:r.x,y:r.y,w:+r.width.toFixed(1),h:r.height,segs};
  },block);
  await page.mouse.move(2,2); await page.waitForTimeout(400);
  const pad=16; const clip={x:Math.max(0,m.x-pad),y:Math.max(0,m.y-pad),width:Math.min(m.w+pad*2,(vp==='d'?1440:390)-Math.max(0,m.x-pad)),height:m.h+pad*2};
  await page.screenshot({path:`${out}/${id}_${theme}_proposal.png`,clip});
  // context shot (hero / header) to judge proportion
  if(id.startsWith('templates')) await page.screenshot({path:`${out}/${id}_${theme}_context.png`,clip:{x:0,y:0,width:vp==='d'?1440:390,height:vp==='d'?520:520}});
  if(id==='docs-desktop') await page.screenshot({path:`${out}/${id}_${theme}_context.png`,clip:{x:720,y:0,width:720,height:112}});
  if(id==='docs-mobilemenu') await page.screenshot({path:`${out}/${id}_${theme}_context.png`});
  data[id+'_'+theme]=m; await ctx.close();
 }
 fs.writeFileSync('../data/switch-proposal.json',JSON.stringify(data,null,1)); for(const k in data) console.log(k,data[k].w+'×'+data[k].h,data[k].segs.map(s=>`${s.t} ${s.w}×${s.h} ${s.fs}/${s.fw} bg ${s.bg} c ${s.color}`).join(' ; '));
 await b.close(); })();
