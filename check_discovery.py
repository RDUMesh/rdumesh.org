"""Validate an nginx candidate or live origin without device access."""
import json
import re
from html import unescape
from urllib.request import urlopen
from xml.etree import ElementTree as ET

PORTAL = 'https://rdumesh.org/'
FLASHER = 'https://flasher.rdumesh.org/'


def verify(base, manifest, origin):
    def fetch(path, mime):
        url = base + path
        with urlopen(url, timeout=15) as response:
            assert response.url == url and response.headers.get_content_type() in mime.split(), url
            return response.read().decode()

    raw = fetch('agents/capabilities.json', 'application/json')
    doc = json.loads(raw)
    portal = origin == PORTAL
    peer = FLASHER if portal else PORTAL
    assert doc['version'] == 1 and doc['origin'] == origin and doc['peer'] == peer
    assert doc['siteRevision'] == manifest['siteRevision']
    assert doc['catalogRevision'] == manifest['revision']
    assert doc['data'] == origin+'data/v1/manifest.json'
    assert doc['guide'] == origin+'agents/' and doc['capabilities'] == doc['guide']+'capabilities.json'
    if doc['experimentalAlias']:
        assert doc['experimentalAlias'] == origin+'.well-known/webmcp'
        assert fetch('.well-known/webmcp', 'application/json') == raw
    home = fetch('', 'text/html')
    guide = fetch('agents/', 'text/html')
    text = fetch('llms.txt', 'text/plain')
    for url in (doc['guide'], doc['capabilities']):
        assert url in home and url in text, url
    for url in (peer, peer+'agents/', peer+'data/v1/manifest.json', doc['data']):
        assert url in guide and url in text
    assert doc['guide'] in guide
    sitemap = ET.fromstring(fetch('sitemap.xml', 'application/xml text/xml'))
    assert [loc.text for loc in sitemap.iterfind('.//{*}loc')].count(doc['guide']) == 1
    roles = ['portal'] if portal else ['companion', 'repeater']
    assert [c['role'] for c in doc['contexts']] == roles
    names = []
    for ctx in doc['contexts']:
        assert ctx['launch'] == (origin if portal else origin+'?role='+ctx['role'])
        assert ctx['launch'] in guide and ctx['launch'] in text
        tools = ctx['tools']
        assert bool(tools) == doc['enabled']
        assert len(set(t['name'] for t in tools)) == len(tools)
        for tool in tools:
            names.append(tool['name'])
            assert tool['description'] in unescape(guide)
            assert tool['effect'] == ('selection' if tool['name']=='prepare_flash' else 'read')
    assert re.findall(r'<h3>([a-z0-9_]+)</h3>',guide) == names
    assert re.findall(r'`([a-z0-9_]+)`',text) == names
    print('Discovery verified', origin, len(names), doc['siteRevision'])
    return doc


if __name__ == '__main__':
    import sys
    from pathlib import Path
    import jsonschema
    base = sys.argv[1].rstrip('/')+'/'
    root = Path('site' if Path('site/boards.json').exists() else 'dist')
    manifest = json.loads((root/'data/v1/manifest.json').read_text())
    doc = verify(base, manifest, FLASHER if root.name=='site' else PORTAL)
    jsonschema.validate(doc, json.loads(Path('discovery.schema.json').read_text()))
    for ctx in doc['contexts']:
        for tool in ctx['tools']:
            jsonschema.validate(tool['example'],tool['inputSchema'])
    for path in ['agents/', 'agents/capabilities.json', 'llms.txt']:
        with urlopen(base+path, timeout=10) as response:
            assert response.read() == (root/(path+'index.html' if path.endswith('/') else path)).read_bytes()
