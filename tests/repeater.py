"""Browser check against a built site. Uses a simulated serial port only."""
import sys
from playwright.sync_api import sync_playwright

mock = """
window.commands=[]
window.radioName=''
Object.defineProperty(navigator,'serial',{value:{requestPort:async()=>{
 let queue
 return {open:async()=>{}, close:async()=>{},
 readable:new ReadableStream({start(c){queue=c}}),
 writable:new WritableStream({write(bytes){
 const query=new TextDecoder().decode(bytes).trim()
 commands.push(query)
 const replies={'ver':'Cascade 1.18 (Build: test)','get role':'> repeater',
  'get name':'> '+window.radioName,'region default':'default scope is *',
  'region get *':'* except-text','get path.hash.mode':'> 2','get advert.interval':'> 120',
  'get flood.advert.interval':'> 47','get flood.rule':'> 1=grp_txt~stop'}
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
    t.fill('#node','Oak Hill')
    text=t.text_content('#commands')
    assert text.startswith('set name Oak Hill\nset advert.interval 240')
    assert text.count('in=none drop')==1
    assert text.index('channel=public')<text.index('channel=#hamradio')<text.index('channel=#rdumesh')<text.index('region denyf')<text.index('in=none drop')
    assert t.is_disabled('#copy')
    t.check('#confirm')
    assert t.is_enabled('#copy')
    for w in [320,390,768,1440]:
        t.set_viewport_size({'width':w,'height':850})
        assert t.evaluate('document.body.scrollWidth')==w,w
    t.select_option('#policy','keep')
    assert t.text_content('#commands')=='set name Oak Hill\nset advert.interval 240'
    t.evaluate("window.radioName='Eastern'")
    t.click('#read')
    t.wait_for_selector('#comparison tr')
    assert not t.is_visible('#node')
    assert 'Eastern' in t.inner_text('#comparison')
    assert 'set name' not in t.text_content('#commands')
    t.evaluate('window.drop=true')
    t.click('#read')
    t.wait_for_selector('text=USB disconnected')
    assert not t.is_visible('#editor')
    assert all(q.startswith(('get ','region get ')) or q in ['ver','region default'] for q in t.evaluate('commands'))
    t.click('#manual')
    text=t.text_content('#commands')
    assert 'region allowf' not in text and text.index('region default *')<text.index('region denyf')
    print('USB snapshot, name prompt, diff, filter order, disconnect and manual fallback passed')
