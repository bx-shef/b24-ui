import {chromium} from './pw/index.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium'})
const panels=[['support','Обращение в поддержку',480,790],['notes','Уведомления',1152,775],['apps','Приложения и фильтр',1152,810],['rows','Список приложений',1152,810]]
for(const dir of ['cards','web']) fs.mkdirSync(dir,{recursive:true})
try{
const p=await b.newPage({deviceScaleFactor:2,reducedMotion:'reduce'})
for(const [i,[s,title,w,h]] of panels.entries()){
const images=[]
for(const old of [true,false]){
await p.setViewportSize({width:w,height:h})
await p.goto('http://127.0.0.1:5376/?screen='+(!old&&s==='rows'?'apps':s)+(old?'&before':''))
await p.locator('.scene').waitFor()
if(!old&&s==='rows')await p.getByRole('button',{name:'Далее',exact:true}).click()
await p.waitForTimeout(350)
const info=await p.evaluate(()=>{
const box=q=>document.querySelector(q)?.getBoundingClientRect()
return [document.documentElement.scrollWidth,document.documentElement.scrollHeight,box('header')?.right,box('.table')?.right,box('footer')?.bottom,box('.table')?.left,box('header')?.left]
})
console.log(s,old,info)
if(!old&&i>=2){assert.equal(info[2],info[3]);assert.equal(info[5],info[6]);assert.ok(info[4]<=h)}
images.push('data:image/png;base64,'+(await p.screenshot()).toString('base64'))
}
const wide=i>0
const page=await b.newPage({viewport:{width:(wide?w:2*w+18)+48,height:wide?2*h+190:h+146},deviceScaleFactor:2})
await page.setContent(`<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:22px 24px;background:#faf9ff;color:#23203b;font:16px 'Open Sans',Arial}header{display:flex;justify-content:space-between;color:#6944bb;font-weight:700;font-size:14px;letter-spacing:1px}h1{font-size:32px;line-height:45px;letter-spacing:-.9px;margin:2px 0 4px}main{display:flex;flex-direction:${wide?'column':'row'};gap:18px}p{height:34px;margin:0;font-weight:600;font-size:17px}b{color:#6944bb;margin-right:13px}img{display:block;width:${w}px;height:${h}px}</style><header> B24 UI　 /　 МАЯК <span>0${i+1} / 04</span></header><h1>${title}</h1><main>${images.map((src,j)=>'<div><p><b>'+(j?'ПОСЛЕ':'ДО')+'</b>'+(j?'Обновлённый макет':'Первый макет')+'</p><img src="'+src+'"></div>').join('')}</main>`)
const name='0'+(i+1)+'-'+s
const data=await page.screenshot({path:'cards/'+name+'.png'})
fs.writeFileSync('web/'+name+'.webp',Buffer.from(await page.evaluate(async src=>{const img=new Image();img.src=src;await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;c.getContext('2d').drawImage(img,0,0);return c.toDataURL('image/webp',.93).split(',')[1]},'data:image/png;base64,'+data.toString('base64')),'base64'))
await page.close()
}
}finally{await b.close()}
