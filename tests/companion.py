"""Run against a static preview. No real Bluetooth device is accessed."""
import hashlib
import re
import sys
from playwright.sync_api import sync_playwright
mock="""
window.writes=[]
window.advertName='Pine'
window.hash=0
window.scope=new Uint8Array([28])
window.radio=new Uint8Array(10)
window.slots=Array.from({length:16},(_,i)=>{const s=new Uint8Array(50);s.set([18,i]);return s})
slots[1][2]=65;slots[1][34]=92
const encoder=new TextEncoder()
const tx=new EventTarget()
tx.startNotifications=async()=>{}
const rx={writeValueWithResponse:async f=>{
 let response=new Uint8Array([0])
 if(f[0]===22){
  response=new Uint8Array(82);response.set([13,13,100,slots.length]);response[81]=hash
 }else if(f[0]===1){
  response=new Uint8Array(58+encoder.encode(advertName).length)
  response.set([5,1]);response.set(radio,48);response.set(encoder.encode(advertName),58)
 }else if(f[0]===64)response=scope
 else if(f[0]===31)response=slots[f[1]]
 else{
  writes.push(f[0])
  if(f[0]===8)window.advertName=new TextDecoder().decode(f.slice(1))
  else if(f[0]===11)window.radio=f.slice(1,11)
  else if(f[0]===61&&!window.ignore)window.hash=f[2]
  else if(f[0]===63){window.scope=f.slice();scope[0]=28}
  else if(f[0]===32){slots[f[1]]=f.slice();slots[f[1]][0]=18}
 }
 tx.value=new DataView(response.buffer)
 tx.dispatchEvent(new Event('characteristicvaluechanged'))
}}
const device=new EventTarget()
device.gatt={connect:async()=>({getPrimaryService:async()=>({getCharacteristic:async id=>id.startsWith('6e400002')?rx:tx})}),disconnect:()=>{}}
Object.assign(window,{device,tx,rx})
Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async()=>device}})
"""
with sync_playwright() as p:
    b=p.chromium.launch()
    t=b.new_page()
    t.set_default_timeout(5000)
    t.add_init_script(mock)
    t.goto(sys.argv[1]+'/')
    assert t.locator('.cards article').evaluate_all('els=>els.map(e=>e.id)')==['radio','firmware','configure','pair','test']
    link=t.locator('#pair a[download]')
    profile=t.request.get(sys.argv[1]+link.get_attribute('href')).json()
    def key(label):
        return hashlib.sha256(label.encode()).hexdigest()[:32]
    assert profile=={'region_transport_keys':[{'name':n,'key':key(n)} for n in '#rdu #us-nc #us-southeast #us-east #us'.split()]}
    channels='#test #rdumesh #raleigh #cary #apex #durham #bullcity #hamradio #2600 #emergency'.split()
    assert set(re.findall(r'#\w+',t.inner_text('#channels')))==set(channels)
    def connect():
        t.click('#connectRadio')
        t.wait_for_selector('#nickname')
    connect()
    assert t.input_value('#nickname')=='Pine' and not t.evaluate('writes.length')
    t.click('#cancelRadio')
    connect()
    t.fill('#nickname','Maple')
    t.click('#publicName .button')
    t.wait_for_selector('#meter.done')
    assert t.inner_text('#meter')=='Done.'
    assert t.evaluate('writes')==[8,11,61,63]+[32]*10
    def check_channels():
        assert t.evaluate("""slots.slice(2,12).map(s=>[new TextDecoder().decode(s.slice(2,s.indexOf(0,2))),
            Array.from(s.slice(34),v=>v.toString(16).padStart(2,'0')).join('')])""")==[[n,key(n)] for n in channels]
    check_channels()
    # Reproduce an earlier setup with just the two starter channels.
    t.evaluate('writes.length=0; slots.slice(4).forEach(s=>s.fill(0,2))')
    t.evaluate("document.querySelector('#connectRadio').click()")
    t.wait_for_selector('#nickname')
    t.click('#publicName .button')
    t.wait_for_selector('#meter.done')
    assert t.evaluate('writes')==[32]*8
    check_channels()
    assert t.evaluate("Array.from(scope.slice(32),v=>v.toString(16).padStart(2,'0')).join('')")=='d3675f22473d29df5d51bb922fb45ba7'
    assert t.evaluate('slots[1][34]===92 && slots[1][2]===65 && slots[0][2]===0')
    assert t.evaluate('new DataView(radio.buffer).getUint32(0,true)')==910525
    t.evaluate("document.querySelector('#connectRadio').click()")
    t.wait_for_selector('#nickname')
    assert t.input_value('#nickname')=='Maple'
    t.click('#publicName .button')
    t.wait_for_selector('#meter.done')
    assert t.evaluate('writes.length')==8
    t.evaluate("writes.length=0; slots[5][34]^=1; document.querySelector('#connectRadio').click()")
    t.wait_for_selector('#hint.problem')
    assert '#cary' in t.inner_text('#hint') and not t.evaluate('writes.length')
    t.reload()
    t.evaluate('window.ignore=true')
    connect()
    t.click('#publicName .button')
    t.wait_for_selector('#connectRadio')
    assert not t.is_visible('#meter.done') and 'Reconnect' in t.inner_text('#hint')
    t.reload()
    t.evaluate('slots.forEach(s=>s[2]=65)')
    t.click('#connectRadio')
    t.wait_for_selector('text=Not enough channel slots',state='visible')
    assert not t.evaluate('writes.length')
    print('Companion onboarding, cancel, name, preserve channels, repeat, failed verification and capacity passed')
    for target,reason,expected in [
        ('navigator.bluetooth.requestDevice','NotFoundError','No radio selected'),
        ('navigator.bluetooth.requestDevice','SecurityError','Bluetooth access is blocked'),
        ('device.gatt.connect','NetworkError','Move the radio closer'),
        ('tx.startNotifications','NetworkError','PIN'),
        ('rx.writeValueWithResponse','NetworkError','radio didn’t respond')
    ]:
        t.reload()
        t.evaluate(f"""() => {{
          const original = {target}
          {target}=async()=>{{ {target}=original;throw new DOMException('failed','{reason}') }}
        }}""")
        t.click('#connectRadio')
        t.wait_for_selector('#hint.problem')
        assert expected in t.inner_text('#hint'),t.inner_text('#hint')
        assert not t.evaluate('writes.length')
        connect()
        t.click('#cancelRadio')
    t.reload()
    connect()
    t.evaluate("device.dispatchEvent(new Event('gattserverdisconnected'))")
    t.wait_for_selector('#hint.problem')
    assert 'Bluetooth disconnected' in t.inner_text('#hint')
    assert not t.evaluate('writes.length')
    print('Picker, permission, connection, PIN, no response, disconnect and retry passed')
