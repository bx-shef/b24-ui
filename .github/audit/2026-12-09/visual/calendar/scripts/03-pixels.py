#!/usr/bin/env python3
"""Читает data/probes-*.json + снимки dsf=1, считает реально отрисованные цвета и контрасты.
Итог: data/contrast-<view>-<vp>-<theme>.json и сводка data/contrast-summary.json"""
import json, glob, os, sys
from collections import Counter
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')

def lum(c):
    def f(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])
def cr(a, b):
    la, lb = lum(a), lum(b)
    return round((max(la, lb) + 0.05) / (min(la, lb) + 0.05), 2)
def hexc(c): return '#%02x%02x%02x' % tuple(int(round(v)) for v in c[:3])
def lab(c):
    def f(v):
        v /= 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = f(c[0]), f(c[1]), f(c[2])
    x = (r * .4124 + g * .3576 + b * .1805) / .95047; y = r * .2126 + g * .7152 + b * .0722; z = (r * .0193 + g * .1192 + b * .9505) / 1.08883
    g_ = lambda t: t ** (1 / 3) if t > .008856 else 7.787 * t + 16 / 116
    return (116 * g_(y) - 16, 500 * (g_(x) - g_(y)), 200 * (g_(y) - g_(z)))
def dE(a, b):
    la, lb = lab(a), lab(b)
    return round(sum((p - q) ** 2 for p, q in zip(la, lb)) ** .5, 1)

def mode(im, rect, inset=0):
    x0, y0 = max(0, int(rect['x'] + inset)), max(0, int(rect['y'] + inset))
    x1, y1 = min(im.width, int(rect['x'] + rect['w'] - inset)), min(im.height, int(rect['y'] + rect['h'] - inset))
    if x1 <= x0 or y1 <= y0: return None
    return Counter(im.crop((x0, y0, x1, y1)).getdata()).most_common(1)[0][0]
def px(im, x, y):
    x, y = int(round(x)), int(round(y))
    if 0 <= x < im.width and 0 <= y < im.height: return im.getpixel((x, y))
    return None
def over(fg, alpha, bg): return tuple(fg[i] * alpha + bg[i] * (1 - alpha) for i in range(3))

def line_probe(im, x, y, horizontal):
    """Самый контрастный пиксель в ±1 от линии против фона в 5px с обеих сторон; None, если стороны разные (событие)."""
    cand = []
    for d in (-1, 0, 1):
        p = px(im, x, y + d) if horizontal else px(im, x + d, y)
        if p: cand.append(p)
    a = px(im, x, y - 5) if horizontal else px(im, x - 5, y)
    b = px(im, x, y + 5) if horizontal else px(im, x + 5, y)
    if not a or not b or not cand: return None
    line = max(cand, key=lambda c: abs(lum(c) - lum(b)))
    return {'line': hexc(line), 'bgBefore': hexc(a), 'bgAfter': hexc(b), 'ratio': cr(line, b), 'ratioBefore': cr(line, a), 'sidesEqual': dE(a, b) < 1.0}

summary = {}
for f in sorted(glob.glob(os.path.join(ROOT, 'data', 'probes-*.json'))):
    d = json.load(open(f))
    im = Image.open(os.path.join(ROOT, 'data', d['screenshot'])).convert('RGB')
    key = f"{d['view']}-{d['vp']}-{d['theme']}"
    out = {'key': key, 'texts': [], 'boxes': [], 'lines': {}}
    for t in d['texts']:
        r = t['rect']
        if r['w'] <= 0 or r['h'] <= 0 or r['y'] < 0 or r['y'] + r['h'] > im.height or r['x'] < 0: continue
        bg = mode(im, r)
        if not bg: continue
        fg = over(t['color'], t['color'][3] * t['opacity'], bg)
        out['texts'].append({'name': t['name'], 'text': t['text'], 'fg': hexc(fg), 'bg': hexc(bg), 'ratio': cr(fg, bg), 'fontSize': t['fontSize'], 'fontWeight': t['fontWeight'], 'clipped': t.get('clipped'), 'clientW': t.get('clientW'), 'scrollW': t.get('scrollW'), 'w': r['w'], 'h': r['h']})
    for b in d['boxes']:
        r = b['rect']
        if r['w'] <= 0 or r['h'] <= 0:
            out['boxes'].append({'name': b['name'], 'w': r['w'], 'h': r['h'], 'note': 'нулевой размер'}); continue
        m = mode(im, r, 2 if min(r['w'], r['h']) > 8 else 0)
        o = {'name': b['name'], 'title': b.get('title') or b.get('label'), 'x': r['x'], 'y': r['y'], 'w': r['w'], 'h': r['h'], 'painted': hexc(m) if m else None, 'radius': b.get('radius'), 'padding': b.get('padding')}
        if b.get('stripeRgba'): o['stripe'] = hexc(b['stripeRgba'])
        # фон снаружи блока (слева-сверху на 3px)
        outside = px(im, r['x'] + r['w'] / 2, r['y'] - 3)
        if m and outside: o['outside'] = hexc(outside); o['ratioToOutside'] = cr(m, outside); o['dEToOutside'] = dE(m, outside)
        out['boxes'].append(o)
    if d.get('columns'):
        cols = d['columns']; hl = d['hourLines']
        hor, ver = [], []
        for c in cols:
            r = c['rect']
            for l in hl:
                for fx in (0.5, 0.95):
                    p = line_probe(im, r['x'] + r['w'] * fx, l['y'], True)
                    if p and p['sidesEqual']: hor.append({**p, 'date': c['date']})
            for l in hl:
                p = line_probe(im, r['x'], l['y'] + 30, False)
                if p: ver.append({**p, 'date': c['date']})
        def agg(a):
            if not a: return None
            cnt = Counter((p['line'], p['bgAfter'], p['ratio']) for p in a)
            return [{'line': k[0], 'bg': k[1], 'ratio': k[2], 'samples': v} for k, v in cnt.most_common(6)]
        out['lines']['hourLines'] = agg(hor); out['lines']['columnSeparators'] = agg(ver)
        out['lines']['declared'] = {'hour': hl[0]['borderRaw'] if hl else None, 'col': cols[0]['borderRaw'], 'colW': cols[0]['borderW']}
        # фон колонок: мода по полосе шириной 6px у правого края (без событий чаще всего)
        out['columnBg'] = [{'date': c['date'], 'bg': hexc(mode(im, {'x': c['rect']['x'] + 2, 'y': max(c['rect']['y'], 230), 'w': c['rect']['w'] - 3, 'h': 600}) or (0, 0, 0)), 'declared': c['bgRaw']} for c in cols]
    if d.get('cells'):
        hor, ver, bgs = [], [], []
        for c in d['cells']:
            r = c['rect']
            if r['y'] < 180 or r['y'] + r['h'] > im.height - 4: continue
            p = line_probe(im, r['x'] + r['w'] * 0.5, r['y'] + r['h'] - 1, True)
            if p: hor.append({**p, 'date': c['date'], 'declared': c['bB']})
            if c['bLw'] != '0px':
                p = line_probe(im, r['x'], r['y'] + r['h'] - 12, False)
                if p: ver.append({**p, 'date': c['date'], 'declared': c['bL']})
            bgs.append({'date': c['date'], 'bg': hexc(px(im, r['x'] + r['w'] - 6, r['y'] + r['h'] - 8)), 'declared': c['bgRaw']})
        def agg(a):
            cnt = Counter((p['line'], p['bgAfter'], p['ratio'], p['declared']) for p in a)
            return [{'line': k[0], 'bg': k[1], 'ratio': k[2], 'declared': k[3], 'samples': v} for k, v in cnt.most_common(8)]
        out['lines']['rowSeparators'] = agg(hor); out['lines']['columnSeparators'] = agg(ver)
        out['cellBg'] = [dict(bg=k, samples=v) for k, v in Counter(b['bg'] for b in bgs).most_common(5)]
        out['cellBgByDate'] = bgs
    json.dump(out, open(os.path.join(ROOT, 'data', f'contrast-{key}.json'), 'w'), ensure_ascii=False, indent=1)
    # сводка: по одному представителю каждого имени текста (минимальный контраст)
    s = {}
    for t in out['texts']:
        n = t['name']
        if n not in s or t['ratio'] < s[n]['ratio']: s[n] = {k: t[k] for k in ('fg', 'bg', 'ratio', 'fontSize', 'fontWeight', 'text')}
    summary[key] = {'texts': s, 'lines': out['lines'], 'columnBg': out.get('columnBg'), 'cellBg': out.get('cellBg')}
json.dump(summary, open(os.path.join(ROOT, 'data', 'contrast-summary.json'), 'w'), ensure_ascii=False, indent=1)
if len(sys.argv) > 1:
    for key in sys.argv[1:]:
        s = summary[key]; print('==', key)
        for n, t in s['texts'].items(): print(f"  {n:28} {t['fg']} on {t['bg']}  {t['ratio']:5}  {t['fontSize']}/{t['fontWeight']}  «{t['text'][:24]}»")
        print('  lines', json.dumps(s['lines'], ensure_ascii=False)); print('  colBg', s['columnBg']); print('  cellBg', s['cellBg'])
