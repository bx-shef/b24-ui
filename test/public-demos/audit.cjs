const { chromium } = require('playwright-core')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const sites = ['editor']
const rules = ['aria-input-field-name','button-name','image-alt','aria-toggle-field-name','label','link-name']
const out = 'audit-output'
fs.mkdirSync(out, {recursive:true})
async function check(browser,site,width,colorScheme) {
  const mobile = width === 390
  const id = [site,width,colorScheme].join('-')
  const origin = 'https://' + site + '.templates.bx-shef.by'
  const page = await browser.newPage({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,colorScheme,serviceWorkers:'block'})
  page.setDefaultTimeout(25000)
  try {
    if(site==='landing') await page.addInitScript(theme=>localStorage.setItem('landing-color-scheme',theme),colorScheme)
    await page.route('**/*', r => ['GET','HEAD'].includes(r.request().method()) ? r.continue() : r.abort())
    const build = await page.request.get(origin+'/template-build.json',{maxRedirects:0})
    const {sourceSha,number,template} = await build.json()
    assert.equal(template,site)
    console.log('BUILD',id,number,sourceSha)
    const response = await page.goto(origin,{waitUntil:'domcontentloaded'})
    assert.equal(response.status(),200)
    await page.locator('body button:visible, body a[href]:visible, body [contenteditable=true]:visible').first().waitFor()
    await page.waitForFunction(()=>document.body.innerText.trim().length>30)
    await page.waitForTimeout(2300)
    await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')})
    const client = await page.context().newCDPSession(page)
    async function inspect(state) {
      if(site==='editor'){
        for(const ms of [0,250,600]){
          if(ms)await page.waitForTimeout(ms)
          const buttons=await page.evaluate(()=>Array.from(document.querySelectorAll('button[aria-haspopup]')).filter(b=>b.getBoundingClientRect().width>0).map(b=>[b.id,b.getAttribute('aria-label'),b.textContent.trim().slice(0,30),b.getAttribute('title'),b.querySelector('span')?.className?.slice(0,40)]))
          if(state==='typed') console.log('MENU',id,ms,JSON.stringify(buttons))
        }
      }
      const data = await page.evaluate(async rules=>{
        const result = await axe.run({runOnly:{type:'rule',values:rules}})
        return {version:axe.version,theme:document.documentElement.className,violations:result.violations.map(v=>[v.id,v.nodes.map(n=>[n.target,n.html.slice(0,180)])]),incomplete:result.incomplete.map(v=>v.id)}
      },rules)
      if(site==='editor'){
        const tree = await client.send('Accessibility.getFullAXTree')
        data.names = tree.nodes.filter(n=>n.role?.value==='textbox').map(n=>n.name?.value)
        await page.screenshot({path:out+'/'+id+'-'+state+'.png'})
      }
      console.log('AXE',id,state,JSON.stringify(data))
      assert.ok(data.theme.split(' ').includes(colorScheme),data.theme)
      if(data.violations.length) process.exitCode=1
      if(data.names)assert.deepEqual(data.names,['Текст документа'])
    }
    if(site==='editor') {
      await page.locator('html.'+colorScheme).waitFor({state:'attached'})
      const box=page.getByRole('textbox',{name:'Текст документа',exact:true})
      await box.waitFor()
      await inspect('document')
      for(const el of [box.locator('h1').first(),box.locator('p').first()]){
        if(!await el.count()) continue
        await el.hover()
        await page.waitForTimeout(420)
        const drag=page.locator('button:has([class*="outline-drag-l"])').first()
        if(await drag.isVisible()) {
          console.log('DRAG',id,await drag.ariaSnapshot(),await drag.evaluate(b=>[b.id,b.outerHTML.slice(-490)]))
          await inspect('hover-'+await el.evaluate(e=>e.tagName))
          await drag.click({timeout:3000})
          console.log('OPEN',id,(await page.locator('body').ariaSnapshot()).split('\n').filter(l=>l.includes('menuitem')).slice(0,6))
          await page.keyboard.press('Escape')
        }
      }
      return
      const initial=await box.innerText()
      assert.ok(initial.trim().length)
      await box.focus()
      await page.keyboard.press('Control+Home')
      await page.keyboard.insertText('Проверка ввода')
      assert.ok((await box.innerText()).includes('Проверка ввода'))
      await page.keyboard.press('Control+z')
      assert.equal(await box.innerText(),initial)
      await page.evaluate(()=>localStorage.setItem('b24-editor:personal-draft:v1',''))
      await page.reload({waitUntil:'domcontentloaded'})
      await box.waitFor()
      await box.focus()
      assert.equal((await box.innerText()).trim(),'')
      await page.keyboard.insertText('Быстрая правка')
      assert.equal((await box.innerText()).trim(),'Быстрая правка')
      for(let i=0;i<2;i++) {
        await page.keyboard.press('Control+z')
        assert.equal((await box.innerText()).trim(),'')
      }
      await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')})
      await inspect('empty')
      if(mobile)await box.tap()
      else await box.click()
      await page.keyboard.insertText('Проверка черновика')
      await inspect('typed')
      for(const name of ['Отменить','Повторить','Отменить']){
        const btn=page.getByRole('button',{name,exact:true}).first()
        if(mobile)await btn.tap()
        else await btn.click()
        await page.waitForTimeout(350)
        assert.equal((await box.innerText()).trim(),name==='Повторить'?'Проверка черновика':'')
      }
      await inspect('undo')
    } else await inspect('home')
    console.log('PASS',id)
  }catch(err){
    console.log('FAIL',id,err.message.slice(0,240))
    process.exitCode=1
  }finally{await page.close()}
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try{
    for(const site of sites)for(const width of [1440])await Promise.all(['light','dark'].map(theme=>check(browser,site,width,theme)))
  }finally{await browser.close()}
})()
