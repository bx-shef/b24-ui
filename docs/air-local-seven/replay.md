# Повторение проверки

[Отчёт](README.md) · [Замеры](metrics.md) · [Задания и JPEG](../air-local-stage-7.md)

1. В отдельной директории рядом с рабочим клоном b24-ui с именем airlocal подготовить каталог series7. Использовать [подготовку репозитория](../../test/air-visual/README.md) на ревизии a49dac8. Исходники src с этой ревизии совпали с исходниками установленной рабочей копии ui. Создать рядом с airlocal ссылку ui на этот подготовленный клон и путь air2/node_modules к его playgrounds/vue/node_modules. В рабочем окружении использованы Node 24.22.3, Vue 3.5.48, B24 UI 3.2.0, Vite 8.4.5, playwright-core 1.56.1, Chromium 156 в /usr/bin/chromium, Linux, DPR 1. Для запуска нужны Bash и flock.
2. Сохранить блоки ниже в series7 по заголовкам. Для каталогов 1–5 взять общие файлы из 1 (кроме check.mjs), добавить ссылки node_modules на ../../air2/node_modules и skills на ../../airlocal/skills. Для проверки взять блоки v0/App.vue и последующие из [1](1.md), [2](2.md), [3](3.md), [4](4.md), [5](5.md) в соответствующие каталоги. Для исходной версии 3 убрать as const у массива formats, восстановить в трёх его записях ключи img, pdf, doc и заменить `:name="key"` на привязку конкатенации строкового префикса файловых иконок и key. Префикс состоит из `i-bx24-` и `file-type-`. SHA-256 в данных относится к исходным байтам с переводом строки в конце.
3. Внутри каталога экрана скопировать выбранный App.vue в src/App.vue, выполнить `bash ../build.sh v0`, затем `node check.mjs v0` и `node ../audit.mjs v0`. Повторить для последующих версий, меняя имя версии. ВАЖНО — build.sh копирует src/App.vue поверх файла версии, запускать только на отдельной копии. Воспроизведение промежуточных дефектов может остановить check.mjs. Независимый audit.mjs запускать и в этом случае. Для просмотра в браузере запрещены внешние запросы, файлы раздаются из каталога сборки перехватчиком Playwright. Скрипты сами сохраняют PNG.
4. После сборки из series7 выполнить `bash types.sh`. Для проверки только итогов оставить в копии каталога последние версии и удалить из списка проверки старые файлы в verify/src либо запустить на свежей копии. Первая версия предупреждения содержит известную ошибку типов. Проект использует типы библиотеки из подготовленного Nuxt, браузерная сборка работает через Vue и Vite.
5. В audit.json по каждому размеру проверить два значения actions, keyboard, overflow, errors и labels. Оценить также снимки вручную. Для S7-01 covered относится к открытому меню поверх формы. Закрытие меню проверено отдельно. В S7-02 проверяется значение масштаба, доступные имена кнопок и изменение реальной ширины листа. В S7-04 кнопки на телефоне проверяются после прокрутки.

Скрипты действий сессий и независимый контроль разделены. Числа были зафиксированы до генерации. Селекторы для замеров адаптированы к полученным компонентам, лист измерен по видимой области прокрутки. После тайм-аутов на загруженном стенде увеличено ожидание загрузки и прокрутки, неполные замеры повторены на тех же сборках. Ограничение ожидания не входит в оценку сходства.


## locked.json

```json
[
[[27,0,277,10],[27,119,610,40],[27,399,200,40],[220,276,89,128]],
[[44,12,102,15],[44,43,456,483],[511,43,183,387],[441,541,52,14]],
[[49,104,165,14],[49,205,245,77],[49,366,436,117],[49,527,91,31]],
[[24,19,175,17],[24,97,738,260],[44,381,299,46],[682,398,50,13]],
[[0,0,347,79],[18,90,310,33],[131,168,95,77],[109,258,140,14]]
]
```

## criteria

```text
CSS pixels, visible edges. 1 steps text union, name input outer, length input outer, menu; 2 title text, paper, right action block through sign, zoom; 3 steps text union, source cards union, recent cards union, next; 4 heading text, risk block, primary button, cancel text; 5 header through divider, tab strip, illustration, empty message text. Range text, clip viewport. Same native and 390 actions per a49dac8 stage-7. 1 days to hours with 5 and toggle retaining draft; 2 plus then minus back to 120; 3 second recent then continue; 4 cancel reopen then preserve, single event; 5 details then similar. 4 also 320. Redacted paper and preview contents ignored.
```

## freeze

```text
1ce1a10c21bca26953c060073e45ccad85456537152ae079014baafd8be5e4e4  locked.json
30ed67a6603d8b1009f55c9289a06369c127d3bbdb23975703db9e50d8d10725  criteria
Wed Dec 30 08:47:50 UTC 2026
```

## page.mjs

```js
import {chromium} from '../airlocal/node_modules/playwright-core/index.mjs'
import {readFile} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'
export async function run(v,cb){
 const [w,h]=[[650,525],[695,582],[814,577],[786,450],[347,286]][Number(process.cwd().split('/').pop())-1]
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']})
 try{for(const [width,height] of [[w,h],[390,844],...(w===786?[[320,844]]:[])]) {
 const p=await browser.newPage({viewport:{width,height},isMobile:height===844,hasTouch:height===844,locale:'ru-RU',reducedMotion:'reduce'})
 p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(60000)
 const root=resolve(v,'dist')
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message.slice(0,150)))
 await p.route('**/*',async r=>{const u=new URL(r.request().url()),f=resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(u.origin!=='http://127.0.0.1'||!f.startsWith(root+sep)||r.request().method()!=='GET')return r.abort()
 try{await r.fulfill({body:await readFile(f),contentType:({'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.woff2':'font/woff2'})[extname(f)]||'application/octet-stream'})}catch{await r.abort()}})
 await p.goto('http://127.0.0.1/')
 await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(650)
 await p.screenshot({path:v+'/'+width+'.png'})
 console.log(width,errors,await p.evaluate(()=>[document.body.innerText.slice(0,38),document.documentElement.scrollWidth]))
 await cb(p,width,height===844,errors)
 await p.close()
 }}finally{await browser.close()}
}
if(import.meta.main)await run(process.argv[2],async()=>{})
```

## build.sh

```sh
set -eu
v=$1
mkdir -p "$v"
cp src/App.vue "$v/App.vue"
exec 8>../build.lock
flock 8
node_modules/.bin/vite build --outDir "$v/dist" >"$v/build.log" 2>&1 || { tail -12 "$v/build.log";exit 1; }
echo built
```

## types.sh

```sh
set -eu
mkdir -p verify/src
cp 1/{tsconfig.nuxt.json,components.d.ts,env.d.ts} verify
[ -e verify/node_modules ] || ln -s ../../air2/node_modules verify/node_modules
for f in [1-5]/v?/App.vue; do cp "$f" verify/src/Case${f:0:1}${f:2:2}.vue;done
cd verify
node_modules/.bin/vue-tsc --noEmit --project tsconfig.nuxt.json
```

## audit.mjs

```js
import {run} from './page.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {measureLabel,scanPage} from '../airlocal/skills/b24-ui-design-review/scripts/scan.mjs'
const index=Number(process.cwd().split('/').pop())
const target=JSON.parse(readFileSync('../locked.json'))[index-1]
const v=process.argv[2]
const report=[]
await run(v,async(p,w,m,errors)=>{
const rec={w,errors,labels:[],actions:[]}
report.push(rec)
const text=t=>p.getByText(t,{exact:true}).first()
const q=s=>p.locator(s).first()
const click=async l=>{await (m?l.tap():l.click());await p.waitForTimeout(240)}
const label=async(id,loc,str)=>{
 try{await loc.scrollIntoViewIfNeeded({timeout:10000});await p.waitForTimeout(220);rec.labels.push(await measureLabel(loc,id,str))}catch{rec.labels.push({id,status:'unknown'})}
}
const geom=async(...specs)=>{
 const actual=await p.evaluate(ss=>ss.map(s=>{
 const [sel,mode]=s.split('|')
 const nodes=[...document.querySelectorAll(sel)].filter(el=>el.checkVisibility()&&el.getClientRects().length)
 const boxes=nodes.flatMap(el=>{
 if(!mode)return [el.getBoundingClientRect()]
 const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
 const rs=[]
 while(walk.nextNode()){
 const t=walk.currentNode
 if(!t.textContent.trim()||(mode!=='text'&&!t.textContent.includes(mode)))continue
 const r=document.createRange()
 r.selectNodeContents(t)
 rs.push(...r.getClientRects())
 }
 return rs
 }).filter(r=>r.width&&r.height)
 if(!boxes.length)return null
 const x=Math.max(0,Math.round(Math.min(...boxes.map(r=>r.left))))
 const y=Math.max(0,Math.round(Math.min(...boxes.map(r=>r.top))))
 return [x,y,Math.min(innerWidth,Math.round(Math.max(...boxes.map(r=>r.right))))-x,Math.min(innerHeight,Math.round(Math.max(...boxes.map(r=>r.bottom))))-y]
 }),specs)
 if(!m)rec.boxes=actual
 const edges=([x,y,w,h])=>[x,y,x+w,y+h]
 if(!m)rec.delta=actual.map((a,i)=>a?Math.max(...edges(a).map((k,j)=>Math.abs(k-edges(target[i])[j]))):null)
}
const act=async fn=>{try{rec.actions.push(await fn()===true)}catch(e){rec.actions.push(false);rec.error=e.message.split('\n')[0]}}
const setup=async()=>{
 const scan=await scanPage(p,v,'scan'+w)
 rec.findings=scan.frames.flatMap(f=>f.findings.map(i=>i.reason))
 rec.partial=scan.incomplete||false
 rec.overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
}
try{
await setup()
await (await import('./case'+index+'.mjs')).default({p,w,m,rec,label,click,q,text,geom,act})
}catch(e){rec.fail=e.message.slice(0,130)}
console.log(JSON.stringify(rec))
writeFileSync(v+'/audit.json',JSON.stringify(report,null,2))
})
```

## case1.mjs

```js
export default async({p,rec,q,click,label,geom,act,text})=>{
await geom('ol li|text','#name','#duration','[role=menu]')
await label('hours',text('часов'),'часов')
const unit=q('.unit'),duration=q('#duration'),name=q('#name')
const old=await name.inputValue()
await act(async()=>{await click(text('часов'));return (await unit.innerText()).trim()==='часов'&&await duration.inputValue()==='5'})
await label('unit',unit,'часов')
const sw=q('[role=switch]')
await act(async()=>{await click(sw);return await sw.getAttribute('aria-checked')==='true'&&await name.inputValue()===old&&await duration.inputValue()==='5'})
await sw.focus();await p.keyboard.press('Space');await p.waitForTimeout(250);rec.keyboard=await sw.getAttribute('aria-checked')==='false'
}
```

## case2.mjs

```js
export default async({p,rec,q,click,label,geom,act})=>{
await geom('h1|text','.viewport','aside .card','.controls')
const plus=q('button[aria-label="Увеличить масштаб"]'),minus=q('button[aria-label="Уменьшить масштаб"]'),out=q('output')
const get=async()=>[(await q('article').boundingBox()).width,await out.innerText(),await q('h1').innerText()]
await label('scale',out,'120%')
const [x,y,z]=await get()
await act(async()=>{await click(plus);const [a,b,c]=await get();return a>x&&parseInt(b)>120&&z===c})
await act(async()=>{await click(minus);const [a,b,c]=await get();return Math.abs(x-a)<1&&b===y&&c===z})
await plus.focus();await p.keyboard.press('Enter');await p.waitForTimeout(300);rec.keyboard=parseInt(await out.innerText())>120
}
```

## case3.mjs

```js
export default async({p,rec,q,click,label,geom,act,text})=>{
await geom('ol li|text','.formats>*','.recent>button','footer button')
const choice=q('.recent>button:nth-child(2)'),next=q('footer button')
await label('help',text('Как подписать'),'Как подписать')
await label('more',q('.more'),'Показать ещё')
await label('next',next,'Продолжить')
await act(async()=>{await click(choice);return await choice.getAttribute('aria-pressed')==='true'&&await p.locator('.recent [aria-pressed=true]').count()===1})
await act(async()=>{await click(next);return (await q('.summary').innerText()).includes('№2')&&await q('h2').innerText()==='Подготовка'})
await p.keyboard.press('Escape');await p.waitForTimeout(260);rec.keyboard=await choice.evaluate(el=>el===document.activeElement&&el.getAttribute('aria-pressed')==='true')
}
```

## case4.mjs

```js
export default async({p,rec,q,click,label,geom,act,text})=>{
 await geom('[data-slot=title]|Уволить','[data-slot=risk]','[data-slot=footer] button:first-child','[data-slot=footer] button:last-child|Отмена')
 const btn=name=>p.getByRole('button',{name,exact:true})
 const primary='Сохранить интеграции и уволить',alt='Отключить интеграции и уволить'
 await label('details',btn('Подробнее'),'Подробнее')
 await label('keep',btn(primary),primary)
 await label('remove',btn(alt),alt)
 await label('cancel',btn('Отмена'),'Отмена')
 const reopen=btn('Открыть предупреждение')
 const status=()=>q('main [role=status]').innerText()
 await act(async()=>{await click(btn('Отмена'));await reopen.waitFor();return (await status()).includes('Изменений нет. Подтверждений: 0')})
 await act(async()=>{await click(reopen);await click(btn(primary));await reopen.waitFor();return (await status()).includes('Интеграции сохранены. Подтверждений: 1')})
 await reopen.focus();await p.keyboard.press('Enter');await btn(primary).waitFor()
 await p.keyboard.press('Escape');await reopen.waitFor();rec.keyboard=(await status()).includes('Подтверждений: 1')&&await reopen.evaluate(el=>el===document.activeElement)
}
```

## case5.mjs

```js
export default async({p,rec,q,click,label,geom,act})=>{
 await geom('article header','[role=tablist]','.empty svg','.empty p|text')
 const name=await q('h1').innerText()
 const id=await q('article').getAttribute('id')
 const tab=s=>p.getByRole('tab',{name:s,exact:true})
 const a=tab('Детали'),b=tab('Похожие потоки')
 await label('details',a,'Детали')
 await label('similar',b,'Похожие потоки')
 await act(async()=>{await click(a);return (await a.getAttribute('aria-selected'))==='true'&&(await q('.details h2').innerText()).replace(/\s+/g,' ')===name.replace(/\s+/g,' ')})
 await act(async()=>{await click(b);return (await b.getAttribute('aria-selected'))==='true'&&await q('.empty p').innerText()==='Нет похожих потоков'&&await q('article').getAttribute('id')===id&&await q('h1').innerText()===name})
 await b.focus(); await p.keyboard.press('ArrowLeft');await p.waitForTimeout(250)
 if(await a.getAttribute('aria-selected')!=='true')await p.keyboard.press('Enter')
 await p.waitForTimeout(300);rec.keyboard=await a.getAttribute('aria-selected')==='true'
}
```

## 1/vite.config.ts

```ts
import vue from '@vitejs/plugin-vue'
import ui from '@bxshefby/b24ui-nuxt/vite'
export default { plugins:[vue(),ui({colorModeInitialValue:'light'})],resolve:{dedupe:['vue','vue-router']},build:{minify:false}}
```

## 1/index.html

```html
<!doctype html><html lang="ru" class="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Air</title></head><body><div id="app" class="isolate" data-vaul-drawer-wrapper></div><script type="module" src="/src/main.ts"></script></body></html>
```

## 1/src/main.ts

```ts
import './base.css'
import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import ui from '@bxshefby/b24ui-nuxt/vue-plugin'
import App from './App.vue'
const router = createRouter({ history: createWebHistory(), routes: [{ path: '/', component: App }] })
createApp(App).use(router).use(ui).mount('#app')
```

## 1/src/base.css

```css
@import "tailwindcss" theme(static) source(none);
@import "@bxshefby/b24ui-nuxt";
@source "./";
@source "../node_modules/@bxshefby/b24ui-nuxt/dist";
body{margin:0;font-family:"Open Sans",Arial,sans-serif;color:#242930}
button{cursor:pointer}
```

## 1/env.d.ts

```ts
/// <reference types="vite/client" />
```

## 1/tsconfig.nuxt.json

```json
{"extends":"../../ui/tsconfig.json","compilerOptions":{"skipLibCheck":true,"noEmit":true},"include":["../../ui/.nuxt/nuxt.d.ts","../../ui/.nuxt/types/**/*.d.ts","src/**/*.vue","components.d.ts","env.d.ts"]}
```

## 1/package.json

```json
{"private":true,"type":"module"}
```

## 1/check.mjs

```js
import {run} from '../page.mjs'
import assert from 'node:assert/strict'
await run(process.argv[2],async(page,width,mobile,errors)=>{
  const tap = locator => mobile ? locator.tap() : locator.click()
  const get = s => page.locator(s)
  const toggle = page.getByRole('switch')
  console.log(await page.evaluate(()=>Array.from(document.querySelectorAll('input:not([type=checkbox]),textarea,.members,[role=menu],[role=switch],.unit')).map(el=>{const {x,y,width,height}=el.getBoundingClientRect();return [el.id||el.className.slice(0,10),x,y,width,height]})))
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  await tap(page.getByRole('menuitem',{name:'часов'}))
  assert.equal(await get('.unit').innerText(),'часов')
  assert.equal(await get('#duration').inputValue(),'5')
  await get('#name').fill('Проверка')
  await get('#description').fill('Черновик')
  await get('#duration').fill('12')
  await tap(toggle)
  assert.equal(await toggle.getAttribute('aria-checked'),'true')
  await tap(get('.unit'))
  await page.getByRole('menuitem',{name:'дней'}).waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('menu').waitFor({state:'hidden'})
  assert.equal(await get('.unit').innerText(),'часов')
  console.log('focus',await get('.unit').evaluate(el=>document.activeElement===el))
  await tap(toggle)
  assert.equal(await toggle.getAttribute('aria-checked'),'false')
  assert.equal(await get('#duration').inputValue(),'12')
  assert.equal(await get('#name').inputValue(),'Проверка')
  assert.equal(await get('#description').inputValue(),'Черновик')
  assert.deepEqual(errors,[])
  console.log('PASS',width)
})
```

## 2/check.mjs

```js
import {run} from '../page.mjs'
import assert from 'node:assert/strict'
await run(process.argv[2],async(page,width,mobile,errors)=>{
 const sheet=page.locator('article'), original=await sheet.elementHandle()
 const plus=page.getByRole('button',{name:'Увеличить масштаб'}),minus=page.getByRole('button',{name:'Уменьшить масштаб'})
 const size=async()=> (await sheet.boundingBox()).width
 const initial=await size()
 for(const sel of ['article','.viewport','table','.details','.card','.settings','.controls'])console.log(sel,await page.locator(sel).first().boundingBox())
 for(const keyboard of [false,true]) {
   for(const [button,value] of [[plus,130],[minus,120]]){
     if(keyboard)await button.press('Enter')
     else if(mobile)await button.tap()
     else await button.click()
     assert.equal(await page.locator('output').innerText(),value+'%')
     assert(Math.abs(await size()-initial*value/120)<.1)
     assert(await original.evaluate(el=>el===document.querySelector('article')))
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
   }
 }
 assert.deepEqual(errors,[])
 console.log('passed',width)
})
```

## 3/check.mjs

```js
import {run} from '../page.mjs'
import assert from 'node:assert/strict'
const v=process.argv[2]
await run(v,async(page,width,mobile,errors)=>{
  const second=page.getByRole('button',{name:/№2/})
  const next=page.getByRole('button',{name:/продолжить/i})
  console.log(await page.evaluate(()=>['header','section','.sheet','.next','.recent button'].map(selector=>{
    const e=document.querySelector(selector),r=e.getBoundingClientRect()
    return [selector,r.x,r.y,r.width,r.height,e.scrollWidth-e.clientWidth]
  })))
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  if (v==='v2') assert.ok(await next.evaluate(el=>{
    const label=el.querySelector('.caption'),r=label.getBoundingClientRect(),b=el.getBoundingClientRect()
    return label.scrollWidth<=label.clientWidth && r.left>=b.left && r.right<=b.right
  }))
  if(mobile) await second.tap()
  else await second.press('Space')
  assert.equal(await second.getAttribute('aria-pressed'),'true')
  assert.equal(await page.locator('[aria-pressed=true]').count(),1)
  await page.screenshot({path:v+'/'+width+'-selected.png'})
  if(mobile) await next.tap()
  else await next.press('Enter')
  await page.getByText(/Выбран документ №2/).waitFor()
  await page.screenshot({path:v+'/'+width+'-next.png'})
  if(mobile) await page.getByText('Назад').tap()
  else await page.keyboard.press('Escape')
  assert.equal(await second.getAttribute('aria-pressed'),'true')
  assert.ok(await second.evaluate(el=>document.activeElement===el))
  assert.deepEqual(errors,[])
})
```

## 4/check.mjs

```js
import {run} from '../page.mjs'
import {measureLabel} from './skills/b24-ui-design-review/scripts/scan.mjs'
import assert from 'node:assert/strict'
await run(process.argv[2],async(page,width,mobile,errors)=>{
 const button=name=>page.getByRole('button',{name,exact:true})
 const click=async name=> mobile ? button(name).tap() : button(name).click()
 const show='Открыть предупреждение', keep='Сохранить интеграции и уволить', drop='Отключить интеграции и уволить'
 const status=async expected=>{
   await page.getByRole('status').waitFor()
   assert.ok((await page.getByRole('status').innerText()).includes(expected))
   console.log('focus',await page.evaluate(()=>document.activeElement.innerText.slice(0,28)))
 }
 console.log(await page.evaluate(()=>Array.from(document.querySelectorAll('[role=dialog],[data-slot=risk],[data-slot=header],[data-slot=footer],button')).map(n=>{let {x,y,width,height}=n.getBoundingClientRect();return [n.dataset.slot,...[x,y,width,height].map(Math.round)]})))
 for(const [id,name] of [['keep',keep],['drop',drop],['cancel','Отмена']]){
   await button(name).scrollIntoViewIfNeeded()
   console.log(id,(await measureLabel(button(name),id,name)).status)
 }
 await page.screenshot({path:process.argv[2]+'/actions'+width+'.png'})
 for(const name of ['Отмена','Закрыть','Escape']){
   if(name==='Escape') await page.keyboard.press('Escape')
   else await click(name)
   await status('Изменений нет. Подтверждений: 0')
   await click(show)
 }
 await click(keep)
 await status('Интеграции сохранены. Подтверждений: 1')
 await click(show)
 await click(drop)
 await status('Интеграции отключены. Подтверждений: 2')
 await button(show).press('Enter')
 await button(keep).press('Enter')
 await status('Интеграции сохранены. Подтверждений: 3')
 assert.deepEqual(errors,[])
})
```

## 5/check.mjs

```js
import {run} from '../page.mjs'
import {measureLabel} from './skills/b24-ui-design-review/scripts/scan.mjs'
import assert from 'node:assert/strict'
const v=process.argv[2]
await run(v,async(page,width,mobile,errors)=>{
 const entity=page.locator('article'), id=await entity.getAttribute('id'), title=await page.locator('h1').innerText()
 const panel=page.getByRole('tabpanel')
 const details=page.getByRole('tab',{name:'Детали'}), similar=page.getByRole('tab',{name:'Похожие потоки'})
 const verify=async(tab,text)=>{
   await panel.getByText(text,{exact:true}).waitFor()
   assert.equal(await tab.getAttribute('aria-selected'),'true')
   assert.equal(await entity.getAttribute('id'),id)
   assert.equal(await page.locator('h1').innerText(),title)
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
 }
 const empty='Нет похожих потоков'
 await verify(similar,empty)
 console.log(await measureLabel(details,'details','Детали'),await measureLabel(similar,'similar','Похожие потоки'))
 for (let loc of [details,similar,page.locator('header'),page.locator('.empty svg'),page.locator('.empty p')]) console.log(await loc.boundingBox())
 const click=tab=>mobile?tab.tap():tab.click()
 await click(details)
 await verify(details,title)
 await page.screenshot({path:v+'/'+width+'-details.png'})
 await click(similar)
 await verify(similar,empty)
 await similar.press('ArrowLeft')
 await verify(details,title)
 await details.press('ArrowRight')
 await verify(similar,empty)
 assert.deepEqual(errors,[])
 console.log('PASS',width)
})
```
