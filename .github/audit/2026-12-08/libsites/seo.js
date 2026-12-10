const {execFileSync}=require('child_process'); const fs=require('fs');
const get=(u,out)=>{try{const a=['-s','-m','60','-L','-A','Mozilla/5.0 (audit)','-w','\n%{http_code} %{content_type}',u]; if(out){a.unshift('-o',out); return execFileSync('curl',a,{maxBuffer:1e8}).toString()} return execFileSync('curl',a,{maxBuffer:1e8}).toString()}catch(e){return '\n000 err'}};
const U='https://b24-ui.bx-shef.by',S='https://b24-js-sdk.bx-shef.by',I='https://b24-icons.bx-shef.by';
const pages=[U+'/',U+'/templates/',U+'/vibecoding/',U+'/showcase/',U+'/docs/components/modal/',U+'/docs/getting-started/',U+'/docs/composables/use-toast/',
 S+'/',S+'/docs/getting-started',S+'/docs/getting-started/ai/mcp',S+'/docs/actions/call',S+'/docs/examples/ai-assistant',S+'/request',
 I+'/',I+'/icons/',I+'/icons/actions-arrow-down',I+'/ai',I+'/icons/outline-search-l',I+'/icons/main-calendar-1'];
const meta=(h,attr,name)=>{const re=new RegExp(`<meta[^>]*${attr}=["']${name}["'][^>]*>`,'i');const m=h.match(re);if(!m)return null;const c=m[0].match(/content=["']([^"']*)["']/i);return c?c[1]:''};
const out=[];let n=0;
for(const u of pages){const raw=get(u);const i=raw.lastIndexOf('\n');const h=raw.slice(0,i);const st=raw.slice(i+1);
 const r={url:u,status:st,lang:(h.match(/<html[^>]*lang=["']([^"']+)/i)||[])[1]||null,title:(h.match(/<title[^>]*>([^<]*)/i)||[])[1]||null,titleCount:(h.match(/<title[\s>]/gi)||[]).length,
  description:meta(h,'name','description'),canonical:(h.match(/<link[^>]*rel=["']canonical["'][^>]*>/i)||[''])[0].match(/href=["']([^"']+)/)?.[1]||null,
  robots:meta(h,'name','robots'),ogTitle:meta(h,'property','og:title'),ogDesc:meta(h,'property','og:description'),ogImage:meta(h,'property','og:image'),ogUrl:meta(h,'property','og:url'),ogType:meta(h,'property','og:type'),ogLocale:meta(h,'property','og:locale'),ogSiteName:meta(h,'property','og:site_name'),
  twCard:meta(h,'name','twitter:card'),twImage:meta(h,'name','twitter:image'),twTitle:meta(h,'name','twitter:title'),h1Count:(h.match(/<h1[\s>]/gi)||[]).length};
 const ld=[...h.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(m=>{try{const j=JSON.parse(m[1]);const t=x=>Array.isArray(x)?x.map(t).flat():x['@graph']?x['@graph'].map(t).flat():[x['@type']];return t(j)}catch(e){return ['PARSE_ERROR']}}).flat();
 r.jsonLd=ld; r.descLen=r.description?r.description.length:0; r.titleLen=r.title?r.title.length:0;
 if(r.ogImage){const img=r.ogImage.replace(/&amp;/g,'&');const f=`og/img${n++}`;const s=get(img,f);r.ogImageStatus=s.trim();try{r.ogImageFile=execFileSync('file',['-b',f]).toString().trim().slice(0,120)}catch(e){}}
 out.push(r);console.log(JSON.stringify(r));}
fs.writeFileSync('seo.json',JSON.stringify(out,null,1));
