import {chromium} from './pw/index.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium'})
const captions = [
  [
    'support',
    'after-support',
    'Обращение в поддержку',
    'Две области для ввода',
    'Детали по запросу',
    1110,
    'Закрыли форму и вернулись? Текст остался на месте.',
  ],
  [
    'notes',
    'after-notes',
    'Уведомления',
    'Ответы под баннером',
    'Сразу видно, есть ли ответы',
    518,
    'Важное объявление можно развернуть. Промоблок ушёл вниз.',
  ],
  [
    'apps',
    'after-apps',
    'Мои приложения',
    'Пять полей над таблицей',
    'Фильтр в одной строке',
    522,
    'В том же окне видны шесть строк и кнопки навигации.',
  ],
  [
    'rows',
    'result',
    'Список приложений',
    'Код в отдельном столбце',
    'Код под названием',
    524,
    'Теперь видно число установок каждого приложения.',
  ],
]
const panels=[['support','Обращение в поддержку',480,790],['notes','Уведомления',1152,775],['apps','Приложения и фильтр',1152,810],['rows','Список приложений',1152,810]]
for(const dir of ['cards','web']) fs.mkdirSync(dir,{recursive:true})
try{
const p=await b.newPage({deviceScaleFactor:2,reducedMotion:'reduce'})
for(const [i,[s,heading,w,height]] of panels.entries()){
const images=[]
for(const old of [true,false]){
await p.setViewportSize({width:w,height})
await p.goto('http://127.0.0.1:5376/?screen='+(!old&&s==='rows'?'apps':s)+(old?'&before':''))
await p.locator('.scene').waitFor()
if(!old&&s==='rows')await p.getByRole('button',{name:'Далее',exact:true}).click()
if(!old && s==='support') await p.getByPlaceholder('Опишите ситуацию').fill('После нажатия «Отправить на проверку» ничего не происходит.')
if(!old && s==='support') await p.getByPlaceholder('Опишите ситуацию').blur()
await p.waitForTimeout(350)
const info=await p.evaluate(()=>{
const box=q=>document.querySelector(q)?.getBoundingClientRect()
return [document.documentElement.scrollWidth,document.documentElement.scrollHeight,box('header')?.right,box('.table')?.right,box('footer')?.bottom,box('.table')?.left,box('header')?.left]
})
console.log(s,old,info)
if(!old&&i>=2){assert.equal(info[2],info[3]);assert.equal(info[5],info[6]);assert.ok(info[4]<=height)}
images.push('data:image/png;base64,'+(await p.screenshot()).toString('base64'))
}
const [, ,title,left,right,h,caption]=captions[i]
const page=await b.newPage({viewport:{width:1600,height:400}})
await page.setContent(`<!doctype html><meta charset=utf-8><style>
*{box-sizing:border-box}body{margin:0;color:#142b43;background:#f8fafc;padding:46px 48px 40px;font:26px "Open Sans",Arial}
header,footer,section,aside{display:flex;align-items:center;justify-content:space-between}header{color:#54718d;font-weight:600;font-size:23px;letter-spacing:1.6px}
strong{background:#006bea;color:white;border-radius:13px;padding:6px 15px;letter-spacing:0;margin-right:18px}
h1{font-size:58px;letter-spacing:-1.6px;line-height:1.13;margin:36px 0 34px}
aside{justify-content:start;font-size:30px;font-weight:600;gap:16px;margin-bottom:18px}
b{background:#e4ebf2;color:#415c72;font-size:21px;letter-spacing:1px;padding:7px 15px;border-radius:30px}
article+article b{background:#006bea;color:white}
div{border:1px solid #d9e5ee;width:738px;height:${h}px;background:#f2f1fa;border-radius:24px;overflow:hidden;position:relative}
img{width:100%;display:block}
footer{margin-top:32px;font-size:28px;font-weight:600}small{font-size:21px;font-weight:400;color:#53718e}
em{display:block;position:absolute;top:${i === 0 ? 790 : 340}px;left:32px;right:32px;background:white;border-radius:20px;padding:24px;font-style:normal;font-size:26px;line-height:1.4}em span{color:#006bea;display:block;font-weight:bold;margin-bottom:9px}
</style><header><label><strong>B24 UI</strong> КАБИНЕТ РАЗРАБОТЧИКА</label>0${i + 1} / 04</header>
<h1>${title}</h1><section><article><aside><b>ДО</b>${left}</aside><div><img src="${images[0]}"></div></article>
<article><aside><b>ПОСЛЕ</b>${right}</aside><div><img src="${images[1]}">${i === 0 ? '<em><span>Что проверили</span>Пустое обращение не уходит. Текст сохраняется при закрытии формы. Диагностика по умолчанию выключена.</em>' : ''}</div></article></section>
<footer>${caption}<small>Кабинет «Маяк» · Тестовые данные</small></footer>`)
const name='0'+(i+1)+'-'+s
const data=await page.screenshot({fullPage:true,path:'cards/'+name+'.png'})
fs.writeFileSync('web/'+name+'.webp',Buffer.from(await page.evaluate(async src=>{const img=new Image();img.src=src;await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;c.getContext('2d').drawImage(img,0,0);return c.toDataURL('image/webp',.93).split(',')[1]},'data:image/png;base64,'+data.toString('base64')),'base64'))
await page.close()
}
}finally{await b.close()}
