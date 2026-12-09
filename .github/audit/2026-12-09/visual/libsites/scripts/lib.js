const { chromium } = require('playwright');
const VP = { d:[1440,900], t:[768,1024], m:[390,844], s:[320,640] };
async function open(browser, {vp='d', theme='light', dpr=1, banner=false}={}) {
  const [w,h]=VP[vp];
  const ctx = await browser.newContext({ viewport:{width:w,height:h}, deviceScaleFactor:dpr, colorScheme:theme, locale:'ru-RU',
    isMobile: false, hasTouch: vp==='m'||vp==='s' });
  await ctx.addInitScript((t)=>{ try{ localStorage.setItem('nuxt-color-mode', t); localStorage.setItem('vueuse-color-scheme', t);}catch(e){} }, theme);
  if(!banner) await ctx.addCookies([{name:'cookie_consent',value:'denied',domain:'.bx-shef.by',path:'/'}]);
  const page = await ctx.newPage();
  return {ctx,page};
}
async function go(page,url){ await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000}); await page.waitForLoadState('networkidle',{timeout:15000}).catch(()=>{}); await page.waitForTimeout(700); }
module.exports={chromium,VP,open,go};
