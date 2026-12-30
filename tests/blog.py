"""Check the built portal against the original Ghost URL inventory."""
import json
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree

from bs4 import BeautifulSoup

root = Path('dist')
origin = 'https://rdumesh.org'
live = '--live' in sys.argv
inventory = re.findall(r'^\| \[(/[^]]*)\]', Path('content-audit.md').read_text(), re.M)
original = inventory[inventory.index('/meshcore-region-scoping-setup-guide/'):]
assert len(original) == 14 + 5 + 14
urls = {node.text for node in ElementTree.parse(root / 'sitemap.xml').iterfind('.//{*}loc')}
assert {origin + path for path in original} <= urls
archive = BeautifulSoup((root / 'blog/index.html').read_text(), 'html.parser')
links = {a['href'] for a in archive.select('main h2 a')}
assert set(original[:14]) <= links
# The Ghost inventory is a baseline. Check future posts independently of it.
sources = Path('src/posts')
posts = {f'/{p.stem}/': json.loads(p.read_text()) for p in sources.glob('*.json')}
assert set(posts) == {f'/{p.stem}/' for p in sources.glob('*.html')}, 'Unpaired post files'
assert set(posts) == links, 'Blog index differs from post sources'
expected = {}
for path, post in posts.items():
    expected.setdefault(f"/author/{post['by']}/", set()).add(path)
    for tag in post['tags']:
        expected.setdefault(f'/tag/{tag}/', set()).add(path)
assert {origin + path for path in [*posts, *expected, '/blog/']} <= urls
for url in urls:
    path = urlsplit(url).path
    page = BeautifulSoup((root / path.strip('/') / 'index.html').read_text(), 'html.parser')
    blog_link = page.select_one('nav a[href="/blog/"]')
    assert blog_link and blog_link.text.strip() == 'Blog' and not blog_link.find_parent('details'), path
    assert page.select_one('link[rel=canonical]')['href'] == url
    assert bool(page.select_one('meta[name=robots][content*=noindex]')) != live
    for item in page.select('a[href^="/"],img[src^="/"]'):
        dest = unquote(urlsplit(item.get('href') or item['src']).path)
        target = root / dest.lstrip('/')
        if target.is_dir():
            target /= 'index.html'
        assert target.is_file(), (path, dest)
    if path in expected:
        listed = {a['href'] for a in page.select('main h2 a')}
        assert listed == expected[path], (path, listed ^ expected[path])
    if path in links:
        data = json.loads(page.select_one('script[type="application/ld+json"]').string)
        assert data['mainEntityOfPage'] == url
        assert page.h1.text == data['headline'] == posts[path]['title']
        assert data['author']['name'] == posts[path]['author']
        assert data['datePublished'] == posts[path]['published']
        assert data['dateModified'] == posts[path]['modified']
        changes = posts[path].get('changes', [])
        rows = page.select('article > aside.changes p')
        assert len(rows) == len(changes), path
        for row, change in zip(rows, changes):
            assert row.time['datetime'] == change['date'] and change['summary'] in row.text, path
        if changes:
            assert changes[0]['date'] == data['dateModified'], path
        assert page.select_one('.body').get_text(strip=True)
print(f'Checked {len(links)} posts and {len(urls)} sitemap URLs')
