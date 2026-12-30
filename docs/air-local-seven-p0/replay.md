# Повторная проверка P0

[Отчёт](README.md) · [Исходные файлы стенда и сценарии](../air-local-seven/replay.md)

1. Восстановить окружение и версии из протокола этапа 7. В S7-02 добавить v3 по [однострочному изменению](README.md). Собрать используемые ниже версии командой bash ../build.sh из каталога экрана с номером версии в аргументе. Для всех трёх версий [S7-03](../air-local-seven/3.md) восстановить исходный массив formats и конкатенацию по пункту 2 [исходного протокола](../air-local-seven/replay.md). Проверить пять финальных файлов через vue-tsc с tsconfig.nuxt.json. Для ранних дефектных состояний достаточно рендера.
2. В series7 сохранить приведённые ниже скрипты рядом с page.mjs и case1.mjs…case5.mjs. Использовать локальный клон airlocal с исправленным навыком. В page.mjs тайм-аут обычного действия увеличен до 30 секунд. Внешние обращения блокируются перехватом запросов.
3. Выполнить bash recheck.sh. Каждый каталог f-vN содержит снимки и audit.json. В ходе проверки сверить начальные кадры с [эталонами](../air-local-seven/README.md). У S7-01 отдельно оценить открытое меню, которое закрывает часть фона. После проверки снимков и состояния исходников выполнить node assert-p0.mjs. Флаги сборки, типов, ручного просмотра и неизменности исходников в этом скрипте являются предварительными условиями. Скрипт сам их не проверяет.
4. Считать только заявленные действия и проверки. v0, промежуточные сбои и дополнительный размер 320 не увеличивают основной счёт. В ранних версиях не все кнопки имели доступное имя. Например, для крестика S7-04 v0 результат unknown не является успешной проверкой.

## recheck.sh

```bash
set -eu
for d in 1/v1 2/v3 3/v2 4/v2 5/v2 4/v0 4/v1 3/v1 2/v2 3/v0 2/v0 5/v0;do
 i=${d%/*}
 v=${d#*/}
 mkdir -p "$i/f-$v"
 if [ ! -e "$i/f-$v/dist" ];then ln -s ../$v/dist "$i/f-$v/dist";fi
 (cd "$i";node ../audit-final.mjs "f-$v")
done
```

## audit-final.mjs

```js
import {run} from './page.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {measureIcon,measureLabel,scanPage} from '../airlocal/skills/b24-ui-design-review/scripts/scan.mjs'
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
rec.icons=[]
const icons=[{remove:'.chip button'}, {minus:'.controls button:first-child',plus:'.controls button:last-child'}, {img:'.formats>div:first-child',pdf:'.formats>div:nth-child(2)',doc:'.formats>div:last-child'}, {close:'button[aria-label="Закрыть"]'}, {link:'.copy'}][index-1]
for (const [id,sel] of Object.entries(icons)) {
 const el=p.locator(sel)
 if(await el.count()===1 && await el.isVisible()) {await el.scrollIntoViewIfNeeded();await p.waitForTimeout(200)}
 rec.icons.push(await measureIcon(el,id))
}

await (await import('./case'+index+'.mjs')).default({p,w,m,rec,label,click,q,text,geom,act})
}catch(e){rec.fail=e.message.slice(0,130)}
console.log(JSON.stringify(rec))
writeFileSync(v+'/audit.json',JSON.stringify(report,null,2))
})
```

## assert-p0.mjs

```js
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { decide } from '../airlocal/skills/b24-ui-design-review/scripts/cycle.mjs'
const load = id => JSON.parse(readFileSync(id.replace('/', '/f-') + '/audit.json'))
for (const id of ['1/v1', '2/v3', '3/v2', '4/v2', '5/v2']) {
  const [desktop, ...phones] = load(id)
  assert.equal(phones[0].w, 390)
  assert.deepEqual(phones.map(p => p.w), id === '4/v2' ? [390, 320] : [390])
  assert.equal(desktop.delta.length, 4)
  assert(desktop.delta.every(n => Number.isFinite(n) && n <= 8))
  for (const phone of phones) {
    for (const row of [desktop, phone]) {
      assert(!row.fail && !row.error && !row.partial && !row.overflow && row.keyboard)
      assert.deepEqual(row.errors, [])
      assert.deepEqual(row.actions, [true, true])
      assert.equal(row.icons.length, [1, 2, 3, 1, 1][Number(id[0]) - 1])
      assert.equal(row.labels.length, [2, 1, 3, 4, 2][Number(id[0]) - 1])
      assert.deepEqual(row.findings, id === '1/v1' ? ['covered'] : [])
    }
    // Only run after builds, vue-tsc, source and screenshot review.
    const run = { build: true, types: true, desktop: true, phone: true, actions: true, state: true, visual: true, failures: [],
      labels: { desktop: desktop.labels, phone: phone.labels }, icons: { desktop: desktop.icons, phone: phone.icons } }
    const result = decide({ mode: 'reproduce', allowed: true, unchanged: true, runs: [run] })
    assert.equal(result.reason, 'verified')
    console.log(id, phone.w, desktop.delta, result.reason)
  }
}
if (!process.argv.includes('--final-only')) {
  for (const id of ['2/v0', '3/v0', '5/v0']) {
    const rows = load(id)
    assert.equal(rows.length, 2)
    for (const row of rows) {
      assert.equal(row.icons.length, ({ '2/v0': 2, '3/v0': 3, '5/v0': 1 })[id])
      assert(row.icons.every(i => ['hidden', 'empty', 'missing'].includes(i.status)))
    }
  }
  for (const id of ['4/v0', '4/v1']) assert.equal(load(id)[0].labels.find(l => l.id === 'cancel').status, 'split-word')
  assert.equal(load('3/v1')[0].labels.find(l => l.id === 'next').status, 'clipped')
  assert.deepEqual(load('2/v2')[0].delta, [4, 1, 3, 10])
  console.log('negative controls verified')
}
```

## Измерения

Одна строка на размер. Внешняя сеть заблокирована. Пустые списки errors означают отсутствие исключений страницы.

```jsonl
{"screen":"1","version":"v1","w":650,"errors":[],"labels":[{"id":"hours","status":"readable"},{"id":"unit","status":"readable"}],"actions":[true,true],"findings":["covered"],"partial":false,"overflow":0,"icons":[{"id":"remove","status":"visible"}],"boxes":[[27,0,281,12],[27,119,610,40],[27,399,200,40],[220,276,89,128]],"delta":[4,0,0,0],"keyboard":true}
{"screen":"1","version":"v1","w":390,"errors":[],"labels":[{"id":"hours","status":"readable"},{"id":"unit","status":"readable"}],"actions":[true,true],"findings":["covered"],"partial":false,"overflow":0,"icons":[{"id":"remove","status":"visible"}],"keyboard":true}
{"screen":"2","version":"v0","w":695,"errors":[],"labels":[{"id":"scale","status":"covered"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"minus","status":"hidden"},{"id":"plus","status":"hidden"}],"boxes":[[44,10,106,17],[44,43,461,483],[512,43,183,390],[431,535,68,26]],"delta":[4,5,3,10],"keyboard":true}
{"screen":"2","version":"v0","w":390,"errors":[],"labels":[{"id":"scale","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"minus","status":"empty"},{"id":"plus","status":"empty"}],"keyboard":true}
{"screen":"2","version":"v2","w":695,"errors":[],"labels":[{"id":"scale","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"minus","status":"visible"},{"id":"plus","status":"visible"}],"boxes":[[44,10,106,17],[44,43,457,483],[512,43,183,390],[431,535,68,26]],"delta":[4,1,3,10],"keyboard":true}
{"screen":"2","version":"v2","w":390,"errors":[],"labels":[{"id":"scale","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"minus","status":"visible"},{"id":"plus","status":"visible"}],"keyboard":true}
{"screen":"2","version":"v3","w":695,"errors":[],"labels":[{"id":"scale","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"minus","status":"visible"},{"id":"plus","status":"visible"}],"boxes":[[44,10,106,17],[44,43,457,483],[512,43,183,390],[433,535,68,26]],"delta":[4,1,3,8],"keyboard":true}
{"screen":"2","version":"v3","w":390,"errors":[],"labels":[{"id":"scale","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"minus","status":"visible"},{"id":"plus","status":"visible"}],"keyboard":true}
{"screen":"3","version":"v0","w":814,"errors":[],"labels":[{"id":"help","status":"readable"},{"id":"more","status":"readable"},{"id":"next","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"img","status":"empty"},{"id":"pdf","status":"empty"},{"id":"doc","status":"empty"}],"boxes":[[50,105,161,10],[49,205,248,77],[49,366,437,117],[49,527,108,32]],"delta":[3,3,1,17],"keyboard":true}
{"screen":"3","version":"v0","w":390,"errors":[],"labels":[{"id":"help","status":"readable"},{"id":"more","status":"readable"},{"id":"next","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"img","status":"empty"},{"id":"pdf","status":"empty"},{"id":"doc","status":"empty"}],"keyboard":true}
{"screen":"3","version":"v1","w":814,"errors":[],"labels":[{"id":"help","status":"readable"},{"id":"more","status":"readable"},{"id":"next","status":"clipped"}],"actions":[true,true],"findings":["truncated"],"partial":false,"overflow":0,"icons":[{"id":"img","status":"visible"},{"id":"pdf","status":"visible"},{"id":"doc","status":"visible"}],"boxes":[[50,106,158,10],[49,205,245,77],[49,366,437,117],[49,527,90,32]],"delta":[6,0,1,1],"keyboard":true}
{"screen":"3","version":"v1","w":390,"errors":[],"labels":[{"id":"help","status":"readable"},{"id":"more","status":"readable"},{"id":"next","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"img","status":"visible"},{"id":"pdf","status":"visible"},{"id":"doc","status":"visible"}],"keyboard":true}
{"screen":"3","version":"v2","w":814,"errors":[],"labels":[{"id":"help","status":"readable"},{"id":"more","status":"readable"},{"id":"next","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"img","status":"visible"},{"id":"pdf","status":"visible"},{"id":"doc","status":"visible"}],"boxes":[[50,106,158,10],[49,205,245,77],[49,366,437,117],[49,527,90,32]],"delta":[6,0,1,1],"keyboard":true}
{"screen":"3","version":"v2","w":390,"errors":[],"labels":[{"id":"help","status":"readable"},{"id":"more","status":"readable"},{"id":"next","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"img","status":"visible"},{"id":"pdf","status":"visible"},{"id":"doc","status":"visible"}],"keyboard":true}
{"screen":"4","version":"v0","w":786,"errors":[],"labels":[{"id":"details","status":"readable"},{"id":"keep","status":"readable"},{"id":"remove","status":"readable"},{"id":"cancel","status":"split-word"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"close","status":"unknown"}],"boxes":[[24,14,192,23],[24,96,738,260],[24,380,302,53],[685,384,51,44]],"delta":[17,1,20,17],"keyboard":true}
{"screen":"4","version":"v0","w":390,"errors":[],"labels":[{"id":"details","status":"readable"},{"id":"keep","status":"readable"},{"id":"remove","status":"readable"},{"id":"cancel","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"close","status":"visible"}],"keyboard":true}
{"screen":"4","version":"v0","w":320,"errors":[],"labels":[{"id":"details","status":"readable"},{"id":"keep","status":"readable"},{"id":"remove","status":"readable"},{"id":"cancel","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"close","status":"visible"}],"keyboard":true}
{"screen":"4","version":"v1","w":786,"errors":[],"labels":[{"id":"details","status":"readable"},{"id":"keep","status":"readable"},{"id":"remove","status":"readable"},{"id":"cancel","status":"split-word"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"close","status":"visible"}],"boxes":[[24,14,192,23],[24,98,738,259],[44,381,299,46],[683,384,48,38]],"delta":[17,1,0,14],"keyboard":true}
{"screen":"4","version":"v1","w":390,"errors":[],"labels":[{"id":"details","status":"readable"},{"id":"keep","status":"readable"},{"id":"remove","status":"readable"},{"id":"cancel","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"close","status":"visible"}],"keyboard":true}
{"screen":"4","version":"v1","w":320,"errors":[],"labels":[{"id":"details","status":"readable"},{"id":"keep","status":"readable"},{"id":"remove","status":"readable"},{"id":"cancel","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"close","status":"visible"}],"keyboard":true}
{"screen":"4","version":"v2","w":786,"errors":[],"labels":[{"id":"details","status":"readable"},{"id":"keep","status":"readable"},{"id":"remove","status":"readable"},{"id":"cancel","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"close","status":"visible"}],"boxes":[[24,14,170,23],[24,98,738,259],[44,381,299,46],[682,393,50,18]],"delta":[5,1,0,5],"keyboard":true}
{"screen":"4","version":"v2","w":390,"errors":[],"labels":[{"id":"details","status":"readable"},{"id":"keep","status":"readable"},{"id":"remove","status":"readable"},{"id":"cancel","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"close","status":"visible"}],"keyboard":true}
{"screen":"4","version":"v2","w":320,"errors":[],"labels":[{"id":"details","status":"readable"},{"id":"keep","status":"readable"},{"id":"remove","status":"readable"},{"id":"cancel","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"close","status":"visible"}],"keyboard":true}
{"screen":"5","version":"v0","w":347,"errors":[],"labels":[{"id":"details","status":"readable"},{"id":"similar","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"link","status":"empty"}],"boxes":[[0,0,347,79],[18,90,311,33],[128,161,100,90],[110,253,136,18]],"delta":[0,1,7,5],"keyboard":true}
{"screen":"5","version":"v0","w":390,"errors":[],"labels":[{"id":"details","status":"readable"},{"id":"similar","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"link","status":"empty"}],"keyboard":true}
{"screen":"5","version":"v2","w":347,"errors":[],"labels":[{"id":"details","status":"readable"},{"id":"similar","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"link","status":"visible"}],"boxes":[[0,0,347,79],[18,90,311,33],[128,162,100,90],[109,255,138,18]],"delta":[0,1,7,3],"keyboard":true}
{"screen":"5","version":"v2","w":390,"errors":[],"labels":[{"id":"details","status":"readable"},{"id":"similar","status":"readable"}],"actions":[true,true],"findings":[],"partial":false,"overflow":0,"icons":[{"id":"link","status":"visible"}],"keyboard":true}
```
