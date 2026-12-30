"""Run against the candidate or production in Chromium with native WebMCP enabled."""
import json
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1].rstrip('/')
with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--enable-blink-features=WebMCP,WebMCPTesting'])
    page = browser.new_page()
    page.add_init_script("Object.defineProperty(navigator,'serial',{value:undefined})")
    page.on('pageerror',lambda e:print('Browser error',e))
    page.goto(base+'/')
    role="portal"
    info = page.request.get(base+'/agents/capabilities.json').json()
    context = next(c for c in info['contexts'] if c['role']==role)
    page.wait_for_function('count=>navigator.modelContextTesting?.listTools().length>=count',
                           arg=len(context['tools']),timeout=15000)
    native = page.evaluate('navigator.modelContextTesting.listTools()')
    for tool in native:
        tool['inputSchema'] = json.loads(tool['inputSchema'])
    expected = [{k:t[k] for k in ('name','description','inputSchema')} for t in context['tools']]
    assert sorted(native,key=lambda t:t['name']) == sorted(expected,key=lambda t:t['name'])
    data = lambda path: page.request.get(base+'/data/v1/'+path+'.json').json()
    manifest = data('manifest')
    def call(name,**args):
        raw=page.evaluate("([name,args])=>navigator.modelContextTesting.executeTool(name,JSON.stringify(args))",[name,args])
        result=json.loads(raw)
        assert result['revision']==manifest['revision'] and result['source']=='https://rdumesh.org/data/v1/manifest.json'
        return result

    assert call('get_service_area',place='Pittsboro')['seats']=={'Chatham':'Pittsboro'}
    assert call('get_service_area')['seats']==data('service-area')['seats']
    for profile,settings in data('network')['profiles'].items():
        out=call('get_network_profile',profile=profile)
        assert out['settings']==settings and out['radio']==data('network')['radio']
    assert call('list_channels')['channels']==data('channels')
    assert all(c['name'] in page.inner_text('#channels') for c in data('channels'))
    assert len(call('list_channels',county='Chatham')['channels'])==3
    for current,order in data('onboarding')['routes'].items():
        plan=call('get_onboarding_plan',current=current,platform='ios')
        assert [s['id'] for s in plan['steps']]==order
        text=page.text_content('#join')
        for step in plan['steps']:
            assert step['text'] in text,step['id']
        if current in ('unknown','unsupported'):
            assert order==['check']
        if current=='meshcore':
            assert 'connect' not in order and plan['download'].endswith('/rdumesh-companion.json')
        if current=='meshtastic':
            assert 'Back up' in plan['steps'][0]['text']
    assert 'error' in call('get_service_area',place=' ')
    print(browser.version,'native portal tool checks passed',manifest['siteRevision'])
    browser.close()
