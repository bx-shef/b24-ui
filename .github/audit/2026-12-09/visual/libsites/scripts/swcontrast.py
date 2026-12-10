import json,re,sys
from PIL import Image
D=json.load(open('../data/switches.json')); S='../shots/switch/'
def parse(c):
    m=re.match(r'rgba?\(([^)]+)\)',c)
    if m:
        p=[float(x) for x in m.group(1).replace('/',',').split(',')]
        return (p[0],p[1],p[2],p[3] if len(p)>3 else 1.0)
    return None
def lum(c):
    def f(v):
        v/=255; return v/12.92 if v<=0.03928 else ((v+0.055)/1.055)**2.4
    return 0.2126*f(c[0])+0.7152*f(c[1])+0.0722*f(c[2])
def cr(a,b):
    la,lb=lum(a),lum(b); return round((max(la,lb)+0.05)/(min(la,lb)+0.05),2)
def over(fg,bg):
    a=fg[3]; return tuple(fg[i]*a+bg[i]*(1-a) for i in range(3))
out={}
for k,d in D.items():
    if 'err' in d: continue
    im=Image.open(S+k.rsplit('_',1)[0]+'_'+k.rsplit('_',1)[1]+'_default.png').convert('RGB')
    cl=d['clip']
    def px(x,y):
        X=int((x-cl['x'])*2); Y=int((y-cl['y'])*2)
        X=max(0,min(im.width-1,X)); Y=max(0,min(im.height-1,Y)); return im.getpixel((X,Y))
    c=d['default']['container']['rect']
    page=px(cl['x']+3,cl['y']+3)
    row={'page_bg':page,'segs':[]}
    for s in d['default']['segs']:
        r=s['rect']; bg=px(r['x']+5,r['y']+r['h']/2)
        edge=px(r['x']+0.25,r['y']+r['h']/2)
        col=parse(s['label']['color']); fg=over(col,bg) if col else None
        row['segs'].append({'text':s['text'],'active':s['active'],'bg_px':bg,'edge_px':edge,'text_rgb':tuple(round(v) for v in fg) if fg else s['label']['color'],'text_vs_bg':cr(fg,bg) if fg else None,'bg_vs_page':cr(bg,page)})
    a=[s for s in row['segs'] if s['active']]; i=[s for s in row['segs'] if not s['active']]
    if a and i: row['active_bg_vs_inactive_bg']=cr(a[0]['bg_px'],i[0]['bg_px'])
    out[k]=row
    print(k,'page',page,'| act/inact bg',row.get('active_bg_vs_inactive_bg'),'|',' ; '.join(f"{s['text']}{'*' if s['active'] else ''} bg{s['bg_px']} txt{s['text_rgb']} CR {s['text_vs_bg']} edge{s['edge_px']}" for s in row['segs']))
json.dump(out,open('../data/switches-contrast.json','w'),indent=1)
