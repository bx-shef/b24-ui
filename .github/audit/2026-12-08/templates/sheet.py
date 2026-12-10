import sys
from PIL import Image
out=sys.argv[1]; files=sys.argv[2:]
ims=[Image.open(f).convert('RGB') for f in files]
H=min(max(i.height for i in ims),1400)
ims=[i.crop((0,0,i.width,min(i.height,H))) for i in ims]
W=sum(i.width for i in ims)+10*(len(ims)-1)
s=Image.new('RGB',(W,H),(255,0,255)); x=0
for i in ims: s.paste(i,(x,0)); x+=i.width+10
s.save(out,quality=80)
