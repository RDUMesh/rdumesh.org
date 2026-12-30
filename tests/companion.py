"""Validate the phone setup flow and the public MeshCore import payload."""
import hashlib
import re
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b=p.chromium.launch()
    t=b.new_page(java_script_enabled=False)
    t.goto(sys.argv[1]+'/')
    assert t.locator('.cards article').evaluate_all('els=>els.map(e=>e.id)')==['firmware','pair','test']
    for selector in ('header', '#firmware'):
        assert t.locator(selector+' a[href="https://flasher.rdumesh.org/"]').is_visible()
    assert t.inner_text('#test code') == '/test'
    assert 'RDUMesh-' in t.inner_text('#pair')
    t.locator('#join a[href="#configure"]').first.click()
    t.locator('#configure a[download]').wait_for(timeout=3000)
    assert not t.locator('#connectRadio').count()
    assert '2 bytes' in t.inner_text('#configure')
    link=t.locator('#configure a[download]')
    profile=t.request.get(sys.argv[1]+link.get_attribute('href')).json()
    def key(label):
        return hashlib.sha256(label.encode()).hexdigest()[:32]
    channels='#test #rdumesh #raleigh #cary #apex #durham #bullcity #hamradio #2600 #emergency #chathammesh #chathamCERT #fearringtonCERT'.split()
    optional='#help #ncmesh #linux #repeaters #sports #movies #weather #prepper'.split()
    def hashtags(selector):
        return set(re.findall(r'#[\w-]+',t.inner_text(selector)))
    assert hashtags('#optional-channels')==set(optional)
    assert hashtags('#wardriving')=={'#wardriving'}
    assert hashtags('#channels')==set(channels+optional+['#wardriving'])
    regions='#rdu #us-nc #us-southeast #us-east #us'.split()
    # Exact match also excludes identity, private channels, location and contacts.
    assert profile=={
        'radio_settings':dict(frequency=910525,bandwidth=62500,spreading_factor=7,coding_rate=5),
        'channels':[dict(name=n,secret=key(n),region_scope_name='#rdu',region_scope_key=key('#rdu')) for n in channels],
        'region_transport_keys':[dict(name=n,key=key(n)) for n in regions]
    }
    print('Phone flow, radio preset, 13 scoped channels and five regions passed')
