import {register,field} from './webmcp.js'
import {lock,resources,getPlan,listChannels,getProfile,getServiceArea} from './network.js'

register([
  {name:'get_network_profile',description:'Read RDUMesh intended settings for a fresh companion, optional phone import or configured repeater. No device access.',
    properties:{profile:field('Setup profile',['companion','phone','repeater'])},required:['profile'],
    run:({profile})=>getProfile(profile)},
  {name:'get_service_area',description:'List North Carolina counties and seats or look up a county, seat or listed city. No reception prediction.',
    properties:{place:field('County name, county seat or city, for example Pittsboro')},run:getServiceArea},
  {name:'list_channels',description:'Find public channels by membership or county. A county filter selects local groups only. Observe traffic restrictions.',
    properties:{kind:field('Membership',['starter','public','phone','optional','automated']),county:field('County without suffix')},
    run:args=>({channels:listChannels(args)})},
  {name:'get_onboarding_plan',description:'Find steps to join RDUMesh by phone. Use unknown for uncertain hardware. Check the exact board with the flasher.',
    properties:{current:field('Existing setup or compatibility',['unknown','unsupported','fresh','meshtastic','meshcore','rdumesh']),
      platform:field('Phone OS',['ios','android'])},required:['current'],run:getPlan}
],lock.revision,resources.portal+'data/v1/manifest.json')
