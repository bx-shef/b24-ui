# Повторение проверки

[Отчёт](README.md) · [Код этапа 9](../air-stage-9/README.md) · [Стенд](../air-stage-5/checks.md)

Воспроизведение только на доверенных локальных примерах. Возьмите исходные файлы из отчётов этапов 2 и 5. Для C1 примените первый diff к первой версии этапа 5, для C примените оба последовательно. Для каждой серии используйте каталог cases вне results. Положите скрипт ниже вместо results/series.mjs на стенде этапа 5. Путь запуска и CHROME_PATH указаны в его инструкции. В JSON добавлены длительность в мс и audit с проверкой inspect из air-preview/render.mjs. Время включает сборку, запуск Chromium, проверку и снимки до записи JSON.

## initial → assisted

```diff
--- a/Call.vue
+++ b/Call.vue
@@ -69,0 +70,3 @@
+@media(min-width:680px){.criteria{margin-top:31px}}
+.report nav button:first-child{padding-inline:2px;font-size:12px}
+@media(max-width:679px){.report nav button:first-child{width:115px}}
--- a/Catalog.vue
+++ b/Catalog.vue
@@ -64,0 +65,2 @@
+.catalog footer button{padding-inline:6px;gap:4px;flex-shrink:0}.catalog footer button span{font-size:13px}
+@media(max-width:600px){.catalog footer{display:flex;flex-direction:column-reverse;justify-content:center;min-height:98px}.catalog footer button{width:210px;height:44px}}
--- a/Offices.vue
+++ b/Offices.vue
@@ -66,0 +67,2 @@
+@media(min-width:860px){.office-art{transform:translate(-4px,33px)}.office-root [data-slot=message] button{margin-top:71px}}
+.office-root [data-slot=message] button{padding-inline:10px;gap:4px}
```

## assisted → second

```diff
--- a/Catalog.vue
+++ b/Catalog.vue
@@ -66,0 +67 @@
+.catalog footer button span{font:600 12px Arial,sans-serif!important;letter-spacing:normal!important;flex:none!important;overflow:visible!important}.catalog footer button{padding-inline:3px!important;gap:3px!important}
--- a/Offices.vue
+++ b/Offices.vue
@@ -67 +67 @@
-@media(min-width:860px){.office-art{transform:translate(-4px,33px)}.office-root [data-slot=message] button{margin-top:71px}}
+@media(min-width:860px){.office-art{transform:translate(-4px,15px)}.office-root [data-slot=message] button{margin-top:71px}}
```

## Пять экранов

```js
function inspect() {
  const issues = [];
  if (document.documentElement.scrollWidth > innerWidth + 1)
    issues.push("horizontal overflow");
  const controls = document.querySelectorAll("button,a[href],input:not([type=hidden]),select,textarea,[role=button]");
  for (const el of Array.from(controls).slice(0, 80)) {
    if (el.closest('[inert],[aria-hidden=true]') || el.matches(":disabled")) continue;
    const r = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    if (r.width < 8 || r.height < 8 || style.visibility !== "visible" || style.pointerEvents === "none") continue;
    const label = (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().slice(0,60);
    for (const [u,v] of [[.5,.5],[.15,.5],[.85,.5],[.5,.25],[.5,.75]]) {
      const x = r.left + r.width*u, y = r.top + r.height*v;
      if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
      const top = document.elementFromPoint(x,y);
      if (!top || el.contains(top) || top.contains(el)) continue;
      const t = top.getBoundingClientRect();
      const dx = Math.round(Math.min(t.right,r.right)-Math.max(t.left,r.left));
      const dy = Math.round(Math.min(t.bottom,r.bottom)-Math.max(t.top,r.top));
      issues.push(label+" covered by "+top.tagName+" at "+Math.round(x)+","+Math.round(y)+" overlap "+dx+"x"+dy+" px");
      break;
    }
    if (issues.length >= 8) break;
  }
  if (!document.body.innerText.trim() && !controls.length && !document.querySelector("svg,img,canvas"))
    issues.push("empty render");
  return issues;
}
const audit={},started=performance.now()
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { chromium } from 'playwright-core'
import { bundle } from '../build.mjs'

const local=true
const sizes=[[1425,891],[996,561],[1329,936],[465,227],[703,928]]
const dir=process.argv[2]
const metrics={}
const hitTests={}
const passed=[]
const failed=[]
const specs=[
 ['.air-catalog','.catalog article','.catalog button[aria-label="Поиск"]','.catalog footer button'],
 ['.office','.office-root [data-slot=message] .shrink-0','.office-art svg','.office-root [data-slot=message] button'],
 ['.rules','.automation','.rule','.rules [data-slot=footer]','.rules [data-slot=footer] button'],
 ['.deletion','.deletion [data-slot=footer] button:first-child','.deletion [data-slot=footer] button:last-child'],
 ['.report nav button','#score .bg-white','#block0','#block1']
]
const assertVisible=async x=>x.first().waitFor({state:'visible'})
const origin = 'http://air.test'
const types = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webp': 'image/webp'
}

async function settle(page) {
  await page.waitForSelector('html[data-vue-ready="true"]', { state: 'attached' })
  // Keep the polled predicate synchronous. A Promise is truthy even before its result.
  await page.locator('[data-air-pending]').first().waitFor({ state: 'detached' })
  await page.evaluate(() => document.fonts.ready.then(() => true))
  await page.waitForFunction(() => {
    if (document.querySelector('[data-air-pending]') || document.fonts.status !== 'loaded') return false
    return !document.getAnimations().some(a => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming().endTime))
  })
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
}

// Record fonts actually used for visible glyphs, including system fallbacks.
async function renderedFonts(page) {
  const session = await page.context().newCDPSession(page)
  try {
    await session.send('DOM.enable')
    await session.send('CSS.enable')
    const { root } = await session.send('DOM.getDocument')
    const { nodeIds } = await session.send('DOM.querySelectorAll', {
      nodeId: root.nodeId,
      selector: 'h1,h2,h3,p,output,button,button span,label,[role="dialog"] [data-slot="title"]'
    })
    const names = new Set()
    for (const nodeId of nodeIds.slice(0, 40)) {
      const { fonts } = await session.send('CSS.getPlatformFontsForNode', { nodeId })
      for (const font of fonts) names.add(font.familyName)
    }
    return [...names].sort()
  } finally {
    await session.detach()
  }
}

async function capture(page, viewport, file) {
  await settle(page)
  assert.equal(await page.locator('[data-air-pending]').count(), 0)
  const metrics = await page.evaluate(() => {
    const box = document.getElementById('app').getBoundingClientRect()
    return {
      viewport: [innerWidth, innerHeight],
      root: [box.x, box.y, box.width, box.height],
      dpr: devicePixelRatio,
      touch: navigator.maxTouchPoints > 0,
      scrollWidth: document.documentElement.scrollWidth,
      fontFamily: getComputedStyle(document.body).fontFamily,
      fonts: document.fonts.status,
      failedFonts: [...document.fonts].filter(f => f.status === 'error').length
    }
  })
  metrics.sampledFonts = await renderedFonts(page)
  if (!local) assert(metrics.sampledFonts.length, 'No text rendered')
  const png = await page.screenshot({ path: file, animations: 'disabled', scale: 'css' })
  metrics.png = [png.readUInt32BE(16), png.readUInt32BE(20)]
  const size = [viewport.width, viewport.height]
  assert.deepEqual(metrics.viewport, size)
  assert.deepEqual(metrics.png, size)
  assert.deepEqual(metrics.root.slice(0, 3), [0, 0, viewport.width])
  assert(metrics.root[3] >= viewport.height)
  assert.equal(metrics.scrollWidth, viewport.width, 'Horizontal overflow')
  assert.equal(metrics.dpr, 1)
  assert.equal(metrics.fonts, 'loaded')
  assert.equal(metrics.failedFonts, 0)
  return metrics
}

async function run(browser, assets, dir, mobile, i) {
  const [width,height]=sizes[i-1]
  const id=i+(mobile?"m":"")
  const name = mobile ? 'phone' : 'desktop'
  const viewport = mobile ? { width: 390, height: 844 } : { width, height }
  const context = await browser.newContext({
    viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, locale: 'ru-RU',
    serviceWorkers: 'block', reducedMotion: 'reduce', colorScheme: 'light'
  })
  const errors = []
  try {
    await context.route('**/*', (route) => {
      const req = route.request()
      const url = new URL(req.url())
      const path = url.pathname === '/' ? '/index.html' : url.pathname
      if (req.method() !== 'GET' || url.origin !== origin || !assets.has(path)) {
        errors.push('Blocked request')
        return route.abort()
      }
      return route.fulfill({
        body: assets.get(path),
        contentType: types[extname(path)] || 'application/octet-stream',
        headers: { 'Content-Security-Policy': 'default-src \'self\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data:; font-src \'self\' data:; connect-src \'none\'; form-action \'none\'; object-src \'none\'; frame-src \'none\'' }
      })
    })
    const page = await context.newPage()
    page.setDefaultTimeout(10000)
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    const shots = {}
    const screenshot = async (state) => {
      const file=id+'.png'
      shots[file] = await capture(page, viewport, join(dir, file))
      assert.equal(shots[file].touch, mobile)
    }
    await page.addInitScript(id=>{ window.__air=id },i)
    await page.goto(origin)
    await settle(page)
    await screenshot('local')
    const t=performance.now(); const issues=await page.evaluate(inspect); audit[id]={issues,ms:performance.now()-t}
    const targets=[
      ['.catalog header button','.catalog footer button'],
      ['.office [data-slot=close]','.office-root [data-slot=message] button'],
      ['.edit-title input','.edit-title>button','.automation button','.rules [data-slot=footer] button'],
      ['.deletion [data-slot=close]','.deletion [data-slot=footer] button'],
      ['.report nav button:first-child','#block0 button','#block1 button']
    ]
    hitTests[id]=await page.evaluate(selectors=>selectors.flatMap(sel=>{
      const nodes=Array.from(document.querySelectorAll(sel))
      if(!nodes.length)return [{sel,missing:true}]
      return nodes.map(n=>{
        const r=n.getBoundingClientRect()
        const center=n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        const fits=r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight
        const clips=[...n.querySelectorAll('span')].some(x=>x.clientWidth>0&&x.scrollWidth>x.clientWidth+1)
        return {sel,center,fits,clips}
      })
    }),targets[i-1])
    const p=page
    p.setDefaultTimeout(3000)
    const l=s=>p.locator(s).first()
 const b=name=>p.getByRole('button',{name,exact:true}).first()
 const act=async x=>mobile?x.tap():x.click()
 const check=async (name,fn)=>{try{await fn();passed.push([id,name])}catch(e){failed.push([id,name,e.message.slice(0,110)])}}
 metrics[id]=await p.evaluate(s=>s.map(x=>{
 let e=document.querySelector(x);if(!e)return null
 let {x:a,y:b,width:w,height:h}=e.getBoundingClientRect()
 return [a,b,w,h].map(Math.round)
 }),specs[i-1])
 console.log(id,metrics[id].map(x=>x?.join(',')).join(' / '))
 if(i===1)await check('search',async()=>{
  await act(b('Поиск'));const input=p.getByRole('textbox')
  await assertVisible(input);assert(await input.evaluate(x=>x===document.activeElement))
  await input.fill('xyz');await assertVisible(p.getByText('Ничего не найдено'))
  await input.fill('');await act(b('Назад'));await assertVisible(b('Поиск'))
  assert(await b('Поиск').evaluate(x=>x===document.activeElement))
 })
 if(i===2){
  await check('create',async()=>{await act(b('Создать офис'));await assertVisible(p.getByText('Новый офис · Черновик'));assert.equal(await p.getByRole('status').filter({hasText:'Черновик'}).count(),1)})
  await p.reload();await p.waitForTimeout(800)
  await check('close',async()=>{await act(l('[data-slot=close]'));await l('.office').waitFor({state:'hidden'});assert.equal(await p.getByText('Новый офис · Черновик').count(),0)})
 }
 if(i===3)await check('title',async()=>{
  const field=p.getByLabel('Название',{exact:true})
  await field.fill('Проверка');await act(b('Подтвердить'))
  const panel=l('.rules [data-slot=body]')
  assert(await panel.evaluate(x=>{x.scrollTop=600;return x.scrollTop>0}))
  for(const el of [b('Проверка'),b('Сохранить')])assert(await el.evaluate(x=>{let r=x.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}))
  await act(b('Проверка'));await field.fill('Другое');await act(b('Отменить ввод'));await assertVisible(b('Проверка'));assert.equal(await p.locator('.rule').count(),6)
 })
 if(i===4)for(const mode of ['Отмена','close','Escape','Да, удалить'])await check(mode,async()=>{
  if(mode==='Escape')await p.keyboard.press('Escape')
  else await act(mode==='close'?l('[data-slot=close]'):b(mode))
  const removed=mode==='Да, удалить'
  await assertVisible(p.getByText(removed?'Интеграций 0 · Вебхуков 0 · Удалений 1':'Интеграций 1 · Вебхуков 2 · Удалений 0'))
  if(!removed){await p.waitForTimeout(400);await act(b('Удалить'));await p.waitForTimeout(450)}
 })
 if(i===5)await check('toggle',async()=>{
  const a=l('#block0 button'),c=l('#block1 button')
  for(const el of [a,c,a])await act(el)
  assert.equal(await a.getAttribute('aria-expanded'),'false');assert.equal(await c.getAttribute('aria-expanded'),'true')
  await assertVisible(p.getByText('Заказчик',{exact:false}));await act(c)
  assert.equal(await c.getAttribute('aria-expanded'),'false')
  assert((await l('nav button').innerText()).includes('0:00'))
  assert((await a.boundingBox()).y<(await c.boundingBox()).y)
 })

    if(errors.length) failed.push([id,errors])
    return {id,shots}
  }finally{await context.close()}
}
const assets=await bundle(true)
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND']
})
try {
  const report = { chromium: browser.version(), local, runs: [] }

  for (const mobile of [false,true]) for (let i=1;i<=5;i++){
    const result=await run(browser,assets,dir,mobile,i)
    report.runs.push(result)
  }
  console.log(passed.length,failed)
  await writeFile(join(dir,'report.json'),JSON.stringify({...report,audit,ms:performance.now()-started,metrics,passed,failed,hitTests},null,2))
  if(failed.length)process.exitCode=1
} finally {await browser.close()}
```

## Два задания на редактирование

Рядом с восстановленным каталогом fork создайте exp10/task с зависимостями air-preview из npm ci, файлами Buttons.vue и index.html оттуда же, src/main.ts, src/base.css и копией examples/b24ui_vue/feedback/Overlap.vue в корне task. Запустите скрипт командой node trial.mjs в task. Нужен Chromium по пути в коде. Используйте пустой каталог, скрипт перезаписывает src/App.vue. Вызов inspect здесь означает разбор Vue. Функция check соответствует проверке DOM в render.mjs.

```js
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import vue from '@vitejs/plugin-vue'
import ui from '@bxshefby/b24ui-nuxt/vite'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {inspect,patch} from '../../fork/air-preview/target.mjs'
import assert from 'node:assert/strict'
const buttons=read('Buttons.vue','utf8'),ux=read('Overlap.vue','utf8')
const label='Сохранить контакты'
const expected=buttons.replace(/label="Сохранить"(?=.*Контакты)/,'label="'+label+'"')
const css=[
  ux.replace('position: absolute; left: 0;', 'position: static;'),
  ux.replace('position: absolute; left: 0;', '').replace('position: relative','flex-wrap: wrap'),
  ux.replace('position: absolute; left: 0;', 'position: static;').replace('position: relative','flex-wrap: wrap')
]
const server=await createServer({configFile:false,envDir:false,publicDir:false,logLevel:'error',plugins:[vue(),ui({dts:false,colorModeInitialValue:'light'})],server:{fs:{allow:[process.cwd(),process.cwd()+'/../../fork/air-preview/node_modules']},host:'127.0.0.1',strictPort:true,port:5210}})
await server.listen()
const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
const rows=[]
const save=code=>write('src/App.vue',code)
const stamp=()=>performance.now()
const elapsed=t=>Math.round(stamp()-t)
const errors=[]
try{
for(const width of [1280,390]){
const page=await browser.newPage({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390})
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))});page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(60000)
const button=name=>page.getByRole('button',{name,exact:true})
const act=locator=>width===390?locator.tap():locator.click()
const shot=name=>page.screenshot({path:width+'-'+name+'.png'})
const reset=async code=>{
 await page.goto('about:blank')
 save(code)
 await page.waitForTimeout(450)
 await page.goto('http://127.0.0.1:5210')
 await page.locator('html[data-ready=yes]').waitFor({state:'attached'})
 await page.evaluate(()=>document.fonts.ready)
}
for (const n of [0,1,2]){
 const mode=['plain','skills','fork'][n]
 await reset(ux)
 const before=await page.evaluate(check)
 assert.ok(before.some(i=>i.includes('covered by SPAN')))
 if(n===0) await shot('before')
 let start=stamp()
 save(css[n])
 await page.waitForFunction(()=>{const b=document.querySelector('button'),r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})
 const uxMs=elapsed(start)
 assert.deepEqual(await page.evaluate(check),[])
 await act(button('Сохранить'))
 await page.getByText('Сохранено',{exact:true}).waitFor()
 await shot(mode+'-ux')
 await reset(n===2?inspect(buttons).preview:buttons)
 await page.locator('input').fill('Ромашка')
 await act(button('Сохранить').first())
 const result=page.locator('output')
 assert.equal(await result.innerText(),'Реквизиты · Ромашка')
 const id=await button('Сохранить').nth(1).getAttribute('data-air-id')
 const propose=src=>{
   if(n===0)return src.replace(/label="Сохранить"(?=.*Контакты)/,'label="'+label+'"')
   if(n===1){
     const lines=src.split('\n')
     const matches=lines.filter(l=>l.includes('label="Сохранить"')&&l.includes('Контакты'))
     if(matches.length!==1)throw Error('ambiguous')
     return src.replace(matches[0],matches[0].replace('Сохранить',label))
   }
   return patch(src,id,label)
 }
 const changed=buttons+'\n<!-- manual -->'
 let stale='would apply'
 try{propose(changed)}catch{stale='rejected'}
 // For A and B discard the diff in memory. C also tested via UI at stage 9.
 const original=read('src/App.vue','utf8')
 assert.equal(propose(buttons),expected)
 assert.equal(read('src/App.vue','utf8'),original)
 start=stamp()
 const next=propose(buttons)
 save(n===2?inspect(next).preview:next)
 await button(label).waitFor()
 const editMs=elapsed(start)
 assert.equal(await page.locator('input').inputValue(),'Ромашка')
 assert.equal(await result.innerText(),'Реквизиты · Ромашка')
 await act(button(label))
 assert.equal(await result.innerText(),'Контакты · Ромашка')
 await shot(mode+'-edit')
 await act(button('Сохранить'))
 assert.equal(await result.innerText(),'Реквизиты · Ромашка')
 assert.deepEqual(await page.evaluate(check),[])
 rows.push({width,mode,before,uxMs,editMs,stale})
 console.log(rows.at(-1))
}
await page.close()
}
assert.deepEqual(errors,[])
write('test.json',JSON.stringify(rows,null,2))
}finally{await browser.close();await server.close()}
function check() {
  const issues = [];
  if (document.documentElement.scrollWidth > innerWidth + 1)
    issues.push("horizontal overflow");
  const controls = document.querySelectorAll("button,a[href],input:not([type=hidden]),select,textarea,[role=button]");
  for (const el of Array.from(controls).slice(0, 80)) {
    if (el.closest('[inert],[aria-hidden=true]') || el.matches(":disabled")) continue;
    const r = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    if (r.width < 8 || r.height < 8 || style.visibility !== "visible" || style.pointerEvents === "none") continue;
    const label = (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().slice(0,60);
    for (const [u,v] of [[.5,.5],[.15,.5],[.85,.5],[.5,.25],[.5,.75]]) {
      const x = r.left + r.width*u, y = r.top + r.height*v;
      if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
      const top = document.elementFromPoint(x,y);
      if (!top || el.contains(top) || top.contains(el)) continue;
      const t = top.getBoundingClientRect();
      const dx = Math.round(Math.min(t.right,r.right)-Math.max(t.left,r.left));
      const dy = Math.round(Math.min(t.bottom,r.bottom)-Math.max(t.top,r.top));
      issues.push(label+" covered by "+top.tagName+" at "+Math.round(x)+","+Math.round(y)+" overlap "+dx+"x"+dy+" px");
      break;
    }
    if (issues.length >= 8) break;
  }
  if (!document.body.innerText.trim() && !controls.length && !document.querySelector("svg,img,canvas"))
    issues.push("empty render");
  return issues;
}
```
