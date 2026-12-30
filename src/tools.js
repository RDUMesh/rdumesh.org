import {lock,resources,getPlan,listChannels,getProfile,getServiceArea} from './network.js'

import {tools} from './descriptors.js'

export const bundle = {tools,handlers:{
  get_network_profile:({profile})=>getProfile(profile),
  get_service_area:getServiceArea,
  list_channels:args=>({channels:listChannels(args)}),
  get_onboarding_plan:getPlan
},revision:lock.revision,source:resources.portal+'data/v1/manifest.json'}
