"""Check server-rendered social cards and the regional service directory."""
import json
import struct
from xml.etree import ElementTree as ET
from pathlib import Path
from urllib.parse import urljoin

from bs4 import BeautifulSoup

root = Path('dist')
origin = 'https://rdumesh.org/'
card = origin + 'rdumesh-card.png'
png = (root / 'rdumesh-card.png').read_bytes()
assert png.startswith(b'\x89PNG') and struct.unpack('>II', png[16:24]) == (1200, 630)
pages = list(root.rglob('index.html'))
ns = '{http://www.sitemaps.org/schemas/sitemap/0.9}'
sitemap = ET.parse(root / 'sitemap.xml').getroot()
assert sitemap.tag == ns + 'urlset'
locations = [entry.findtext(ns + 'loc') for entry in sitemap]
expected = [origin + p.relative_to(root).as_posix().removesuffix('index.html') for p in pages]
assert sorted(locations) == sorted(expected), 'Sitemap must list each page exactly once'
robots = (root / 'robots.txt').read_text()
for path in pages:
    page = BeautifulSoup(path.read_bytes(), 'html.parser', from_encoding='utf-8')
    url = urljoin(origin, str(path.relative_to(root)).removesuffix('index.html'))
    def meta(key):
        attr = 'property' if key.startswith('og:') else 'name'
        tags = page.find_all('meta', attrs={attr: key})
        assert len(tags) == 1 and tags[0].get('content'), (path, key)
        return tags[0]['content']
    assert meta('og:url') == page.select_one('link[rel=canonical]')['href'] == url
    assert meta('og:site_name') == 'RDUMesh'
    assert meta('og:description') == meta('twitter:description') == meta('description')
    assert meta('twitter:card') == 'summary_large_image'
    for key in ('title', 'image', 'image:alt'):
        assert meta('og:' + key) == meta('twitter:' + key)
    if meta('og:type') == 'article':
        article = json.loads(page.select_one('script[type="application/ld+json"]').string)
        assert meta('og:image') == article['image'] and meta('og:title') == article['headline']
    else:
        assert meta('og:image') == card
        assert meta('og:image:width') == '1200' and meta('og:image:height') == '630'
    if url == origin:
        if 'noindex' in meta('robots'):
            assert 'Disallow: /' in robots and 'Sitemap:' not in robots
        else:
            assert 'Sitemap: ' + origin + 'sitemap.xml' in robots
        schema = json.loads(page.select_one('script[type="application/ld+json"]').string)
        areas = schema['publisher']['areaServed']
        counties = [a for a in areas if a['@type'] == 'AdministrativeArea']
        assert len(counties) == 16 and schema['image'] == card
        assert any(a['name'] == 'Chapel Hill, North Carolina' for a in areas)
        for county in counties:
            seats = [a['name'] for a in areas if a.get('containedInPlace') == county]
            assert len(seats) == 1, county
        baseline = json.loads(Path('tests/geography.json').read_text())
        assert {item['containedInPlace']['name'].split(' County,')[0]: item['name'].split(',')[0]
                for item in areas if 'containedInPlace' in item} == baseline
