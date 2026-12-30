"""Chrome 159 registration checks. Picker mutation is restricted to loopback fixtures."""
import json
import os
import sys
from urllib.parse import urlsplit
from tempfile import TemporaryDirectory

import jsonschema
from playwright.sync_api import sync_playwright

BLOCK = """
window.deviceAttempts = 0
for (const key of ['serial','usb','hid','bluetooth']) {
  Object.defineProperty(navigator,key,{get(){return new Proxy({}, {
    get(){ return ()=>{ window.deviceAttempts++; throw Error('Device access blocked') } }
  })}})
}
document.modelContext?.addEventListener('toolchange',()=>{window.toolEvents=(window.toolEvents||0)+1})
"""
LIST = """async () => {
  const tools = await document.modelContext.getTools()
  return tools.filter(t=>t.origin===location.origin && (t.source??t.window)===window)
    .map(t=>({name:t.name,description:t.description,inputSchema:t.inputSchema,
      outputSchema:t.outputSchema,read:t.annotations?.readOnlyHint}))
}"""
CALL = """async ([name,args])=>{
  const api=document.modelContext
  const matches=(await api.getTools()).filter(t=>t.name===name && t.origin===location.origin &&
    (t.source??t.window)===window)
  if(matches.length!==1)throw Error('Missing or ambiguous handle')
  const value=await api.executeTool(matches[0],args)
  if(value===null)throw Error('Navigation interrupted invocation')
  return typeof value==='string'?JSON.parse(value):value
}"""


def inventory(page, ctx):
    page.wait_for_function("document.documentElement.dataset.webmcpState==='ready'", timeout=18000)
    assert page.evaluate("isSecureContext && self===top && typeof document.modelContext?.registerTool==='function'")
    assert page.evaluate("document.documentElement.dataset.webmcpApi") == 'document'
    expected = ctx['tools']
    assert page.evaluate("document.documentElement.dataset.webmcp") == str(len(expected))
    actual = page.evaluate(LIST)
    assert len(actual)==len(expected),actual
    by_name = {t['name']:t for t in actual}
    for t in expected:
        entry = by_name[t['name']]
        for key in ('description','inputSchema','outputSchema'):
            assert entry[key]==t[key], (key,t['name'],entry[key])
        assert entry['read'] == (t['effect']=='read'), entry['name']
    assert not page.evaluate('window.deviceAttempts')
    return actual


def exercise(page, ctx, doc, local):
    role = ctx['role']
    schemas = {t['name']:t['outputSchema'] for t in ctx['tools']}

    def call(name, **args):
        result = page.evaluate(CALL,[name,args])
        jsonschema.validate(result,schemas[name])
        assert result['revision']==doc['catalogRevision'] and result['source']==doc['data']
        return result

    if role=='portal':
        assert call('get_service_area',place='Pittsboro')['seats']=={'Chatham':'Pittsboro'}
        assert 'error' in call('get_service_area',place=' ')
        assert call('get_network_profile',profile='companion')['radio']['frequencyHz']==910525000
        assert call('list_channels',county='Chatham')['channels']
        plan = call('get_onboarding_plan',current='meshcore')
        assert all(s['id']!='connect' for s in plan['steps'])
    else:
        devices = call('list_supported_devices')['devices']
        target = devices[0]['id']
        assert call('get_device_capabilities',id=target)['device']==devices[0]
        assert 'error' in call('get_device_capabilities',id='ambiguous')
        release = call('list_firmware_releases',id=target)['releases'][0]
        if local:
            args = dict(id=target,family=release['family'],folder=release['folder'])
            assert 'error' in call('prepare_flash',**dict(args,folder='expired'))
            result=call('prepare_flash',**args)
            assert result['confirmed'] is False and page.is_visible('#installation')
            assert page.is_disabled('#install') and not page.is_checked('#match')
            page.route('**/data/v1/manifest.json',lambda r:r.abort())
            assert 'error' in call('prepare_flash',**args)
            assert page.is_visible('#picker')
            page.unroute('**/data/v1/manifest.json')
    assert not page.evaluate('window.deviceAttempts')


def run(browser, base, enabled):
    errors=[]
    def new():
        p=browser.new_page()
        p.add_init_script(BLOCK)
        p.route('**/firmware/**',lambda r:(errors.append('firmware'),r.abort()))
        p.on('download',lambda _:errors.append('download'))
        p.on('pageerror',lambda e:errors.append(str(e)))
        return p
    page=new()
    doc=page.request.get(base+'agents/capabilities.json').json()
    local=urlsplit(base).hostname in ('localhost','127.0.0.1')
    for ctx in doc['contexts']:
        url=base+ctx['launch'].removeprefix(doc['origin'])
        assert page.goto(url,wait_until='networkidle').ok
        page.keyboard.press('Tab')
        assert page.evaluate('document.activeElement!==document.body')
        assert page.is_visible('#join' if ctx['role']=='portal' else '#model')
        if not enabled:
            print('default',ctx['role'],page.evaluate('document.documentElement.dataset.webmcpState'))
            continue
        inventory(page,ctx)
        exercise(page,ctx,doc,local)
        other=new()
        other.goto(url)
        inventory(other,ctx)
        other.close()
        page.reload()
        inventory(page,ctx)
        page.goto(base+'agents/')
        page.go_back()
        inventory(page,ctx)
        print('Chrome 159',ctx['role'],len(ctx['tools']),'verified',doc['siteRevision'])
    assert not errors,errors
    page.close()


if __name__=='__main__':
    with sync_playwright() as pw:
        for enabled in [False,True]:
            with TemporaryDirectory(dir='.') as tmp:
                args=['--enable-blink-features=WebMCP,WebMCPTesting'] if enabled else []
                browser=pw.chromium.launch_persistent_context(tmp,executable_path=os.environ['CHROME159'],
                    headless=True,accept_downloads=False,args=args)
                try:
                    assert browser.browser.version=='159.0.8154.113',browser.browser.version
                    run(browser,sys.argv[1].rstrip('/')+'/',enabled)
                finally:
                    browser.close()
