#!/usr/bin/env python3
"""Листы сравнения: вырезает окна из снимков, рисует отступы (px), ставит рядом в одном масштабе.
usage: sheet.py out.png "Заголовок" json1[,json2] vp theme id1 id2 ... [--full] [--cols N]"""
import json, sys, os
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def font(sz, bold=False):
    for p in (['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'] if bold else []) + ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']:
        if os.path.exists(p): return ImageFont.truetype(p, sz)
    return ImageFont.load_default()
RED, BLUE, GREEN, ORANGE, VIOLET = '#e5252a', '#0b66ff', '#0a9b4a', '#d97706', '#8b3fd9'
def label(d, xy, text, color, f, anchor='la'):
    x, y = xy; bb = d.textbbox((x, y), text, font=f, anchor=anchor)
    d.rectangle([bb[0]-3, bb[1]-2, bb[2]+3, bb[3]+2], fill='white', outline=color); d.text((x, y), text, fill=color, font=f, anchor=anchor)
def vdim(d, x, y1, y2, text, color, f, k, side='r'):
    if y2 < y1: y1, y2 = y2, y1
    d.line([x, y1, x, y2], fill=color, width=max(2, k)); d.line([x-5*k, y1, x+5*k, y1], fill=color, width=max(2, k)); d.line([x-5*k, y2, x+5*k, y2], fill=color, width=max(2, k))
    label(d, (x+8*k if side == 'r' else x-8*k, (y1+y2)/2), text, color, f, 'lm' if side == 'r' else 'rm')
def hdim(d, y, x1, x2, text, color, f, k):
    d.line([x1, y, x2, y], fill=color, width=max(2, k)); d.line([x1, y-5*k, x1, y+5*k], fill=color, width=max(2, k)); d.line([x2, y-5*k, x2, y+5*k], fill=color, width=max(2, k))
    label(d, ((x1+x2)/2, y-9*k), text, color, f, 'mb')
def annotate(rec, full=False, margin=44, maxh=None):
    im = Image.open(os.path.join(ROOT, rec['shot'])).convert('RGB'); k = im.width / rec['vw']; f = font(int(11*k)); d = ImageDraw.Draw(im)
    R = rec['dialog']['rect']; S = rec.get('slots', {})
    for n, c in (('header', ORANGE), ('body', BLUE), ('footer', VIOLET)):
        if n in S:
            r = S[n]['rect']; box = [r['x']*k, r['y']*k, r['r']*k-1, r['b']*k-1]
            for i in range(0, int(box[2]-box[0]), int(8*k)):
                d.line([box[0]+i, box[1], min(box[0]+i+4*k, box[2]), box[1]], fill=c, width=1); d.line([box[0]+i, box[3], min(box[0]+i+4*k, box[2]), box[3]], fill=c, width=1)
            label(d, (box[0]-6*k, box[1]+3*k) if (not full and box[0] > 100*k) else (box[0]+3*k, box[1]+3*k), f"{n} {'/'.join(str(int(v)) if v == int(v) else str(v) for v in S[n]['pad'])}", c, font(int(9*k)), 'ra' if (not full and box[0] > 100*k) else 'la')
    a = rec.get('actions')
    if a:
        bottom = R['b'] - a['toDialogBottom']; xr = R['r'] - a['rightGap']; xl = R['x'] + a['leftGap']; top = bottom - max(a['heights'])
        vdim(d, (xr - 14)*k, bottom*k, R['b']*k, f"низ {a['toDialogBottom']:g}", RED, f, k, 'l')
        if a.get('fromLastContent') is not None and a['fromLastContent'] < 400:
            vdim(d, (xl + 14)*k, (top - a['fromLastContent'])*k, top*k, f"до кнопок {a['fromLastContent']:g}", BLUE, f, k, 'r')
        if a['gaps'] and a['layout'] == 'row':
            x = xl
            for i, b in enumerate(a['order'][:-1]):
                x += b['w']; hdim(d, (top - 4)*k, x*k, (x + a['gaps'][i])*k, f"{a['gaps'][i]:g}", GREEN, f, k); x += a['gaps'][i]
        label(d, (xl*k, (bottom+3)*k), f"h{'/'.join(f'{h:g}' for h in a['heights'])} · {a['in']}", GREEN, font(int(9*k)))
    elif rec.get('lastContentToBottom') is not None:
        vdim(d, (R['r'] - 30)*k, (R['b'] - rec['lastContentToBottom'])*k, R['b']*k, f"низ {rec['lastContentToBottom']:g}", RED, f, k, 'l')
    c = rec.get('close')
    if c:
        r = c['rect']; d.rectangle([r['x']*k, r['y']*k, r['r']*k, r['b']*k], outline=ORANGE, width=max(1, int(k)))
        label(d, (r['x']*k - 4*k, r['b']*k + 4*k), f"× {r['w']:g}×{r['h']:g}", ORANGE, font(int(9*k)), 'ra')
    if full: crop = im
    else:
        x0 = max(0, (R['x']-margin-(70 if R['x'] > 100 else 0))*k); y0 = max(0, (R['y']-margin)*k); x1 = min(im.width, (R['r']+margin)*k); y1 = min(im.height, (R['b']+margin)*k)
        if c and c.get('outside'): x0 = max(0, (c['rect']['x']-10)*k)
        crop = im.crop((int(x0), int(y0), int(x1), int(y1)))
    if maxh and crop.height > maxh*k: crop = crop.crop((0, crop.height - int(maxh*k), crop.width, crop.height))
    return crop, k
def main():
    args = sys.argv[1:]; full = '--full' in args; cols = 4; maxh = None
    if '--cols' in args: i = args.index('--cols'); cols = int(args[i+1]); del args[i:i+2]
    if '--maxh' in args: i = args.index('--maxh'); maxh = int(args[i+1]); del args[i:i+2]
    args = [a for a in args if a != '--full']
    out, title, jsons, vp, theme, *ids = args
    recs = []
    for j in jsons.split(','): recs += json.load(open(os.path.join(ROOT, 'data', j)))
    idx = {(r['id'], r['vp'], r['theme']): r for r in recs if 'shot' in r}
    tiles = []
    for i in ids:
        v, t = vp, theme
        if '@' in i: i, vt = i.split('@'); v, t = vt.split('-')
        r = idx.get((i, v, t))
        if not r: print('missing', i, v, t); continue
        im, k = annotate(r, full, maxh=maxh); a = r.get('actions')
        cap = [f"{r['product']} · {r['id']}", f"{r['w']}×{r['h']} {t} · окно {r['dialog']['rect']['w']:g}×{r['dialog']['rect']['h']:g} · {r['placement']}", (f"кнопки в {a['in']}, {a['align']}: " + ' | '.join(b['label'] for b in a['order'])) if a else 'кнопок действий нет']
        tiles.append((im, cap, k))
    if not tiles: return
    k = tiles[0][2]; fcap = font(int(11*k)); ft = font(int(16*k), True); pad = int(16*k); caph = int(48*k)
    rows = [tiles[i:i+cols] for i in range(0, len(tiles), cols)]
    colw = [max((row[c][0].width for row in rows if c < len(row)), default=0) for c in range(cols)]
    W = sum(colw) + pad*(len([w for w in colw if w])+1); H = int(40*k) + sum(max(t[0].height for t in row) + caph + pad for row in rows) + pad
    S = Image.new('RGB', (W, H), '#f2f3f5'); d = ImageDraw.Draw(S); d.text((pad, pad//2), title, fill='#111', font=ft)
    y = int(40*k)
    for row in rows:
        x = pad; rh = max(t[0].height for t in row)
        for c, (im, cap, _) in enumerate(row):
            S.paste(im, (x, y)); d.rectangle([x-1, y-1, x+im.width, y+im.height], outline='#b0b4bb')
            for li, line in enumerate(cap): d.text((x, y + im.height + int(4*k) + li*int(14*k)), line[:int(colw[c]/(6.2*k))+8], fill='#222' if li == 0 else '#555', font=fcap)
            x += colw[c] + pad
        y += rh + caph + pad
    S.save(os.path.join(ROOT, out)); print(out, S.size)
main()
