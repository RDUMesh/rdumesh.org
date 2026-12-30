import {createHash} from 'node:crypto'
import {listChannels, radio, regions, profiles} from '../network.js'

// MeshCore public hashtag derivation. No identity or private channel input.
const key = (label:string) => createHash('sha256').update(label).digest('hex').slice(0,32)
export function GET() {
  const scope = '#' + profiles.phone.channelScope
  const payload = {
    radio_settings: {frequency:radio.frequencyHz/1000, bandwidth:radio.bandwidthHz,
      spreading_factor:radio.spreadingFactor, coding_rate:radio.codingRateDenominator},
    channels:listChannels({kind:'phone'}).map(({name}) => ({
      name,secret:key(name),region_scope_name:scope,region_scope_key:key(scope)
    })),
    region_transport_keys:regions.map(({id}) => ({name:'#'+id,key:key('#'+id)}))
  }
  return new Response(JSON.stringify(payload,null,2)+'\n',{headers:{'Content-Type':'application/json'}})
}
