import sys
from PIL import Image, ImageDraw
out=sys.argv[1]; maxh=int(sys.argv[2]); files=sys.argv[3:]
ims=[]
for f in files:
    im=Image.open('shots/'+f if '/' not in f else f).convert('RGB')
    if im.height>maxh: im=im.crop((0,0,im.width,maxh))
    ims.append((f,im))
W=sum(i.width for _,i in ims)+12*(len(ims)+1); H=max(i.height for _,i in ims)+34
sh=Image.new('RGB',(W,H),(120,120,120)); d=ImageDraw.Draw(sh); x=12
for f,im in ims:
    d.text((x,4),f.replace('.png','')[-60:],fill=(255,255,0)); sh.paste(im,(x,24)); x+=im.width+12
sh.save(out)
