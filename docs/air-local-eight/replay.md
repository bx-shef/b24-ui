# Повтор UX-аудита

[Сравнение](README.md) · [Vue](dashboard-vue.md) · [Nuxt](dashboard.md) · [Замеры](metrics.md)

Node 24.22.3, Chromium 156, playwright-core 1.56.1, B24 UI 3.2.0. Только локальные сборки, демонстрационные записи и новые контексты браузера. Запросы из страницы за пределы её origin блокируются. Указатели мыши и эмуляция касаний в Chromium, без аппаратной клавиатуры телефона и системной экранной клавиатуры. Относительное время и системные шрифты могут менять пиксели.

## Подготовка

Рядом с копией библиотеки с этим отчётом под именем `airlocal` создать каталог `eight`. Следующие команды выполняются из него. Версия сканера в эксперименте соответствует `bbc3ada0e157102050731dc62842c9fd0f524e37`. В прогоне использованы готовые каталоги зависимостей тех же шаблонов. Для чистого повтора установить зависимости по lock-файлам.

```bash
set -eu
export NUXT_TELEMETRY_DISABLED=1
export CHROME_PATH=/usr/bin/chromium
D=../airlocal/docs/air-local-eight
npm install --no-save --prefix . playwright-core@1.56.1
mkdir -p changed
for p in dashboard-vue dashboard; do
  git clone "https://github.com/bx-shef/b24-ui-template-$p.git" "$p"
  if [ "$p" = dashboard ]; then
    rev=51309107544e689ada945e802d489d4d8d81759e
  else
    rev=dc8bff9271a85720a213e1437e0935a4b7dff096
  fi
  git -C "$p" checkout --detach "$rev"
  git -C "$p" worktree add --detach "../changed/$p" "$rev"
  sed -n '/^```diff$/,/^```$/p' "$D/$p.md" | sed '1d;$d' > "$p.patch"
  git -C "changed/$p" apply --check "../../$p.patch"
  git -C "changed/$p" apply "../../$p.patch"
  for copy in "$p" "changed/$p"; do
    (cd "$copy" && npm ci && npm run build && npm test)
    if [ "$copy" != dashboard ]; then (cd "$copy" && npm run typecheck); fi
  done
done
```

Исходный Nuxt собирается, но `npm run typecheck` в dashboard сообщил TS2339 в InboxList.vue. Для отдельного контрольного прогона применить к исходнику только последний фрагмент Nuxt-патча через `git -C dashboard apply --include=app/components/inbox/InboxList.vue ../dashboard.patch` и повторить проверку типов. Явный импорт formatInboxDate устранил ошибку. Исходная страница для замеров собрана до этой правки.

## Запуск

Запустить четыре процесса в отдельных терминалах из каталога eight.

```bash
(cd dashboard-vue && node node_modules/.bin/vite preview --host 127.0.0.1 --port 5071 --strictPort)
(cd dashboard && HOST=127.0.0.1 PORT=5072 node .output/server/index.mjs)
(cd changed/dashboard-vue && node node_modules/.bin/vite preview --host 127.0.0.1 --port 5073 --strictPort)
(cd changed/dashboard && HOST=127.0.0.1 PORT=5074 node .output/server/index.mjs)
```

Сохранить три блока ниже в одноимённые файлы в eight. При повторе verify.py пишет новую таблицу в текущий каталог.

```bash
set -e
for phase in before after; do
  node audit.mjs "$phase" actions
  node audit.mjs "$phase" matrix
done
node extra.mjs
python3 verify.py
```

В эксперименте отдельные страницы повторялись третьим аргументом list, form или panel. В исходном прогоне панель проверяли без вспомогательного списка clipped. Поле failure означает незавершённый сценарий. Итог определяют проверки verify.py и extra.mjs, одного завершения audit.mjs недостаточно.

- layout — насколько панель выступает за нижнюю границу main при открытом запросе cookie, в CSS-пикселях. overflow — выход страницы по ширине после закрытия запроса.
- row — меню первой строки. action — сброс, сохранение или фильтр. hits — попадание по элементу на 10%, 50% и 90% ширины по средней линии. bio — поле после прокрутки.
- scan.signals — первичные подозрения по кадрам, включая повторные наблюдения. label и icon — отдельные проверки подписи и иконки. unread — число ссылок со статусом в доступном имени.
- invalid — имя поля в фокусе и имя в хранилище после ошибки. saved — число событий submit на корректной попытке и сохранённый текст. restored — данные после перезагрузки.

## audit.mjs

```js
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {measureLabel,measureIcon,scanPage} from '../airlocal/skills/b24-ui-design-review/scripts/scan.mjs'
import assert from 'node:assert/strict'
const [phase,mode='actions',which='all']=process.argv.slice(2)
const after=phase==='after'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium'})
const dir=phase+'-'+mode
mkdirSync(dir,{recursive:true})
const tasks=[]
for(const theme of mode==='matrix'?['light','dark']:['light'])
for(const w of mode==='matrix'?[320,360,390,430,767,768,1024,1440]:[390,1280])
for(const k of ['list','form','panel'])if(which==='all'||which===k)tasks.push({theme,w,k})
async function test({theme,w,k}){
 const touch=w<768
 const h=w===320?640:touch?844:832
 const key=k+'-'+w+'-'+theme
 const r={k,w,h,theme,errors:[]}
 const p=await browser.newPage({viewport:{width:w,height:h},locale:'ru-RU',timezoneId:'Europe/Minsk',colorScheme:theme,isMobile:touch,hasTouch:touch,reducedMotion:'reduce',serviceWorkers:'block'})
 p.setDefaultTimeout(15000)
 const q=s=>p.locator(s).first(),role=(role,name)=>p.getByRole(role,{name,exact:true}).first()
 const wait=ms=>p.waitForTimeout(ms)
 const act=async l=>{await (touch?l.tap():l.click());await wait(240)}
 const box=async l=>l.evaluate(e=>{const b=e.getBoundingClientRect();return {x:Math.round(b.left),y:Math.round(b.top),width:Math.round(b.width),height:Math.round(b.height),hits:[.1,.5,.9].map(f=>e.contains(document.elementFromPoint(b.x+b.width*f,b.y+b.height/2)))}})
 const shot=async suffix=>p.screenshot({path:dir+'/'+key+suffix+'.png'})
 const port=(k==='form'?5072:5071)+(after?2:0)
 const origin='http://127.0.0.1:'+port
 p.on('pageerror',e=>r.errors.push(e.message.slice(0,100)))
 await p.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
 try{
 await p.goto(origin+(k==='list'?'/customers':k==='form'?'/settings':'/'),{timeout:30000,waitUntil:'domcontentloaded'})
 await q(k==='list'?'tbody tr':k==='form'?'textarea':'button[aria-label="Уведомления"]').waitFor()
 await p.evaluate(()=>document.fonts.ready);await wait(600)
 r.colors=await p.evaluate(()=>[document.documentElement.className,getComputedStyle(document.body).backgroundColor])
 const btn=role('button','Отклонить')
 r.layout=await p.evaluate(()=>Math.round(document.querySelector('main > div').getBoundingClientRect().bottom-document.querySelector('main').getBoundingClientRect().bottom))
 if(mode==='actions')await shot('-start')
 if(await btn.isVisible())await act(btn)
 const search=q('input[placeholder*="Найти"]'),save=q('button[form=settings]'),bio=q('textarea'),open=role('button','Уведомления')
 if(k==='list'){
 const a=q('button[aria-label^="Действия с клиентом"]')
 r.row=await box(a)
 if(mode==='actions')await shot('-row')
 await search.fill('nobody@invalid.test');await wait(300)
 }else if(k==='form'){
 await bio.fill('Проверка профиля')
 await bio.evaluate(e=>e.scrollIntoView({block:'end'}));await wait(280)
 }else{
 await act(open);await q('[role=dialog]').waitFor();await wait(320)
 }
 r.overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
 const reset=role('button','Сбросить фильтры'),filter=p.getByText(/Только непрочитанные/).first()
 const target=k==='list'?reset:k==='form'?save:filter
 r.action=await target.count()?await box(target):null
 if(k==='panel')r.unread=await p.locator('[role=dialog] a[aria-label*="Непрочитано"]').count()
 if(k==='form')r.bio=await box(bio)
 await shot('')
 if(mode==='actions'){
 const scan=await scanPage(p,dir,key)
 r.scan={frames:scan.frames.length,partial:scan.incomplete,signals:scan.frames.flatMap(f=>f.findings.map(a=>a.reason))}
 if(k==="panel")r.clipped=await p.evaluate(()=>Array.from(document.querySelectorAll("*")).filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).textOverflow==="ellipsis").map(e=>[!!e.closest("[role=dialog]"),e.innerText.slice(0,32)]))
 if(k==='list'){
 r.empty=(await q('main').innerText()).slice(-125)
 if(after){
 r.label=await measureLabel(reset,'reset','Сбросить фильтры')
 await act(reset);r.resetFocus=await search.evaluate(e=>document.activeElement===e)
 }else await search.fill('')
 await p.locator('tbody tr').nth(9).waitFor()
 await search.fill('client2@');await wait(350)
 const a=q('button[aria-label^="Действия с клиентом"]')
 await a.focus();await p.keyboard.press('Enter');await act(p.getByText('Карточка клиента',{exact:true}).first())
 await q('[role=dialog]').waitFor();r.card=(await q('[role=dialog]').innerText()).includes('client2@example.com')
 await p.keyboard.press('Escape');await wait(380);r.query=await search.inputValue()
 await search.fill('');await wait(300)
 await act(q('[aria-label="Статус подписки"]'))
 await act(p.getByText('Ошибка доставки',{exact:true}).last())
 if(after)await act(reset);else{await act(q('[aria-label="Статус подписки"]'));await act(p.getByText('Все',{exact:true}).last())}
 r.count=await p.locator('tbody tr').count()
 }else if(k==='form'){
 const name=q('input[name=name]')
 await name.fill('А');await act(save)
 await p.getByText('Введите минимум два символа').first().waitFor()
 if(after)await p.waitForFunction(()=>document.activeElement?.name==="name",null,{timeout:3000})
 r.invalid=await p.evaluate(()=>[document.activeElement.name,JSON.parse(localStorage.getItem('dashboard:profile')||'{}').name||null])
 await name.fill('Тест профиля')
 await bio.focus();await p.keyboard.press('Tab');r.next=await save.evaluate(e=>e===document.activeElement)
 await p.evaluate(()=>{window.submits=0;document.addEventListener('submit',()=>window.submits++,true)})
 r.label=await measureLabel(save,'save','Сохранить изменения')
 if(touch)await act(save);else{await save.focus();await p.keyboard.press('Enter');await wait(400)}
 r.saved=await p.evaluate(()=>[window.submits,JSON.parse(localStorage.getItem('dashboard:profile')||'{}').bio])
 await p.reload({timeout:30000});await wait(900)
 r.restored=[await name.inputValue(),await bio.inputValue()]
 }else{
 const close=role('button','Закрыть')
 r.icon=await measureIcon(close,'close')
 const rows=p.locator('[role=dialog] a[href="/inbox"]')
 r.total=await rows.count()
 if(after){
 await act(filter);r.filtered=await rows.count()
 await shot('-filter')
 }
 await p.keyboard.press('Escape');await wait(420)
 r.focus=await open.evaluate(e=>document.activeElement===e)
 await open.focus();await p.keyboard.press('Enter');await rows.first().waitFor()
 await act(rows.first());r.route=new URL(p.url()).pathname
 }
 }
 assert.equal(r.errors.length,0)
 }catch(e){r.failure=e.message.slice(0,210)}
 finally{writeFileSync(dir+'/'+key+'.json',JSON.stringify(r,null,2));console.log(key,r.failure||'ok',r.errors,r.colors);await p.close()}
}
try{while(tasks.length)await Promise.all(tasks.splice(0,2).map(test))}finally{await browser.close()}
```

## extra.mjs

```js
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium'})
try{
for(const w of [390,1280]){
 const origin='http://127.0.0.1:5073'
 const p=await b.newPage({viewport:{width:w,height:844},reducedMotion:'reduce'})
 await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort())
 const btn=name=>p.getByRole('button',{name,exact:true}).first()
 await p.goto(origin+'/customers')
 await btn('Отклонить').click()
 const search=p.locator('input[placeholder*="Найти"]').first()
 const rows=p.locator('tbody tr')
 await rows.nth(9).waitFor()
 const initial=await p.evaluate(()=>localStorage.getItem('dashboard-vue:clients'))
 assert.ok(initial)
 assert.equal(await p.locator('tbody [aria-checked=true]').count(),0)
 await p.locator('[aria-label="Статус подписки"]').first().click()
 await p.getByText('Ошибка доставки',{exact:true}).last().click()
 await search.fill('nobody@invalid.test')
 await btn('Сбросить фильтры').waitFor()
 assert.equal(await p.locator('table:visible').count(),0)
 await btn('Сбросить фильтры').focus()
 await p.keyboard.press('Enter')
 await rows.nth(9).waitFor()
 assert.equal(await search.inputValue(),'')
 assert.ok(await search.evaluate(e=>e===document.activeElement))
 assert.equal(await p.evaluate(()=>localStorage.getItem('dashboard-vue:clients')),initial)
 await p.evaluate(()=>localStorage.setItem('dashboard-vue:clients','[]'))
 await p.reload()
 await p.getByText('Клиентов пока нет').waitFor()
 assert.equal(await btn('Сбросить фильтры').count(),0)
 await p.goto(origin+'/')
 await btn('Уведомления').click()
 const filter=btn('Только непрочитанные')
 await filter.focus()
 await p.keyboard.press('Space')
 await p.getByText('4 из 5').waitFor()
 await p.keyboard.press('Enter')
 await p.getByText('5 из 5').waitFor()
 const panel=p.locator('[role=dialog]').first()
 await p.waitForTimeout(600)
 console.log(w,await panel.evaluate(el=>Array.from(el.querySelectorAll('a *')).filter(e=>e.clientWidth && [getComputedStyle(e).overflowX,getComputedStyle(e).overflowY].includes('hidden')&&(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)).slice(0,2).map(e=>[e.localName,e.dataset.slot,e.textContent.slice(0,18),e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight])))
 for(const width of [767,768]){
 await p.setViewportSize({width,height:844})
 await p.waitForTimeout(600)
 console.log(width,await panel.boundingBox())
 }
 await p.close()
 console.log('OK',w)
}
}finally{await b.close()}
```

## verify.py

```python
from pathlib import Path
import json
rows=[]
def hit(t):return bool(t and all(t['hits']))
for mode in ['actions','matrix']:
 for phase in ['before','after']:
  a=phase=='after'
  for k in ['list','form','panel']:
   group=[]
   for theme in (['light'] if mode=='actions' else ['light','dark']):
    for w in ([390,1280] if mode=='actions' else [320,360,390,430,767,768,1024,1440]):
     f=Path(phase+'-'+mode)/f'{k}-{w}-{theme}.json'
     if not f.exists():print('missing',f);continue
     d=json.loads(f.read_text())
     try:
      assert not d.get('failure') and not d['errors'] and d['overflow']==0 and d['colors'][0]==theme
      if a:
       assert hit(d['action']) and d['layout']==0
       if k=='form':assert hit(d['bio']) and d['bio']['y']+d['bio']['height']<=d['action']['y']
       if k=='list':assert hit(d['row'])
       if k=='panel':assert d['unread']==4
      if mode=='actions':
       if k=='form':
        assert d['saved']==[1,'Проверка профиля'] and d['restored']==['Тест профиля','Проверка профиля'] and d['invalid'][1]==None
        if a:assert d['next'] and d['invalid'][0]=='name' and d['label']['status']=='readable'
       if k=='list':
        assert d['card'] and d['query']=='client2@' and d['count']==10
        if a:assert d['resetFocus'] and d['label']['status']=='readable' and 'Нет данных' not in d['empty']
       if k=='panel':
        assert d['focus'] and d['route']=='/inbox' and d['total']==5 and d['icon']['status']=='visible'
        if a:assert d['filtered']==4
     except Exception as e:print('FAIL',f,d.get('failure'),str(e),d.get('errors'));continue
     rows.append(dict(mode=mode,phase=phase,**d));group.append(d)
   print(mode,phase,k,len(group),sum(hit(d.get('row') if k=='list' else d['action']) for d in group))
assert len(rows)==108
Path('metrics.md').write_text('# Измерения Chromium\n\n[Сравнение](README.md) · [Методика и поля](replay.md)\n\nОдна строка на состояние. Сначала 12 сценариев, затем 96 проверок размеров и тем.\n\n```jsonl\n'+'\n'.join(json.dumps(d,ensure_ascii=False) for d in rows)+'\n```\n')
```
