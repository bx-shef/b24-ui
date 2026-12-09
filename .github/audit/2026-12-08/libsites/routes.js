const fs=require('fs'); const nav=JSON.parse(fs.readFileSync('nav_links.json'));
const norm=u=>{try{const x=new URL(u);x.hash='';x.search='';let s=x.origin+x.pathname;return s.replace(/\/+$/,'')||x.origin}catch(e){return null}};
const summary={}; const tocheck=[];
for(const s of Object.keys(nav)){ const origin=`https://${s}.bx-shef.by`; const sm=fs.readFileSync(s+'.sitemap.txt','utf8').trim().split('\n'); const smN=new Set(sm.map(norm));
 const navSet=new Map(), ext=new Map();
 for(const [pg,d] of Object.entries(nav[s])) for(const l of d.links||[]){ if(!/^https?:/.test(l.href))continue; const n=norm(l.href); if(l.href.startsWith(origin)){ if(!navSet.has(n))navSet.set(n,{regions:new Set(),from:pg,raw:l.href.split('#')[0]}); navSet.get(n).regions.add(l.region)} else {if(!ext.has(n))ext.set(n,{from:pg,region:l.region})}}
 const navOnly=[...navSet.keys()].filter(n=>!smN.has(n)); const smOnly=[...smN].filter(n=>!navSet.has(n));
 // random sample
 let seed=42; const rnd=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff; const sh=[...sm].sort(()=>rnd()-0.5).slice(0,60);
 summary[s]={sitemap:sm.length,navInternal:navSet.size,external:ext.size,navNotInSitemap:navOnly.map(n=>({url:n,regions:[...navSet.get(n).regions],from:navSet.get(n).from})),sitemapNotInNavCount:smOnly.length};
 for(const [n,v] of navSet) tocheck.push([s,'nav',v.raw]); for(const u of sh) tocheck.push([s,'sitemap',u]); for(const [n,v] of ext) tocheck.push([s,'ext',n]);
}
fs.writeFileSync('routes_summary.json',JSON.stringify(summary,null,1)); fs.writeFileSync('tocheck.tsv',tocheck.map(r=>r.join('\t')).join('\n')+'\n');
for(const s in summary)console.log(s,summary[s].sitemap,summary[s].navInternal,summary[s].external,'navNotInSitemap',summary[s].navNotInSitemap.length,'smNotNav',summary[s].sitemapNotInNavCount);
