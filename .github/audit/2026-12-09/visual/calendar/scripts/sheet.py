#!/usr/bin/env python3
"""Сравнительный лист: sheet.py out.png "Заголовок" target_h img1:подпись img2:подпись ..."""
import sys
from PIL import Image, ImageDraw, ImageFont
def font(sz):
    for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf','/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf']:
        try: return ImageFont.truetype(p, sz)
        except Exception: pass
    return ImageFont.load_default()
out, title, th = sys.argv[1], sys.argv[2], int(sys.argv[3])
items = [a.split(':',1) for a in sys.argv[4:]]
ims = []
for p, cap in items:
    im = Image.open(p).convert('RGB')
    w = round(im.width * th / im.height)
    ims.append((im.resize((w, th), Image.LANCZOS), cap))
pad, cap_h, head = 24, 34, 56
W = sum(i.width for i, _ in ims) + pad * (len(ims) + 1)
H = head + cap_h + th + pad
sheet = Image.new('RGB', (W, H), (120, 124, 132))
d = ImageDraw.Draw(sheet)
d.text((pad, 14), title, fill='white', font=font(26))
x = pad
for im, cap in ims:
    d.text((x, head), cap, fill='white', font=font(20))
    sheet.paste(im, (x, head + cap_h))
    x += im.width + pad
sheet.save(out)
print(out, sheet.size)
