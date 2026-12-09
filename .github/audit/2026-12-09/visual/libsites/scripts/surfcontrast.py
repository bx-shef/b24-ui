import json,re,os
from PIL import Image
from collections import Counter
D=json.load(open('../data/surfaces.json')); S='../shots/surfaces/'
def lum(c):
    f=lambda v:(v/255/12.92) if v/255<=0.03928 else ((v/255+0.055)/1.055)**2.4
    return 0.2126*f(c[0])+0.7152*f(c[1])+0.0722*f(c[2])
def cr(a,b):
    la,lb=lum(a),lum(b); return round((max(la,lb)+0.05)/(min(la,lb)+0.05),2)
def parse(c):
    m=re.match(r'rgba?\(([^)]+)\)',c or '')
    if not m: return None
    p=[float(x) for x in m.group(1).replace('/',',').split(',')]; return (p[0],p[1],p[2],p[3] if len(p)>3 else 1)
def mode(im,box):
    x0,y0,x1,y1=[int(v) for v in box]; x0=max(0,x0);y0=max(0,y0);x1=min(im.width,x1);y1=min(im.height,y1)
    if x1<=x0 or y1<=y0: return None
    c=Counter(im.crop((x0,y0,x1,y1)).getdata()); return c.most_common(1)[0][0]
out={}
for page,targets in D.items():
    out[page]={}
    for k,m in targets.items():
        f=S+page+'_'+k+'.png'
        if 'rect' not in m or not os.path.exists(f): continue
        im=Image.open(f).convert('RGB'); r=m['rect']; cl=m['clip']
        ox=(r['x']-cl['x'])*2; oy=(r['y']-cl['y'])*2; w=r['w']*2; h=min(r['h'],520)*2
        inside=mode(im,(ox+w*0.25,oy+5,ox+w*0.75,oy+11))
        outside=mode(im,(ox+w*0.25,oy-16,ox+w*0.75,oy-8))
        edge=mode(im,(ox+w*0.3,oy,ox+w*0.7,oy+2))
        txt=parse(m['color'])
        row={'inside':inside,'outside':outside,'edge':edge,'radius':m['radius'],'fs':m['fs'],'fw':m['fw'],'cssBg':m['bg'],'cssBorder':m['border']}
        if inside and outside: row['inside_vs_outside']=cr(inside,outside)
        if edge and outside: row['edge_vs_outside']=cr(edge,outside)
        if edge and inside: row['edge_vs_inside']=cr(edge,inside)
        if txt and inside:
            t=tuple(txt[i]*txt[3]+inside[i]*(1-txt[3]) for i in range(3)); row['text']=tuple(round(v) for v in t); row['text_vs_inside']=cr(t,inside)
        for st in ['hover','focus']:
            fh=S+page+'_'+k+'_'+st+'.png'
            if os.path.exists(fh):
                ih=Image.open(fh).convert('RGB'); hi=mode(ih,(ox+w*0.25,oy+5,ox+w*0.75,oy+11)); he=mode(ih,(ox+w*0.3,oy,ox+w*0.7,oy+2))
                row[st+'_inside']=hi; row[st+'_edge']=he
                if hi and inside: row[st+'_vs_default']=cr(hi,inside)
                if he and edge: row[st+'_edge_vs_default']=cr(he,edge)
        out[page][k]=row
        print(f"{page:18s} {k:15s} in{inside} out{outside} edge{edge} | in/out {row.get('inside_vs_outside')} edge/out {row.get('edge_vs_outside')} edge/in {row.get('edge_vs_inside')} | txt {row.get('text')} CR {row.get('text_vs_inside')} | hov {row.get('hover_vs_default','')} foc-edge {row.get('focus_edge_vs_default','')} | {m['fs']}/{m['fw']} r{m['radius']}")
json.dump(out,open('../data/surfaces-contrast.json','w'),indent=1)
