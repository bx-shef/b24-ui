#!/usr/bin/env python3
"""Step 2. HTML <-> Markdown parity for EVERY page pair of routes.json (run 01_collect.mjs first).
Reads cached bodies via `node show.mjs`-compatible cache (sha1 of 'GET <url>').
Writes parity.json, parity.md, md_links.json (internal links found in Markdown, to be checked by 03_links.mjs).
"""
import json, re, hashlib, os, sys, collections
from bs4 import BeautifulSoup

DIR = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(DIR, 'cache')


def cached(url):
    k = hashlib.sha1(('GET ' + url).encode()).hexdigest()
    try:
        return open(os.path.join(CACHE, k + '.body'), encoding='utf-8', errors='replace').read()
    except FileNotFoundError:
        return ''


def norm(t):
    t = re.sub(r'[`*_]', '', t)
    t = re.sub(r'\\([<>\[\]])', r'\1', t)
    t = t.replace('&lt;', '<').replace('&gt;', '>').replace('&amp;', '&')
    t = re.sub(r'\{[^{}]*=[^{}]*\}', '', t)  # attribute leak is reported separately as garbage
    return re.sub(r'\s+', '', t).strip().lower()


FENCE = re.compile(r'^(`{3,}|~{3,})(.*)$')


def split_md(md):
    """Return (prose_lines[(lineno, text)], code_blocks[(lineno, info, body)], frontmatter)."""
    fm = ''
    lines = md.split('\n')
    start = 0
    if lines and lines[0] == '---':
        for i in range(1, min(len(lines), 40)):
            if lines[i] == '---':
                fm = '\n'.join(lines[1:i]); start = i + 1; break
    prose, blocks = [], []
    cur = None
    for n in range(start, len(lines)):
        ln = lines[n]
        m = FENCE.match(ln.lstrip(' >'))
        if cur is None:
            if m:
                cur = [n + 1, m.group(2), [], m.group(1)]
            else:
                prose.append((n + 1, ln))
        else:
            if m and m.group(1)[0] == cur[3][0] and len(m.group(1)) >= len(cur[3]) and not m.group(2).strip():
                blocks.append((cur[0], cur[1], '\n'.join(cur[2]))); cur = None
            else:
                cur[2].append(ln)
    unclosed = cur is not None
    if cur is not None:
        blocks.append((cur[0], cur[1], '\n'.join(cur[2])))
    return prose, blocks, fm, unclosed


GARBAGE = [
    ('mdc_block_open', re.compile(r'^\s*:{2,}[a-z][\w-]*')),
    ('mdc_block_close', re.compile(r'^\s*:{2,}\s*$')),
    ('mdc_inline_component', re.compile(r'(?<![\w:`/])::?[a-z][a-z0-9]*(?:-[a-z0-9]+)+(?:\{[^}]*\})?(?![\w/])')),
    ('mustache', re.compile(r'\{\{')),
    ('raw_component_tag', re.compile(r'</?(component-[a-z]+|code-group|code-preview|framework-only|field-group|card-group|accordion-item|tabs-item|callout|prose-[a-z]+|b24-[a-z-]+|u-[a-z-]+|template|slot)\b', re.I)),
    ('prose_prop', re.compile(r':prose\b')),
    ('attr_leak', re.compile(r'\{[^{}\n]*\b(?:className|class|style|rel|target|lang|language|meta|filename|v-slot)[^{}\n]*=[^{}\n]*\}|\]\{[.#][^}]*\}')),
    ('html_comment', re.compile(r'<!--')),
    ('br_placeholder', re.compile(r'%br>?%')),
    ('code_block_placeholder', re.compile(r'__CODE_BLOCK_\d+__')),
    ('object_object', re.compile(r'\[object Object\]')),
    ('empty_link', re.compile(r'\]\(\s*\)')),
    ('slot_marker', re.compile(r'^\s*#[a-z][\w-]*\s*$')),
    ('other_html_tag', re.compile(r'</?[a-z][a-z0-9-]*(?:\s[^<>]*)?/?>')),
]
LINK = re.compile(r'(!?)\[((?:[^\[\]]|\[[^\]]*\])*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)')
AUTOLINK = re.compile(r'<(https?://[^>\s]+)>')
STALE = re.compile(r'@bitrix24/[\w.-]+')
INSTALL_CTX = re.compile(r'\b(npm|pnpm|yarn|bun|npx|deno)\b.*\b(add|install|i|create|dlx|exec)\b|from\s+[\'"]@bitrix24/|import\([\'"]@bitrix24/|require\([\'"]@bitrix24/|modules:\s*\[|unpkg\.com|jsdelivr|"@bitrix24/[\w.-]+"\s*:')
PKGVER = re.compile(r'(@bxshefby/[\w.-]+)@(\d+\.\d+\.\d+[\w.-]*|\^?\d[\w.^~-]*|latest|next)')


def html_info(html, site):
    soup = BeautifulSoup(html, 'lxml')
    # drop live demo previews: headings/tables inside rendered examples are not documentation structure
    mains = soup.find_all('main')
    root = mains[0] if mains else soup
    for bad in root.find_all(['aside', 'nav']):
        bad.decompose()
    h1 = soup.find('h1')
    heads = []
    if h1:
        for bad in h1.find_all(['button', 'svg', 'span']):
            bad.decompose()
        heads.append((1, norm(h1.get_text(' ')), ''))
    for h in root.find_all(['h2', 'h3']):
        hid = h.get('id')
        if not hid:
            continue
        if not h.find('a', href='#' + hid) and not h.find('a', href=re.compile('#')):
            continue
        heads.append((int(h.name[1]), norm(h.get_text(' ')), hid))
    pres = [p for p in root.find_all('pre') if not p.find_parent(class_='vue-only')]
    vue_code = [e for e in root.select('.vue-only') if e.name == 'pre' or e.find('pre')]
    nuxt_code = [e for e in root.select('.nuxt-only') if e.name == 'pre' or e.find('pre')]
    tables = root.find_all('table')

    def section(hid):
        h = root.find(['h2', 'h3'], id=hid)
        return h

    api = {}
    for key in ('props', 'slots', 'emits', 'theme', 'api'):
        api[key] = section(key) is not None
    prop_names, slot_names, emit_names = [], [], []
    api_tables = 0

    def rows_after(hid):
        h = section(hid)
        names = []
        nt = 0
        if not h:
            return names, nt
        for sib in h.find_all_next():
            if sib.name in ('h2', 'h3') and sib.get('id'):
                break
            if sib.name == 'table':
                nt += 1
                tb = sib.find('tbody')
                for tr in (tb.find_all('tr', recursive=False) if tb else []):
                    td = tr.find('td')
                    c = td.find('code') if td else None
                    names.append((c or td).get_text().strip() if td else '')
        return names, nt
    prop_names, n1 = rows_after('props')
    slot_names, n2 = rows_after('slots')
    emit_names, n3 = rows_after('emits')
    api_tables = n1 + n2 + n3
    return {
        'title': (soup.title.get_text().strip() if soup.title else ''),
        'code_texts': [re.sub(r'\s+', '', p.get_text()) for p in root.find_all('pre')],
        'headings': heads, 'code_blocks': len(pres), 'tables': len(tables), 'api_tables': api_tables,
        'api': api, 'props': prop_names, 'slots': slot_names, 'emits': emit_names,
        'nuxt_only': len(root.select('.nuxt-only')), 'vue_only': len(root.select('.vue-only')),
        'vue_code': len(vue_code), 'nuxt_code': len(nuxt_code),
        'v2_only': len(root.select('.rest-api-ver2-only')), 'v3_only': len(root.select('.rest-api-ver3-only')),
        'images': len([i for i in root.find_all('img') if not (i.get('src') or '').startswith('data:')]),
    }


def iface_members(body, suffix):
    """Members of every `interface XxxSuffix {` in a ts block (depth-1 lines, JSDoc skipped)."""
    out = []
    inside = False
    comment = False
    for ln in body.split('\n'):
        if not inside:
            if re.match(r'^interface\s+\w*' + suffix + r'\s*\{', ln):
                inside = True
            continue
        st = ln.strip()
        if comment:
            if '*/' in st:
                comment = False
            continue
        if st.startswith('/*'):
            comment = '*/' not in st
            continue
        if ln == '}':
            inside = False
            continue
        mm = re.match(r'^  (?![ */])["\']?([\w$:.-]+?)["\']?\??\s*(?::|\()', ln)
        if mm:
            out.append(mm.group(1))
    return out


def md_info(md, site, base):
    prose, blocks, fm, unclosed = split_md(md)
    heads = []
    for n, ln in prose:
        m = re.match(r'^(#{1,3})\s+(.*?)\s*#*$', ln)
        if m:
            heads.append((len(m.group(1)), norm(m.group(2)), n))
    def slug(t):
        t = re.sub(r'[`*_]', '', t).strip().lower()
        t = re.sub(r'[^\w\s-]', '', t, flags=re.U)
        return re.sub(r'\s', '-', t)
    slugs = [slug(m.group(2)) for n, ln in prose for m in [re.match(r'^(#{1,6})\s+(.*?)\s*#*$', ln)] if m]
    sitemap_footer = bool(heads and heads[-1][1] in ('sitemap', 'картасайта'))
    if sitemap_footer:
        heads = heads[:-1]
    tables = sum(1 for n, ln in prose if re.match(r'^\s*(>\s*)*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$', ln))
    garbage = collections.defaultdict(list)
    for n, ln in prose:
        probe = re.sub(r'`[^`]*`', '``', ln)  # inline code may legitimately show syntax
        for name, rx in GARBAGE:
            m = rx.search(ln if name == 'attr_leak' else probe)
            if m:
                if name == 'mdc_inline_component' and re.search(r'https?:|\bi-bx24|bx24:', m.group(0)):
                    continue
                garbage[name].append([n, ln.strip()[:160]])
    fm_leak = []
    for n, ln in prose[:15]:
        if re.match(r'^(title|description|navigation|links|category|framework|badge):\s', ln):
            fm_leak.append([n, ln[:120]])
    if fm_leak:
        garbage['frontmatter_leak'] = fm_leak
    for n, info, body in blocks:
        if '[object Object]' in body or re.search(r'__CODE_BLOCK_\d+__', body):
            garbage['object_object_in_code'].append([n, info])
    for n, ln in enumerate(md.split('\n'), 1):
        st = ln.rstrip()
        m = re.search(r'`{3}\w*$', st)
        if m and not re.search(r'`{4,}\w*$', st) and st[:m.start()].strip(' >') != '':
            garbage['glued_code_fence'].append([n, st[-120:]])
    for n, info, body in blocks:
        k = len(re.findall(r'^\| --- \|', body, re.M))
        if k and info.strip().split(' ')[0] in ('vue', 'html'):
            garbage['html_table_rewritten_inside_code'].append([n, f'{k} table(s) in ```{info}'])
    if unclosed:
        garbage['unclosed_code_fence'].append([blocks[-1][0], blocks[-1][1]])
    links = []
    for n, ln in prose:
        probe = re.sub(r'`[^`]*`', lambda m: ' ' * len(m.group(0)), ln)
        for m in LINK.finditer(probe):
            links.append({'line': n, 'img': bool(m.group(1)), 'href': m.group(3)})
        for m in AUTOLINK.finditer(probe):
            links.append({'line': n, 'img': False, 'href': m.group(1)})
    stale = []
    allpkg = collections.Counter()
    vers = []
    for n, ln in [(n, l) for n, l in prose] + [(bn + i + 1, l) for bn, info, body in blocks for i, l in enumerate(body.split('\n'))]:
        for m in STALE.finditer(ln):
            stale.append({'line': n, 'pkg': m.group(0), 'install_ctx': bool(INSTALL_CTX.search(ln)), 'text': ln.strip()[:160]})
        for m in re.finditer(r'@bxshefby/[\w-]+', ln):
            allpkg[m.group(0)] += 1
        for m in PKGVER.finditer(ln):
            vers.append([n, m.group(1), m.group(2)])
    all_ts = '\n'.join(b for _, info, b in blocks if info.strip().split(' ')[0] in ('ts', 'typescript'))
    props = iface_members(all_ts, 'Props')
    slots = iface_members(all_ts, 'Slots')
    emits = iface_members(all_ts, 'Emits')
    hn = [h[1] for h in heads]
    theme = any(re.search(r'app\.config\.ts|vite\.config\.ts', info) for _, info, _ in blocks) and any(h in ('тема', 'theme') for h in hn)
    return {
        'code_texts': [[n, re.sub(r'\s+', '', b)] for n, info, b in blocks if info.strip().split(' ')[0] in ('vue', 'html', 'bash', 'sh', 'json', 'js', 'css', 'mdc', 'md', 'yaml', 'yml', 'tsx', 'jsx') or (info.strip().split(' ')[0] in ('ts', 'typescript') and not re.match(r'\s*/\*\*\s*\*\s*(Props|Slots|Emitted)', b) and 'app.config.ts' not in info)],
        'frontmatter': fm, 'slugs': slugs, 'headings': heads, 'code_blocks': len(blocks), 'tables': tables,
        'sitemap_footer': sitemap_footer, 'garbage': garbage, 'links': links, 'stale_bitrix24': stale,
        'bxshefby': dict(allpkg), 'versions': vers,
        'props': props, 'slots': slots, 'emits': emits,
        'has_props_iface': bool(re.search(r'interface\s+\w*Props\s*\{', all_ts)),
        'has_slots_iface': bool(re.search(r'interface\s+\w*Slots\s*\{', all_ts)),
        'has_emits_iface': bool(re.search(r'interface\s+\w*Emits\s*\{', all_ts)),
        'no_events_text': 'No events available for this component.' in md,
        'has_theme': theme,
        'nuxt_label': len(re.findall(r'^\*\*Nuxt:\*\*', md, re.M)), 'vue_label': len(re.findall(r'^\*\*Vue:\*\*', md, re.M)),
        'v2_label': len(re.findall(r'^\*\*REST API v2\*\*', md, re.M)), 'v3_label': len(re.findall(r'^\*\*REST API v3\*\*', md, re.M)),
        'images': sum(1 for l in links if l['img']),
    }


def main():
    routes = json.load(open(os.path.join(DIR, 'routes.json')))
    out = []
    link_index = collections.defaultdict(list)
    for r in routes:
        if r['html_status'] != 200 or r['md_ok'] != 'y':
            continue
        base = re.match(r'https://[^/]+', r['html_url']).group(0)
        html = cached(r['html_url']); md = cached(r['md_url'])
        H = html_info(html, r['site']); M = md_info(md, r['site'], base)
        hh = [(l, t) for l, t, _ in H['headings']]
        mh = [(l, t) for l, t, _ in M['headings']]
        only_html = [x for x in hh if x not in mh]
        only_md = [x for x in mh if x not in hh]
        is_component = '/docs/components/' in r['html_url']
        issues = []
        if hh and mh and hh[0][1] != mh[0][1]:
            issues.append('h1_mismatch')
        if only_html:
            issues.append('headings_missing_in_md')
        if only_md:
            issues.append('headings_extra_in_md')
        if not only_html and not only_md and hh != mh:
            issues.append('heading_order_differs')
        # In HTML props/slots/emits are tables; in Markdown each becomes one ```ts interface block.
        # The Theme block is client-rendered in HTML (no <pre> in SSR) but is one block in Markdown.
        expected_md_code = H['code_blocks'] + H['api_tables'] + (1 if (is_component and H['api']['theme'] and M['has_theme']) else 0)
        hset = set(H['code_texts'])
        code_text_diff = [b for b in M['code_texts'] if b[1] not in hset]
        if code_text_diff:
            issues.append('code_text_differs')
        if expected_md_code != M['code_blocks']:
            issues.append('code_block_count_differs')
        html_prose_tables = H['tables'] - H['api_tables']
        if html_prose_tables != M['tables']:
            issues.append('table_count_differs')
        api = None
        if is_component:
            api = {
                'html': H['api'],
                'md': {'props': M['has_props_iface'], 'slots': M['has_slots_iface'], 'emits': M['has_emits_iface'] or M['no_events_text'], 'theme': M['has_theme']},
                'props_rows_html': len(H['props']), 'props_members_md': len(M['props']),
                'props_only_html': sorted(set(H['props']) - set(M['props'])), 'props_only_md': sorted(set(M['props']) - set(H['props'])),
                'slots_rows_html': len(H['slots']), 'slots_members_md': len(M['slots']),
                'emits_rows_html': len(H['emits']), 'emits_members_md': len(M['emits']),
            }
            for k in ('props', 'slots', 'emits', 'theme'):
                if H['api'][k] and not api['md'][k]:
                    issues.append(f'api_{k}_missing_in_md')
            if H['api']['props'] and len(H['props']) != len(M['props']):
                issues.append('props_count_differs')
            if H['api']['slots'] and len(H['slots']) != len(M['slots']):
                issues.append('slots_count_differs')
            if H['api']['emits'] and len(H['emits']) != len(M['emits']):
                issues.append('emits_count_differs')
        fw = {'html_nuxt_only': H['nuxt_only'], 'html_vue_only': H['vue_only'], 'html_vue_code_variants': H['vue_code'], 'html_nuxt_code_variants': H['nuxt_code'], 'md_nuxt_label': M['nuxt_label'], 'md_vue_label': M['vue_label'],
              'html_v2_only': H['v2_only'], 'html_v3_only': H['v3_only'], 'md_v2_label': M['v2_label'], 'md_v3_label': M['v3_label']}
        if H['vue_only'] > M['vue_label'] or H['nuxt_only'] < M['nuxt_label']:
            issues.append('vue_variant_missing_in_md')
        if (H['v2_only'] > 0) != (M['v2_label'] > 0) or (H['v3_only'] > 0) != (M['v3_label'] > 0):
            issues.append('restapi_variant_missing')
        if M['garbage']:
            issues.append('md_garbage')
        if any(s['install_ctx'] for s in M['stale_bitrix24']):
            issues.append('stale_bitrix24_install')
        rel = [l for l in M['links'] if not re.match(r'^(https?:|mailto:|tel:)', l['href'])]
        slugs = set(M['slugs'])
        from urllib.parse import unquote
        bad_anchor = [l for l in rel if l['href'].startswith('#') and unquote(l['href'][1:]).lower() not in slugs]
        if [l for l in rel if not l['href'].startswith('#') and l['href'] != '/sitemap.md']:
            issues.append('relative_links')
        if bad_anchor:
            issues.append('inpage_anchor_not_in_md')
        for l in M['links']:
            link_index[l['href']].append([r['md_url'], l['line'], l['img']])
        out.append({
            'site': r['site'], 'html_url': r['html_url'], 'md_url': r['md_url'], 'is_component': is_component,
            'html_bytes': len(html.encode()), 'md_bytes': len(md.encode()),
            'h1_html': hh[0][1] if hh else '', 'h1_md': mh[0][1] if mh else '',
            'headings_html': len(hh), 'headings_md': len(mh), 'headings_only_html': only_html, 'headings_only_md': only_md,
            'code_text_diff_blocks': len(code_text_diff), 'code_text_diff_lines': [b[0] for b in code_text_diff][:40], 'code_text_compared': len(M['code_texts']),
            'code_blocks_html': H['code_blocks'], 'code_blocks_md_expected': expected_md_code, 'code_blocks_md': M['code_blocks'],
            'tables_html_total': H['tables'], 'tables_html_api': H['api_tables'], 'tables_md': M['tables'],
            'images_html': H['images'], 'images_md': M['images'],
            'bad_anchors': bad_anchor, 'api': api, 'framework': fw, 'garbage': M['garbage'], 'relative_links': rel,
            'links_total': len(M['links']), 'stale_bitrix24': M['stale_bitrix24'], 'bxshefby': M['bxshefby'], 'versions': M['versions'],
            'sitemap_footer': M['sitemap_footer'], 'frontmatter': M['frontmatter'], 'issues': issues,
        })
    json.dump(out, open(os.path.join(DIR, 'parity.json'), 'w'), ensure_ascii=False, indent=1)
    json.dump(link_index, open(os.path.join(DIR, 'md_links.json'), 'w'), ensure_ascii=False, indent=1)

    # ---- parity.md
    L = ['# HTML ↔ Markdown parity', '', '> Generated by 02_parity.py from cached responses (01_collect.mjs). Scope: **every** page pair with HTML 200 and a real Markdown body (not a sample).', ''] + [
        '## How to read', '',
        '- md URL = `<base>/raw<html path without trailing slash>.md` (site root: `/raw/index.md`).',
        '- Headings: H1 + H2/H3 that carry an `id` in the HTML article vs `#`..`###` outside code fences in Markdown; the trailing `## Sitemap` / `## Карта сайта` footer of the Markdown is ignored; whitespace and badges are ignored.',
        '- Code blocks: HTML `<pre>` (Vue-only duplicates of an example counted once) + API tables + Theme block vs fenced blocks in Markdown: in Markdown Props/Slots/Emits are `ts` interfaces, not tables, and Theme is client-rendered in HTML.',
        '- Tables: HTML tables outside the API section vs pipe tables in Markdown. HTML counts include tables drawn by live demos (Calendar, Table, PricingTable...), so `table_count_differs` needs a manual look.',
        '- props html/md: rows of the Props table vs members of `interface *Props` in Markdown.',
        '- `vue_variant_missing_in_md`: HTML carries `.vue-only` blocks (mostly a second, Vue variant of example code) and Markdown has fewer `**Vue:**` labels.',
        '- `code_text_differs`: a Markdown code block has no whitespace-insensitive twin among HTML `<pre>`; the checker does not strip `> ` of blocks nested in callouts, so part of these are checker artefacts (see REPORT.md).',
        '- `md_garbage`: leftovers outside code fences, by kind, with line numbers in parity.json -> garbage.',
        '- External links are not fetched; internal ones are checked by 03_links.mjs (links.csv).', '']
    for site in ('ui', 'sdk'):
        rows = [o for o in out if o['site'] == site]
        cnt = collections.Counter(i for o in rows for i in o['issues'])
        L += [f'## {site}: {len(rows)} page pairs, {sum(1 for o in rows if o["is_component"])} component pages', '', '| check | pages with deviation |', '| --- | --- |']
        for k, v in sorted(cnt.items(), key=lambda x: -x[1]):
            L.append(f'| {k} | {v} |')
        L.append(f'| (no deviation at all) | {sum(1 for o in rows if not o["issues"])} |')
        L.append('')
        g = collections.Counter()
        for o in rows:
            for k, v in o['garbage'].items():
                g[k] += len(v)
        L += ['Garbage occurrences in Markdown (outside code fences): ' + (', '.join(f'{k}={v}' for k, v in g.most_common()) or 'none'), '']
        L += ['| page | H1 eq | headings html/md | code html(+api tables)/md | tables html(prose)/md | props html/md | slots html/md | emits html/md | issues |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |']
        for o in rows:
            a = o['api']
            p = f"{a['props_rows_html']}/{a['props_members_md']}" if a else '-'
            s = f"{a['slots_rows_html']}/{a['slots_members_md']}" if a else '-'
            e = f"{a['emits_rows_html']}/{a['emits_members_md']}" if a else '-'
            path = re.sub(r'https://[^/]+', '', o['html_url'])
            L.append(f"| {path} | {'y' if o['h1_html'] == o['h1_md'] else 'N'} | {o['headings_html']}/{o['headings_md']} | {o['code_blocks_html']}+{o['tables_html_api']}/{o['code_blocks_md']} | {o['tables_html_total'] - o['tables_html_api']}/{o['tables_md']} | {p} | {s} | {e} | {', '.join(o['issues'])} |")
        L.append('')
    open(os.path.join(DIR, 'parity.md'), 'w').write('\n'.join(L) + '\n')
    for site in ('ui', 'sdk'):
        rows = [o for o in out if o['site'] == site]
        print(site, len(rows), collections.Counter(i for o in rows for i in o['issues']).most_common())


main()
