#!/usr/bin/env python3
"""Сводит замеры в data/overlays.json и data/table.md (строка = окно)."""
import json, os, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
recs = {}
for f in ['docs-a.json', 'docs-b.json', 'tpl-a.json', 'tpl-b.json', 'tpl-c.json', 'tpl-d.json', 'tpl-e.json', 'tpl-f.json', 'play.json']:
    p = os.path.join(ROOT, 'data', f)
    if os.path.exists(p):
        for r in json.load(open(p)): recs[(r['id'], r['vp'], r['theme'])] = r  # поздние файлы перекрывают прерванные прогоны
recs = list(recs.values())
def n(v): return ('%g' % v) if isinstance(v, (int, float)) else str(v)
def pad(s): return '/'.join(n(v) for v in s['pad']) if s else '—'
def compact(r):
    if 'error' in r: return {'error': r['error']}
    s = r['slots']; a = r.get('actions'); d = r['dialog']
    inner = s.get('container')
    o = {'placement': r['placement'], 'width': d['rect']['w'], 'height': d['rect']['h'], 'margins': r['margins'], 'radius': d['radius'], 'surface': d['bg'], 'shadow': d['shadow'],
         'overlay': (r['overlay']['image'] or r['overlay']['bg']) if r['overlay'] else None, 'overlayBlur': r['overlay']['blur'] if r['overlay'] else None,
         'headerPad': pad(s.get('header')), 'bodyPad': pad(s.get('body')), 'footerPad': pad(s.get('footer')), 'containerPad': pad(inner) if inner else None, 'footerJustify': s['footer']['justify'] if 'footer' in s else None, 'footerPosition': s['footer']['position'] if 'footer' in s else None,
         'slotsUsed': [k for k in ('header', 'body', 'footer') if k in s] or ['content'],
         'dividers': {k: (v if v is None else (('%s on %s, %s:1' % (v['color'], v['on'], v['contrast'])) if v['present'] else 'нет')) for k, v in r['dividers'].items() if k in ('headerBottom', 'footerTop')},
         'close': None if not r['close'] else {'size': '%sx%s' % (n(r['close']['rect']['w']), n(r['close']['rect']['h'])), 'fromTop': r['close']['fromTop'], 'fromRight': r['close']['fromRight'], 'outside': r['close']['outside']},
         'safeArea': bool(r['safeArea']), 'innerScroll': [x['slot'] for x in r['scroll']['inner']], 'overlayScrolls': r['scroll']['overlayScrolls'], 'pageOverflowX': r['scroll']['pageOverflowX'], 'shot': r['shot']}
    if a: o['actions'] = {'in': a['in'], 'layout': a['layout'], 'align': a['align'], 'order': [b['label'] for b in a['order']], 'heights': a['heights'], 'gaps': a['gaps'], 'fromLastContent': a['fromLastContent'], 'toWindowBottom': a['toDialogBottom']}
    else: o['actions'] = None; o['lastContentToBottom'] = r.get('lastContentToBottom')
    return o
wins = {}
for r in recs:
    w = wins.setdefault(r['id'], {'id': r['id'], 'product': r['product'], 'component': r['component'], 'type': r['type'], 'url': r['url'], 'views': {}})
    w['views'][f"{r['vp']}-{r['theme']}"] = compact(r)
out = list(wins.values())
json.dump(out, open(os.path.join(ROOT, 'data', 'overlays.json'), 'w'), ensure_ascii=False, indent=1)
def cell_bottom(v):
    if not v or 'error' in v: return '×'
    a = v['actions']
    return n(a['toWindowBottom']) if a else ('(%s)' % n(v.get('lastContentToBottom')) if v.get('lastContentToBottom') is not None else '—')
def place(v): return {'center': 'центр', 'bottom-sheet': 'шторка снизу', 'fullscreen': 'весь экран', 'side-right full-height': 'сбоку справа', 'side-left full-height': 'сбоку слева', 'bottom-anchored': 'панель до низа', 'other': 'иное'}.get(v['placement'], v['placement'])
H = ['окно', 'тип', 'ширина 1440 / 390 / 320', 'скругление', 'header pad', 'body pad', 'footer pad', 'кнопки: слот', 'текст→кнопки', 'между кнопками', 'кнопки→низ окна 1440 / 768 / 390 / 320', 'safe-area', 'разделители header / footer', 'поверхность светлая / тёмная', 'затемнение', 'крестик: размер, от верха/права', 'высота кнопок', 'выравнивание и порядок', '390: положение']
L = ['| ' + ' | '.join(H) + ' |', '|' + '---|' * len(H)]
for w in out:
    v = w['views'].get('d1440-light') or w['views'].get('p1440-light'); m = w['views'].get('m390-light') or w['views'].get('p800-light'); m3 = w['views'].get('m320-light'); t = w['views'].get('t768-light'); dk = (w['views'].get('d1440-dark') or w['views'].get('p1440-dark') or w['views'].get('m390-dark'))
    b = v if v and 'error' not in v else m
    if not b or 'error' in b: L.append(f"| {w['id']} | {w['type']} | не открылось: {(b or {}).get('error', '')} |" + ' |' * (len(H) - 3)); continue
    a = b['actions']
    wd = ' / '.join(n(x['width']) if x and 'error' not in x else '×' for x in (v, m, m3))
    pads = ('container ' + b['containerPad']) if (b['containerPad'] and b['containerPad'] != '0/0/0/0' and b['bodyPad'] in ('—', '0/0/0/0')) else None
    L.append('| ' + ' | '.join([
        w['id'], w['type'], wd, b['radius'].replace('px', ''), pads or b['headerPad'], '—' if pads else b['bodyPad'], '—' if pads else b['footerPad'],
        a['in'] if a else '—', n(a['fromLastContent']) if a and a['fromLastContent'] is not None else '—', ', '.join(n(g) for g in a['gaps']) if a and a['gaps'] else '—',
        ' / '.join(cell_bottom(x) for x in (v, t, m, m3)), 'нет' if not b['safeArea'] else 'есть',
        f"{b['dividers'].get('headerBottom') or '—'} / {b['dividers'].get('footerTop') or '—'}", f"{b['surface']} / {dk['surface'] if dk and 'error' not in dk else '?'}",
        ('градиент #00204e 52%→100%' if b['overlay'] and 'gradient' in b['overlay'] else ('#003366 20%' if b['overlay'] and '0.2)' in b['overlay'] else (b['overlay'] or 'нет'))) + (' + blur 8' if b['overlayBlur'] and 'blur' in b['overlayBlur'] else ''),
        (f"{b['close']['size']}, {n(b['close']['fromTop'])}/{n(b['close']['fromRight'])}" + (' снаружи слева' if b['close']['outside'] else '')) if b['close'] else 'нет',
        '/'.join(n(h) for h in a['heights']) if a else '—', (f"{a['align']}, {a['layout']}: " + ' → '.join(a['order'])) if a else '—', place(m) if m and 'error' not in m else '×']) + ' |')
open(os.path.join(ROOT, 'data', 'table.md'), 'w').write('\n'.join(L) + '\n')
print(len(out), 'windows;', sum(len(w['views']) for w in out), 'views;', sum(1 for w in out for v in w['views'].values() if 'error' in v), 'errors')
