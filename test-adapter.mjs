import assert from 'node:assert/strict'
import {producer,describe,mount,publish} from './src/webmcp.js'

const tools = describe(['lookup','select'].map((name,index)=>({
  name,effect:index?'selection':'read',description:name,example:{},returns:{result:'string'}
})))
const bundle = {tools,source:'fixture',revision:'test',
  handlers:{lookup:()=>({result:'ok'}),select:()=>({result:'chosen'})}}
const api = {registerTool(){}}
assert.equal(producer({}, {}, {}),undefined)
assert.equal(producer({toolManager:api},{modelContext:api},{modelContext:api}).family,'draft')
assert.equal(producer({toolManager:{}},{modelContext:api},{modelContext:api}).family,'document')
assert.equal(producer({}, {}, {modelContext:api}).family,'navigator')

for(const family of ['draft','document','navigator']) {
  const owner = new AbortController()
  const calls = []
  const target = {family,api:{registerTool(tool,options) {
    calls.push(tool)
    assert.equal((options||tool).signal,owner.signal)
  }}}
  assert.deepEqual(await publish(target,bundle,owner.signal),{state:'ready',count:2})
  const [read,select] = calls
  if (family==='draft') {
    assert.equal(read.naturalLanguageProperties.annotations.effectHint,'none')
    assert.equal(select.naturalLanguageProperties.annotations.effectHint,'modifies')
  } else {
    assert.equal(read.annotations.readOnlyHint,true)
    assert.equal(select.annotations.readOnlyHint,false)
  }
  assert.equal((await read.execute({})).result,'ok')
  for(const invalid of [null,[],{extra:true}]) assert.ok((await read.execute(invalid)).error)
  owner.abort()
  await assert.rejects(read.execute({}),{name:'AbortError'})
}

globalThis.window = new EventTarget()
const dataset = {}
globalThis.document = {documentElement:{dataset}}
await mount(false,()=>bundle)
assert.equal(dataset.webmcpState,'disabled')
await mount(true,()=>bundle)
assert.equal(dataset.webmcpState,'unsupported')
let attempts=0, ready
document.modelContext = {
  registerTool:async tool=>{
    attempts++
    if(tool.name==='select') throw Error('private diagnostic')
  },
  waitForToolsUntil:job=>{ready=job}
}
const original = console.warn
const messages = []
console.warn=(...args)=>messages.push(args.join(' '))
const start=()=>mount(true,async()=>bundle)
const first=start()
assert.equal(first,start())
assert.equal(first,ready)
await ready
assert.equal(dataset.webmcpState,'partial')
assert.equal(dataset.webmcp,'1')
assert.equal(attempts,2)
assert.deepEqual(messages,['WebMCP select Error'])
window.dispatchEvent(new Event('pagehide'))
window.dispatchEvent(Object.assign(new Event('pageshow'),{persisted:true}))
await ready
assert.equal(attempts,4)
window.dispatchEvent(new Event('pagehide'))
let finish
await mount(true,()=>new Promise(resolve=>{finish=resolve}),10)
assert.equal(dataset.webmcpState,'failed')
finish(bundle)
await new Promise(resolve=>setTimeout(resolve,0))
assert.equal(attempts,4)
console.warn=original
console.log('Adapter selection, effects, failure isolation, timeout and lifecycle passed')
