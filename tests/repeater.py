"""Browser check against a built site. Uses a simulated serial port only."""
import sys
import json
from playwright.sync_api import sync_playwright

mock = """
window.commands=[]
window.radioName=''
window.identity='a'
window.local='120'
window.regions={us:'us F','us-southeast':'us-southeast F','us-nc':'us-nc F',rdu:'rdu F'}
window.rules=['1 type=grp_txt hops=all channel=public in=none stop']
Object.defineProperty(navigator,'serial',{value:{requestPort:async()=>{
 let queue
 return {open:async()=>{}, close:async()=>{},
 readable:new ReadableStream({start(c){queue=c}}),
 writable:new WritableStream({write(bytes){
 const query=new TextDecoder().decode(bytes).trim()
 commands.push(query)
 const replies={'gps advert':window.positionReply||'> none','ver':'Cascade 1.18 (Build: test)','get role':'> repeater',
  'get public.key':'> '+identity.repeat(64),'get name':'> '+window.radioName,'region default':'default scope is '+(window.defaultRegion||'*'),
  'region get *':window.wildcard||'* except-text','get path.hash.mode':'> 2','get advert.interval':'> '+local,
  'get flood.advert.interval':'> 47','get flood.rule':'> '+(rules.map((_,i)=>(i+1)+'=rule').join(' ')||'off')}
 for(const [key,val] of Object.entries(regions))replies['region get '+key]=val
 if(query==='region put us-east us'){
  regions['us-east']='us-east (us) F'
  replies[query]='OK - (flood allowed)'
 }
 if(window.longTable&&query==='get flood.rule')replies[query]='> 1=grp_txt~stop ...'
 if(query.startsWith('get flood.rule.')){
  const rule=rules[Number(query.split('.').pop())-1]
  replies[query]=rule?'> '+rule:'Err - empty filter slot'
 }
 if(window.longTable&&query==='get flood.rule.255')replies[query]='Err - filter slot must be 1-63'
 if(window.longTable&&query==='get flood.rule.63')replies[query]='set fr.63 0 24'
 if(query==='gps advert prefs'){
  if(!window.positionMismatch)window.positionReply='> prefs'
  replies[query]='ok'
 }
 if(query==='set advert.interval 240'){
  if(!window.mismatch)window.local='240'
  replies[query]='OK'
 }
 if(query==='region default *'){window.defaultRegion='<null>';replies[query]='default scope is now *'}
 if(query==='del flood.rule all'){window.rules=[]; replies[query]='OK - all flood filters removed'}
 if(query.startsWith('set flood.rule')){
  const rule=(rules.length+1)+' '+query.slice(query.indexOf('type=')).replace('in=none drop','channel=* in=none drop')
  rules.push(rule.replace('in=none pri=200 stop','channel=* prefix=* in=none priority=200 stop').replace(' hops=', ' mode=radio hops=').replace(' in=none stop',' prefix=* in=none  priority=0 stop').replace(' in=none drop',' prefix=* in=none drop priority=0'))
  replies[query]='OK - '+rule
 }
 if(query==='region denyf * except-text except-advert'){
  window.wildcard='* except-advert except-text'
  replies[query]='OK'
 }
 if(query==='region save')replies[query]='OK'
 if(query===window.rejectCommand)replies[query]='Err - rejected'

 if(window.drop && query==='get name'){queue.close();return}
 const line=query+'\\r\\n  -> '+(replies[query]||'Err - unknown region')+'\\r\\n'
 for(const part of [line.slice(0,-3),line.slice(-3)])queue.enqueue(new TextEncoder().encode(part))
 }})}
}}})
"""
with sync_playwright() as p:
    b=p.chromium.launch()
    t=b.new_page()
    t.add_init_script(mock)
    t.set_default_timeout(8000)
    t.goto(sys.argv[1]+'/repeaters/')
    t.click('#read')
    t.wait_for_selector('#node')
    assert t.is_disabled('#copy')
    assert 'Slot 1' in t.inner_text('#rules') and t.locator('#added pre').count()==5
    assert 'advert.interval' in t.inner_text('#comparison')
    t.fill('#node','Oak Hill')
    text=t.text_content('#commands')
    assert text.startswith('set name Oak Hill\nregion put us-east us\nregion save\nset advert.interval 240')
    assert 'region denyf * except-text except-advert\nregion save\nset flood.rule type=advert hops=all in=none pri=200 stop\nset flood.rule type=any hops=all in=none drop' in text
    assert text.count('in=none drop')==1
    assert text.index('channel=public')<text.index('channel=#hamradio')<text.index('channel=#rdumesh')<text.index('region denyf')<text.index('in=none drop')
    assert t.is_disabled('#copy')
    assert 'Slot 1' in t.inner_text('#rules') and t.locator('#added pre').count()==5
    assert 'advert.interval' in t.inner_text('#comparison')
    t.check('#confirm')
    assert t.is_enabled('#copy')
    for w in [320,390,768,1440]:
        t.set_viewport_size({'width':w,'height':850})
        assert t.evaluate('document.body.scrollWidth')==w,w
    t.select_option('#policy','keep')
    assert 'gps advert prefs' in t.text_content('#commands')
    t.select_option('#position','keep')
    assert t.text_content('#commands')=='set name Oak Hill\nregion put us-east us\nregion save\nset advert.interval 240'
    t.evaluate("window.radioName='Eastern'")
    t.click('#read')
    t.wait_for_selector('#comparison tr')
    assert not t.is_visible('#node')
    with t.expect_download() as saved:
        t.click('#snapshot')
    original=json.loads(saved.value.path().read_text())
    assert original['name']=='Eastern' and original['local']=='120'
    assert 'Eastern' in t.inner_text('#comparison')
    assert 'set name' not in t.text_content('#commands')
    t.evaluate('window.drop=true')
    t.click('#read')
    t.wait_for_selector('text=USB disconnected')
    assert not t.is_visible('#editor')
    assert all(q.startswith(('get ','region get ')) or q in ['ver','region default','gps advert'] for q in t.evaluate('commands'))
    t.click('#manual')
    text=t.text_content('#commands')
    assert 'gps advert prefs' in text
    assert 'region allowf' not in text and text.index('region default *')<text.index('region denyf')
    print('USB snapshot, name prompt, diff, filter order, disconnect and manual fallback passed')

    assert not t.is_visible('#apply')
    t.evaluate('window.drop=false')
    def review(replace=False):
        t.click('#read')
        t.wait_for_selector('#comparison tr')
        if replace:
            assert t.is_disabled('#apply')
            t.check('#confirm')
        else:
            t.select_option('#policy','keep')
        t.click('#apply')
        assert t.text_content('#reviewCommands') == t.text_content('#commands')
        assert t.inner_text('#finalDiff')==t.inner_text('#diff')
    def apply():
        t.click('#write')
        t.wait_for_selector('#outcome:not(:empty)')
        return t.inner_text('#outcome')
    review()
    t.click('#cancel')
    assert not t.evaluate("commands.some(q=>q.startsWith('set '))")
    t.click('#apply')
    t.evaluate("window.identity='b'")
    assert 'Device or settings changed' in apply()
    assert not t.evaluate("commands.some(q=>q.startsWith('set '))")
    review()
    t.evaluate('window.mismatch=true')
    assert 'Readback mismatch' in apply()
    t.evaluate('window.mismatch=false')
    review(True)
    assert 'region put' not in t.text_content('#commands')
    assert t.evaluate("commands.filter(q=>q.startsWith('region put '))")==['region put us-east us']
    t.evaluate("window.rejectCommand='set advert.interval 240'")
    assert 'Partial changes possible' in apply()
    assert 'del flood.rule all' not in t.evaluate('commands')
    t.evaluate("window.rejectCommand='';window.local='120'")
    review()
    assert 'Filter rules preserved' in apply()
    t.evaluate("window.defaultRegion='rdu'")
    review(True)
    result=apply()
    assert 'Checked the wildcard and five flood rules' in result,result
    print('Cancel, changed device, readback mismatch, partial write, keep and replacement passed')

    assert t.evaluate("window.defaultRegion")== '<null>'
    t.click('#read')
    t.wait_for_selector('#comparison tr')
    assert t.text_content('#commands')==''
    assert t.is_disabled('#apply')
    assert t.inner_text('#feedback')=='No changes needed.'
    t.fill('[name=local]','180')
    assert t.text_content('#commands')=='set advert.interval 180'
    print('Wildcard <null> readback, exact rule match and repeat review passed')
    t.evaluate("window.positionReply='Err - unknown command'")
    t.click('#read')
    t.wait_for_selector('#comparison tr')
    assert t.is_disabled('#position') and 'gps advert prefs' not in t.text_content('#commands')
    t.evaluate("window.positionReply='> prefs'")
    t.evaluate('window.longTable=true')
    t.click('#read')
    t.wait_for_selector('#comparison tr')
    assert 'set fr.63' in t.text_content('#rules')
    assert '6 rules' in t.inner_text('#comparison')
    print('Truncated summary with compact rule in slot 63 passed')
