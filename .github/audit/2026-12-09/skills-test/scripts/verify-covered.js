const { chromium } = require('playwright'); const f=require('./fns2.js');
(async()=>{const b=await chromium.launch();for(const w of [1440,390]){const p=await (await b.newContext({viewport:{width:w,height:844}})).newPage();
await p.goto('https://dashboard.templates.bx-shef.by/',{waitUntil:'networkidle'});await p.waitForTimeout(1500);
console.log(w,JSON.stringify(await p.evaluate(`(${f.covered})()`)));
if(w==1440)console.log(JSON.stringify(await f.pixelContrast(p,'a[aria-current="page"]')));}
await b.close()})()
