// node crop.js in.png out.png x y w h [zoom]
const {chromium}=require('playwright');const path=require('path');
(async()=>{const [i,o,x,y,w,h,z='1']=process.argv.slice(2);const b=await chromium.launch();const p=await b.newPage({viewport:{width:Math.round(w*z),height:Math.round(h*z)}});
const f=o+'.html';require('fs').writeFileSync(f,`<body style="margin:0;overflow:hidden"><img src="file://${path.resolve(i)}" style="position:absolute;left:${-x*z}px;top:${-y*z}px;zoom:${z};image-rendering:auto">`);
await p.goto('file://'+path.resolve(f));await p.waitForTimeout(200);await p.screenshot({path:o});require('fs').unlinkSync(f);await b.close();})();
