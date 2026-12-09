#!/usr/bin/env python3
"""Step 5. Channel matrix HTML -> Markdown -> llms.txt -> llms-full.txt -> MCP for a fixed sample
(15 UI pages, 10 SDK pages). Needs routes.json, cache/, mcp_dump/ (steps 1 and 4). Writes channels.csv."""
import json, re, os, csv, hashlib, importlib.util
DIR = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('parity', os.path.join(DIR, '02_parity.py'))
src = open(os.path.join(DIR, '02_parity.py')).read().replace('\nmain()\n', '\n')
P = {'__file__': os.path.join(DIR, '02_parity.py')}
exec(compile(src, '02_parity.py', 'exec'), P)
cached, html_info, md_info, norm = P['cached'], P['html_info'], P['md_info'], P['norm']

SAMPLE = {
    'ui': ['components/modal', 'components/slideover', 'components/drawer', 'components/button', 'components/table',
           'components/form', 'components/navigation-menu', 'components/dashboard-sidebar', 'components/editor',
           'components/input', 'components/select', 'components/toast',
           'getting-started/installation/nuxt', 'getting-started/installation/vue', 'composables/use-overlay'],
    'sdk': ['getting-started/installation/vue', 'getting-started/installation/nuxt', 'entry-points/frame', 'entry-points/hook',
            'actions/call', 'actions/batch', 'actions/fetch-list', 'tools/limiters', 'actions/errors', 'tools/error-codes'],
}
BASE = {'ui': 'https://b24-ui.bx-shef.by', 'sdk': 'https://b24-js-sdk.bx-shef.by'}
HOST = {'ui': 'b24-ui', 'sdk': 'b24-js-sdk'}


def signature(md):
    """First ```ts-type block (SDK method signature) or, failing that, first code block; whitespace-free."""
    m = re.search(r'```ts-type[^\n]*\n(.*?)\n```', md, re.S) or re.search(r'```[^\n]*\n(.*?)\n```', md, re.S)
    return re.sub(r'\s+', '', m.group(1)) if m else ''


def fm(md, key):
    m = re.search(r'^' + key + r': "(.*)"$', md, re.M)
    return json.loads('"' + m.group(1) + '"') if m else ''


rows = []
for site, pages in SAMPLE.items():
    llms = open(os.path.join(DIR, HOST[site] + '.llms.txt'), encoding='utf-8').read()
    full = open(os.path.join(DIR, HOST[site] + '.llms-full.txt'), encoding='utf-8').read()
    sections = re.split(r'\n---\n\n+(?=# )', '\n---\n\n' + full)
    for p in pages:
        hurl = f'{BASE[site]}/docs/{p}' + ('/' if site == 'ui' else '')
        murl = f'{BASE[site]}/raw/docs/{p}.md'
        html, md = cached(hurl), cached(murl)
        H = html_info(html, site); M = md_info(md, site, BASE[site])
        title, desc = fm(md, 'title'), fm(md, 'description')
        h1_html = H['headings'][0][1] if H['headings'] else ''
        h1_md = M['headings'][0][1] if M['headings'] else ''
        # llms.txt
        lm = re.search(r'- \[([^\]]*)\]\(' + re.escape(murl) + r'\)', llms)
        # llms-full: section with same H1 and same description blockquote
        cand = [s for s in sections if s.startswith('# ' + title + '\n')]
        exact = [s for s in cand if ('> ' + desc[:60]) in s[:len(title) + len(desc) + 200]]
        sec = exact[0] if exact else ''
        Ms = md_info('---\n---\n' + sec, site, BASE[site]) if sec else None
        # MCP
        mf = os.path.join(DIR, 'mcp_dump', f"{site}__page__docs__{p.replace('/', '__')}.md")
        mcp = open(mf, encoding='utf-8').read() if os.path.exists(mf) else ''
        Mm = md_info(mcp, site, BASE[site]) if mcp else None
        mcp_h1 = Mm['headings'][0][1] if Mm and Mm['headings'] else ''
        meta_props = ''
        comp = ''.join(w.capitalize() for w in p.split('/')[-1].split('-'))
        metaf = os.path.join(DIR, 'mcp_dump', f'ui__metadata__{comp}.md')
        if site == 'ui' and os.path.exists(metaf):
            try:
                meta_props = len(json.load(open(metaf))['metadata']['props'])
            except Exception as e:
                meta_props = 'parse-error'
        sig = signature(md) if site == 'sdk' else ''
        htext = re.sub(r'\s+', '', __import__('bs4').BeautifulSoup(html, 'lxml').get_text()) if sig else ''
        rows.append({
            'site': site, 'page': '/docs/' + p,
            'html_status': 200 if html else 'missing', 'html_bytes': len(html.encode()), 'html_tokens~': len(html.encode()) // 4, 'html_h1': h1_html,
            'html_props_rows': len(H['props']) if site == 'ui' else '',
            'md_bytes': len(md.encode()), 'md_tokens~': len(md.encode()) // 4, 'md_h1': h1_md, 'md_title_eq_html': 'y' if h1_md == h1_html else 'n',
            'md_props': len(M['props']) if site == 'ui' else '',
            'llms_txt_listed': 'y' if lm else 'n', 'llms_txt_title': lm.group(1) if lm else '',
            'llms_txt_title_eq': ('y' if norm(lm.group(1)) == h1_md else 'n') if lm else '',
            'llms_full_sections_same_h1': len(cand), 'llms_full_found': 'y' if sec else 'n',
            'llms_full_bytes': len(sec.encode()) if sec else '', 'llms_full_tokens~': len(sec.encode()) // 4 if sec else '',
            'llms_full_props': (len(Ms['props']) if site == 'ui' else '') if Ms else '',
            'mcp_page_bytes': len(mcp.encode()), 'mcp_page_tokens~': len(mcp.encode()) // 4, 'mcp_h1': mcp_h1,
            'mcp_title_eq': 'y' if mcp_h1 == h1_md else 'n', 'mcp_page_props': (len(Mm['props']) if site == 'ui' else '') if Mm else '',
            'mcp_metadata_props': meta_props,
            'sdk_signature_md': sig[:80],
            'sig_in_html': ('y' if sig in htext else 'n') if sig else '',
            'sig_in_llms_full': ('y' if sig in re.sub(r'\s+', '', sec) else 'n') if sig else '',
            'sig_in_mcp': ('y' if sig in re.sub(r'\s+', '', mcp) else 'n') if sig else '',
            'md_garbage_kinds': ';'.join(f'{k}={len(v)}' for k, v in M['garbage'].items()),
            'llms_full_garbage_kinds': ';'.join(f'{k}={len(v)}' for k, v in Ms['garbage'].items()) if Ms else '',
        })
cols = list(rows[0].keys())
with open(os.path.join(DIR, 'channels.csv'), 'w', newline='') as f:
    w = csv.DictWriter(f, cols); w.writeheader(); w.writerows(rows)
for r in rows:
    print(r['site'], r['page'], '| html', r['html_bytes'], r['html_props_rows'], '| md', r['md_bytes'], r['md_props'], r['md_title_eq_html'], '| llms', r['llms_txt_listed'], r['llms_txt_title_eq'],
          '| full', r['llms_full_found'], r['llms_full_sections_same_h1'], r['llms_full_bytes'], r['llms_full_props'], '| mcp', r['mcp_page_bytes'], r['mcp_title_eq'], r['mcp_page_props'], r['mcp_metadata_props'],
          '| sig', r['sig_in_html'], r['sig_in_llms_full'], r['sig_in_mcp'], '|', r['md_garbage_kinds'], '|F', r['llms_full_garbage_kinds'])
