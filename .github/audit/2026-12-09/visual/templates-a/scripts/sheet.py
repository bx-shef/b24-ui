import sys,glob,os
from PIL import Image,ImageDraw
# sheet.py out.png maxh file...
out=sys.argv[1]; maxh=int(sys.argv[2]); files=sys.argv[3:]
ims=[]
for f in files:
    im=Image.open(f).convert('RGB')
    if im.height>maxh*3: im=im.crop((0,0,im.width,maxh*3))
    r=maxh/im.height if im.height>maxh else 1
    w=int(im.width*r); 
    im=im.resize((max(1,w),int(im.height*r)))
    ims.append((f,im))
W=sum(i.width for _,i in ims)+10*(len(ims)+1); H=max(i.height for _,i in ims)+30
sh=Image.new('RGB',(W,H),(128,128,128)); d=ImageDraw.Draw(sh); x=10
for f,i in ims:
    sh.paste(i,(x,24)); d.text((x,6),os.path.basename(f)[:max(8,i.width//6)],fill=(255,255,0)); x+=i.width+10
sh.save(out)
