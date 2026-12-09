const { chromium } = require('playwright'); const f=require('./fns.js');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await p.goto('https://dashboard.templates.bx-shef.by/customers',{waitUntil:'networkidle'});
await p.getByRole('button',{name:'Принять'}).click().catch(e=>console.log('acc',e.message.slice(0,60)));
await p.waitForTimeout(500);
console.log(await p.getByRole('button').allTextContents().then(a=>a.filter(Boolean).slice(0,14).join('|')));
await p.getByRole('button',{name:/Новый клиент/}).first().click().catch(e=>console.log('click',e.message.slice(0,80)));
await p.waitForTimeout(800);
console.log(JSON.stringify(await p.evaluate(`(${f.overlayFooter})()`)));
console.log(JSON.stringify(await p.evaluate(`(${f.contrast})('[role=dialog] label')`)));
await b.close()})()
