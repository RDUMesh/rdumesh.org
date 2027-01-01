import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
const dir=existsSync('site/repeater.js')?'site':'src'
const {inspect,differences,writeSlot,diagnostics}=await import('./'+dir+'/forwarding.js')
const network=JSON.parse(readFileSync('catalog/network.json'))
const policy=network.profiles.repeater.forwarding
const {build,commands,readback}=policy
assert.equal(network.profiles.repeater.pathBytes,3)
assert.equal(network.profiles.companion.pathBytes,2)
assert.equal(commands.length,10)
assert(!commands.some(c=>/del |stop|#rdumesh|#hamradio|public|appid/.test(c)))
const custom=['set fr.1 5 c=public i=n s',...readback.slice(1),'set fr.14 any d']
async function read(version=build,limit=32,probe='>'){
 return inspect(async q=>{
  if(q==='get flood.rule')return '> 1=txt ...'
  if(q==='get flood.rule.255')return 'Err - filter slot: 1-'+limit
  if(q==='get fr.1 sender')return probe
  if(q==='get flood.max.unscoped.data')return '> 2'
  if(q.startsWith('get fr.')||q.startsWith('get flood.rule.'))
   return custom.find(r=>r.startsWith('set fr.'+q.split('.').pop()+' '))||'Err - empty filter slot'
  assert(q.startsWith('get '))
  return '> on'
 },version,policy)
}
for(const snapshot of [await read('stock'),await read('v1.18'),await read(build,7),await read(build,32,'Err - unknown')])
 assert.throws(()=>differences(snapshot,policy))
const before=await read()
assert.match(diagnostics(before),/shorten mapping/)
assert.deepEqual(differences(before,policy),[commands[0],'del flood.rule.14'])
assert.deepEqual(differences({...before,rules:readback},policy),[])
assert.deepEqual(differences({...before,rules:[]},policy),commands.slice(0,8))
for(const line of differences(before,policy)){
 const calls=[]
 await assert.rejects(writeSlot(async q=>{calls.push(q);return 'OK'},line,policy),/mismatch/)
 assert.equal(calls.length,2)
 await assert.rejects(writeSlot(async()=>{throw Error('disconnect')},line,policy),/disconnect/)
}
