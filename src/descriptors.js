import {describe,field} from './webmcp.js'

export const tools = describe([
  {name:'get_network_profile',description:'Read RDUMesh intended settings for a fresh companion, optional phone import or configured repeater. Includes Cascade 1.19.0.2 numbered factory commands and expected compact readback. No device access.',
    properties:{profile:field('Setup profile',['companion','phone','repeater'])},required:['profile'],
    effect:'read',returns:{profile:'string',radio:'object',settings:'object',regions:'array'},example:{profile:'companion'}},
  {name:'get_service_area',description:'List North Carolina counties and seats or look up a county, seat or listed city. No reception prediction.',
    properties:{place:field('County name, county seat or city, for example Pittsboro')},effect:'read',returns:{seats:'object',cities:'array',note:'string'},example:{place:'Pittsboro'}},
  {name:'list_channels',description:'Find public channels by membership or county. A county filter selects local groups only. Observe traffic restrictions.',
    properties:{kind:field('Membership',['starter','public','phone','optional','automated']),county:field('County without suffix')},
    effect:'read',returns:{channels:'array'},example:{county:'Chatham'}},
  {name:'get_onboarding_plan',description:'Find steps to join RDUMesh by phone. Use unknown for uncertain hardware. Check the exact board with the flasher.',
    properties:{current:field('Existing setup or compatibility',['unknown','unsupported','fresh','meshtastic','meshcore','rdumesh']),
      platform:field('Phone OS',['ios','android'])},required:['current'],effect:'read',returns:{steps:'array',apps:'array'},example:{current:'meshcore',platform:'ios'}}
])
