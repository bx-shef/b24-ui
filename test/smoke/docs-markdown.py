"""Exercise Markdown as delivered by the built docs image (bx-shef/b24-ui#308)."""
import json
import re
from pathlib import Path
import sys
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from urllib.error import HTTPError
from urllib.parse import unquote, urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, build_opener
from xml.etree import ElementTree

server = sys.argv[1].rstrip("/")
site = sys.argv[2].rstrip("/")
internal = {urlsplit(server).netloc, urlsplit(site).netloc, "b24-ui.bx-shef.by"}


class LocalRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        target = urlsplit(newurl)
        if (target.scheme, target.netloc) != (urlsplit(server).scheme, urlsplit(server).netloc):
            raise ValueError(f"Redirect outside docs image: {req.full_url} → {newurl}")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


opener = build_opener(LocalRedirects())


def get(path):
    # Keep requests inside this image even when documents advertise production.
    if not path.startswith("/") or path.startswith("//"):
        raise ValueError(f"Expected site path, got {path}")
    with opener.open(server + path, timeout=90) as response:
        return response.headers.get_content_type(), response.read()


class Headings(HTMLParser):
    def __init__(self):
        super().__init__()
        self.sections = set()
        self.props = set()
        self.title = []
        self.in_title = False
        self.first_title_done = False

    def handle_starttag(self, tag, attrs):
        if tag == "tr" and "data-doc-prop" in dict(attrs):
            self.props.add(dict(attrs)["data-doc-prop"])
        if tag == "h1" and not self.first_title_done:
            self.in_title = True
        if tag in ("h2", "h3"):
            self.sections.add(dict(attrs).get("id"))

    def handle_endtag(self, tag):
        if tag == "h1":
            self.in_title = False
            self.first_title_done = True

    def handle_data(self, data):
        if self.in_title:
            self.title.append(data)


def prose_lines(text):
    fence = None
    for line in text.splitlines():
        stripped = re.sub(r"^(?: {0,3}> ?)+", "", line)
        match = re.match(r"^ {0,3}(`{3,}|~{3,})(.*)$", stripped)
        if match:
            marker, rest = match.groups()
            if fence is None:
                fence = marker
                continue
            if marker.startswith(fence) and not rest.strip():
                fence = None
                continue
        if fence is None:
            yield line


def inspect(path):
    raw = f"/raw{path.rstrip('/')}.md"
    content_type, body = get(raw)
    text = body.decode()
    if content_type != "text/markdown" or not text.startswith("---\n"):
        raise ValueError(f"{raw}: expected Markdown with frontmatter")
    if re.search(r"<(?:kbd\b|component-)|\bclassName=", text):
        raise ValueError(f"{raw}: contains rendered component markup")
    if path == "/docs/components/modal/" and not re.search(r"\*\*Vue:\*\*.*?from ['\"]vue['\"]", text, re.S):
        raise ValueError(f"{raw}: missing Vue example with imports")
    if path == "/docs/components/table-wrapper/" and not re.search(r"^ +<table>", text, re.M):
        raise ValueError(f"{raw}: missing HTML table in the code example")
    html = Headings()
    html.feed(get(path)[1].decode())
    if path == "/docs/components/button/":
        interface = re.search(r"^interface ButtonProps \{(.*?)^}", text, re.M | re.S)
        props = set(re.findall(r"^  ([\w$]+)\??:", interface[1], re.M)) if interface else set()
        if not {"href", "form", "color"} <= props or props != html.props:
            raise ValueError(f"{path}: differing HTML and Markdown props: {html.props ^ props}")
    if path == "/docs/components/modal/":
        interface = re.search(r"^interface ModalEmits \{(.*?)^}", text, re.M | re.S)
        events = {"after:leave", "after:enter", "close:prevent", "update:open"}
        if not interface or not events <= set(re.findall(r'^  "([^"]+)":', interface[1], re.M)):
            raise ValueError(f"{raw}: missing quoted Modal event keys")
    prose = "\n".join(prose_lines(text))
    title = re.search(r"^# (.+)$", prose, re.M)
    html_title = "".join(html.title).strip()
    if not title or not (html_title + " ").startswith(title[1] + " "):
        raise ValueError(f"{path}: Markdown title {title and title[1]!r} differs from HTML {html_title!r}")
    anchors = set(re.findall(r'<a id="([^"]+)"></a>', prose))
    # These are the public component API sections. Examples inside live previews
    # may render additional headings of their own which are not article sections.
    api = html.sections & {"props", "slots", "emits", "api", "theme"}
    if api - anchors:
        raise ValueError(f"{raw}: HTML sections missing in Markdown: {api - anchors}")
    links = set()
    for href in re.findall(r"\]\(([^\s)]+)\)", prose):
        target = urlsplit(urljoin(site + raw, href))
        if target.netloc in internal and target.scheme in ("http", "https"):
            links.add((target.path, unquote(target.fragment)))
    return raw, anchors, links


full = get("/llms-full.txt")[1].decode()
table = re.search(r"^# TableWrapper$", full, re.M)
if not table or not re.search(r"<template>\n  +<B24", full[table.end():]):
    sys.exit("llms-full.txt: TableWrapper heading or indented Vue template missing")
index = get("/llms.txt")[1].decode()
for heading in ("Сервер MCP", "Полная документация", "Примечания"):
    if f"## {heading}" not in index:
        sys.exit(f"Missing localized heading in llms.txt: {heading}")
with opener.open(server + "/", timeout=90) as home:
    if '</raw/index.md>; rel="alternate"; type="text/markdown"' not in home.headers.get("Link", ""):
        sys.exit("Home must advertise its Markdown URL")
    html = home.read().decode()
    for key in ("og:type", "og:locale"):
        if f'property="{key}"' not in html:
            sys.exit(f"Missing {key}")
if get("/raw/index.md")[0] != "text/markdown":
    sys.exit("Invalid Markdown alternate for home")
for slug in ("components/dashboard-navbar", "components/dashboard-panel", "components/error",
             "components/page-header", "components/page-hero", "typography/headers-and-text"):
    html = get(f"/docs/{slug}/")[1].decode()
    if len(re.findall(r"<h1(?:\s|>)", html)) != 1:
        sys.exit(f"Expected a single H1 for {slug}")
indexed = set(re.findall(r"/raw/docs/[^)\s]+\.md", index))
sitemap = ElementTree.fromstring(get("/sitemap.xml")[1])
paths = {urlsplit(node.text).path for node in sitemap.findall(".//{*}loc") if node.text}
# Listings can be paused while the preview pages stay public.
listed = json.loads(Path("docs/shared/showcase-visibility.json").read_text())["showcaseListed"]
slugs = {case.parent.name for case in Path("showcase").glob("*/case.json")}
xml_entries = {path for path in paths if path.startswith("/showcase/")}
md_entries = set(re.findall(r"/raw/showcase(?:/[^)\s]+)?\.md", get("/sitemap.md")[1].decode()))
expected_xml = {"/showcase/", *(f"/showcase/{slug}/" for slug in slugs)} if listed and slugs else set()
expected_md = {"/raw/showcase.md", *(f"/raw/showcase/{slug}.md" for slug in slugs)} if listed and slugs else set()
if xml_entries != expected_xml or md_entries != expected_md:
    sys.exit(f"Unexpected showcase listings: XML {xml_entries ^ expected_xml}, Markdown {md_entries ^ expected_md}")

# Every submitted case must reach the same Docker image as the site.
catalog = get("/showcase/")[1].decode()
raw_type, raw_index = get("/raw/showcase.md")
if raw_type != "text/markdown":
    sys.exit("Expected Markdown showcase index")
raw_catalog = raw_index.decode()
for slug in sorted(slugs):
    page = f"/showcase/{slug}/"
    image = f"/assets/showcase/{slug}.webp"
    raw = f"/raw/showcase/{slug}.md"
    if page not in catalog or raw not in raw_catalog:
        sys.exit(f"Missing showcase entry: {slug}")
    raw_type, body = get(raw)
    if raw_type != "text/markdown" or not body.startswith(b"# "):
        sys.exit(f"Broken showcase Markdown: {slug}")
    if image not in get(page)[1].decode() or get(image)[0] != "image/webp":
        sys.exit(f"Broken showcase page: {slug}")
for missing in ("/showcase/_not_found/", "/raw/showcase/_not_found.md"):
    try:
        get(missing)
    except HTTPError as error:
        if error.code != 404:
            raise
    else:
        sys.exit(f"Expected 404: {missing}")
paths = sorted(path for path in paths if path.startswith("/docs/"))
expected = {f"/raw{path.rstrip('/')}.md" for path in paths}
if not paths or indexed != expected:
    sys.exit(f"sitemap and llms.txt differ: {sorted(indexed ^ expected)}")
anchors = {}
sources = defaultdict(set)
with ThreadPoolExecutor(max_workers=3) as pool:
    for raw, ids, links in pool.map(inspect, paths):
        anchors[raw] = ids
        for target in links:
            sources[target].add(raw)

checked = set(anchors)
errors = []
for (path, fragment), docs in sorted(sources.items()):
    if path not in checked:
        try:
            get(path)
        except HTTPError as error:
            errors.append(f"{path}: HTTP {error.code}, linked from {sorted(docs)}")
        checked.add(path)
    if fragment and path in anchors and fragment not in anchors[path]:
        errors.append(f"{path}#{fragment}: missing target, linked from {sorted(docs)}")
if errors:
    sys.exit("\n".join(errors))
print(f"{len(paths)} HTML/Markdown pairs, {len(sources)} internal link targets with fragments")
