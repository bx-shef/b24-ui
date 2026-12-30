"""Check the template's public SEO contract against the local Docker image."""
import re
import struct
import sys
import zlib
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, build_opener
from xml.etree import ElementTree

server, site = sys.argv[1:]
origin = f"https://{site}.templates.bx-shef.by"
if not re.fullmatch(r"[a-z0-9-]+", site) or not re.fullmatch(r"http://127\.0\.0\.1:[0-9]+", server):
    sys.exit("Expected loopback Docker address and template id")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


opener = build_opener(ProxyHandler({}), NoRedirect())
cache = {}


def read(url, mime):
    if not url.startswith(origin + "/") or urlsplit(url).fragment:
        sys.exit(f"Unexpected URL: {url}")
    if url not in cache:
        with opener.open(server + url[len(origin):], timeout=15) as response:
            data = response.read(4_000_001)
            if response.status != 200 or not 0 < len(data) <= 4_000_000:
                sys.exit(f"Invalid response: {url}")
            if len(cache) >= 12:
                cache.clear()
            cache[url] = response.headers.get_content_type(), data
    actual, data = cache[url]
    allowed = mime if isinstance(mime, tuple) else (mime,)
    if actual not in allowed and not (mime == "image/" and actual.startswith(mime)):
        sys.exit(f"{url}: expected {mime}, got {actual}")
    return data


class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = {}
        self.in_head = False

    def handle_starttag(self, tag, attrs):
        if tag == "head":
            self.in_head = True
        if not self.in_head:
            return
        fields = dict(attrs)
        field = fields.get("property") if tag == "meta" else fields.get("rel")
        if field in ("canonical", "og:url") and field in self.tags:
            sys.exit(f"Duplicate {field}")
        if tag == "meta":
            self.tags[fields.get("property") or fields.get("name")] = fields.get("content")
        if tag == "link":
            self.tags[fields.get("rel")] = fields.get("href")

    def handle_endtag(self, tag):
        if tag == "head":
            self.in_head = False


def check_preview(png, url):
    # Check dimensions and the compressed image stream without rendering untrusted images.
    header = bytes.fromhex("89504e470d0a1a0a 0000000d") + b"IHDR" + struct.pack(">II", 1200, 630)
    if not png.startswith(header):
        sys.exit(f"{url}: expected 1200×630 PNG")
    offset = 8
    compressed = bytearray()
    while offset + 12 <= len(png):
        size, kind = struct.unpack_from(">I4s", png, offset)
        end = offset + 8 + size
        if end + 4 > len(png) or zlib.crc32(png[offset + 4:end]) != struct.unpack_from(">I", png, end)[0]:
            sys.exit(f"{url}: corrupt PNG chunk")
        if kind == b"IDAT":
            compressed.extend(png[offset + 8:end])
        offset = end + 4
        if kind == b"IEND":
            if size or offset != len(png):
                sys.exit(f"{url}: invalid PNG end")
            stream = zlib.decompressobj()
            if not stream.decompress(compressed, 7_000_000) or not stream.eof or stream.unused_data:
                sys.exit(f"{url}: invalid PNG data")
            return
    sys.exit(f"{url}: missing PNG end")


for filename in ("llms.txt", "llms-full.txt", "robots.txt"):
    body = read(origin + "/" + filename, "text/plain").decode("utf-8")
    directive = r"(?im)^sitemap:[ \t]*" + re.escape(origin + "/sitemap.xml") + r"\s*$"
    if not body.strip() or (filename == "robots.txt" and not re.search(directive, body)):
        sys.exit(f"Check {filename}")

xml = read(origin + "/sitemap.xml", ("application/xml", "text/xml"))
if b"<!DOCTYPE" in xml:
    sys.exit("Unexpected sitemap declaration")
root = ElementTree.fromstring(xml.decode("utf-8"))
namespace = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
if root.tag != namespace + "urlset":
    sys.exit("Invalid sitemap root")
urls = root.findall(f"{namespace}url/{namespace}loc")
if len(root) != len(urls):
    sys.exit("Missing sitemap location")
if not 0 < len(urls) <= 100:
    sys.exit("Expected 1–100 sitemap URLs")
for entry in urls:
    url = entry.text.strip()
    if urlsplit(url).path.endswith("/") and url != origin + "/":
        sys.exit(f"Unexpected trailing slash: {url}")
    head = Head()
    head.feed(read(url, "text/html").decode("utf-8"))
    head.close()
    tags = head.tags
    for field in ("description", "theme-color", "og:title", "og:description", "og:image", "icon", "apple-touch-icon"):
        if not tags.get(field):
            sys.exit(f"{url}: missing {field}")
    for field in ("description", "og:description"):
        if not tags.get(field, "").startswith("Демонстрация шаблона."):
            sys.exit(f"{url}: missing demo notice in {field}")
    if tags.get("canonical") != url or tags.get("og:url") != url:
        sys.exit(f"{url}: canonical or og:url mismatch")
    for icon in ("icon", "apple-touch-icon"):
        read(urljoin(url, tags[icon]), "image/")
    check_preview(read(tags["og:image"], "image/png"), tags["og:image"])
print(f"{site}: {len(urls)} sitemap pages checked")
