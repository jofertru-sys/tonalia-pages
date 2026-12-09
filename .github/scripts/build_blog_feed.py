#!/usr/bin/env python3
"""Regenerate the static RSS file from articles linked by the blog index."""
from datetime import datetime, timezone
from email.utils import format_datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
import sys
import xml.etree.ElementTree as ET

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.canonical = None
        self.meta = {}
        self.links = []
        self.heading = []
        self.h1_open = False
        self.feed(path.read_text(encoding="utf-8"))
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "a" and a.get("href"):
            self.links.append(a["href"])
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href")
        if tag == "meta" and a.get("content"):
            self.meta[a.get("property") or a.get("name")] = a["content"]
        if tag == "h1":
            self.h1_open = True
    def handle_endtag(self, tag):
        if tag == "h1":
            self.h1_open = False
    def handle_data(self, text):
        if self.h1_open:
            self.heading.append(text)

repo = Path(__file__).resolve().parents[2]
root = repo / "public" if (repo / "public/blog/index.html").is_file() else repo
blog = root / "blog"
index = Page(blog / "index.html")
index_url = index.canonical
assert index_url and urlsplit(index_url).scheme == "https"
domain = urlsplit(index_url).netloc
title = index.meta.get("og:title") or {"tonalia.lat": "Blog TonalIA", "nahualia.lat": "Blog NahualIA"}[domain]
feed_url = urljoin(index_url, "feed.xml")
atom = "http://www.w3.org/2005/Atom"
ET.register_namespace("atom", atom)
rss = ET.Element("rss", version="2.0")
channel = ET.SubElement(rss, "channel")
for tag, value in [("title", title), ("link", index_url), ("description", index.meta["description"]), ("language", "es-MX")]:
    ET.SubElement(channel, tag).text = value
ET.SubElement(channel, f"{{{atom}}}link", href=feed_url, rel="self", type="application/rss+xml")

seen = set()
entries = []
for href in index.links:
    u = urlsplit(urljoin(index_url, href))
    if u.netloc != domain or not u.path.startswith("/blog/") or u.path == "/blog/":
        continue
    p = root / u.path.lstrip("/")
    if p.is_dir():
        p /= "index.html"
    if not p.is_file() or p.suffix != ".html":
        continue
    page = Page(p)
    target = page.canonical
    if not target or target in seen:
        continue
    assert urlsplit(target).scheme == "https" and urlsplit(target).netloc == domain, p
    assert urlsplit(target).path.startswith("/blog/"), p
    name = page.meta.get("og:title") or "".join(page.heading).strip()
    description = page.meta.get("description")
    assert name and description, p
    raw = page.meta.get("article:published_time")
    dt = datetime.fromisoformat(raw.replace("Z", "+00:00")) if raw else None
    if dt and dt.utcoffset() is None:
        dt = dt.replace(tzinfo=timezone.utc)
    entries.append((dt, target, name, description))
    seen.add(target)
minimum = datetime.min.replace(tzinfo=timezone.utc)
for dt, target, name, description in sorted(entries, key=lambda e: e[0] or minimum, reverse=True):
    item = ET.SubElement(channel, "item")
    for tag, value in [("title", name), ("link", target), ("description", description)]:
        ET.SubElement(item, tag).text = value
    ET.SubElement(item, "guid", isPermaLink="true").text = target
    if dt:
        ET.SubElement(item, "pubDate").text = format_datetime(dt)
assert entries, "No published posts linked from blog/index.html."
ET.indent(rss, space="  ")
dest = blog / "feed.xml"
result = ET.tostring(rss, encoding="utf-8", xml_declaration=True) + b"\n"
if "--check" in sys.argv[1:]:
    assert dest.exists() and dest.read_bytes() == result, "Run python3 .github/scripts/build_blog_feed.py and commit the updated feed."
else:
    dest.write_bytes(result)
print(f"{dest.relative_to(repo)}: {len(entries)} article(s)")
