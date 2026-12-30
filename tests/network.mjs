import assert from 'node:assert/strict'
import {getPlan, getServiceArea, getProfile, listChannels} from '../src/network.js'
assert.deepEqual(getServiceArea({place:'Pittsboro'}).seats,{Chatham:'Pittsboro'})
assert.equal(getServiceArea({place:'unknown'}).cities.length,0)
assert.deepEqual(listChannels({county:'Chatham'}).map(c=>c.name),['#chathammesh','#chathamCERT','#fearringtonCERT'])
assert.equal(getProfile('phone').channels.length,13)
assert.deepEqual(getProfile('companion').channels,['Public','#test','#rdumesh'])
assert.equal(getProfile('repeater').settings.pathBytes,3)
for(const current of ['unknown','unsupported']) {
  assert.deepEqual(getPlan({current}).steps.map(s=>s.id),['check'])
}
assert.equal(getPlan({current:'meshcore'}).steps.some(s=>s.id==='connect'),false)
assert.match(getPlan({current:'meshtastic'}).steps[0].text,/Back up/)
