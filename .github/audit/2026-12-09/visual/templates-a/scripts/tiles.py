import sys
from PIL import Image
# tiles.py in.png out.png tileH scale
im=Image.open(sys.argv[1]).convert('RGB'); out=sys.argv[2]; th=int(sys.argv[3]); sc=float(sys.argv[4])
n=(im.height+th-1)//th
W=int(im.width*sc); H=int(th*sc)
sh=Image.new('RGB',(n*W+(n+1)*8,H+16),(255,0,255))
for i in range(n):
    t=im.crop((0,i*th,im.width,min(im.height,(i+1)*th)))
    t=t.resize((W,int(t.height*sc)))
    sh.paste(t,(8+i*(W+8),8))
sh.save(out)
