import network from '../catalog/network.json' with {type:'json'}
import channels from '../catalog/channels.json' with {type:'json'}
import area from '../catalog/service-area.json' with {type:'json'}
import resources from '../catalog/resources.json' with {type:'json'}
import lock from '../catalog/lock.json' with {type:'json'}

export { network, resources, area, lock }
export const { radio, regions, profiles } = network
export const starters = channels.filter(c => c.starter).map(c => c.name)
export const unscopedText = new Intl.ListFormat('en').format(profiles.repeater.allowUnscopedText)
export function listChannels({kind,county} = {}) {
  return channels.filter(c => (!kind || (kind === 'starter' ? c.starter : c.kind === kind))
    && (!county || c.counties.some(name => name.toLowerCase() === county.trim().toLowerCase())))
}
export function getServiceArea({place} = {}) {
  const search = place?.trim().toLowerCase().replace(/ county$/, '')
  const seats = Object.entries(area.seats).filter(([county,seat]) =>
    !search || [county,seat].some(v => v.toLowerCase() === search))
  const cities = area.cities.filter(city => !search || city.toLowerCase() === search)
  return {seats:Object.fromEntries(seats), cities, note:area.note}
}
export function getProfile(profile) {
  return {profile, radio, regions, settings:profiles[profile],
    channels:profile === 'companion' ? starters : profile === 'phone' ?
      listChannels({kind:'phone'}).map(c => c.name) : undefined,
    status:'Intended settings. Confirm your build and saved settings before applying.'}
}
export const onboarding = {
  buying:[
    {name:'SenseCAP MeshTracker X1',url:'https://muzi.works/products/seeed-studio-sensecap-meshtracker-x1',note:'Card-sized with USB-C charging. Muzi Works lists it with Meshtastic.'},
    {name:'Mesh Node T096',url:'https://www.amazon.com/Meshtastic-Assembly-Ultra-Low-Bluetooth-Compatible/dp/B0H39MX8MP/',note:'Look for the assembled kit with a case and 3,000 mAh battery on Amazon.'}
  ],
  check:'Check that the exact model supports US 915 MHz and MeshCore Bluetooth Companion firmware.',
  backup:'Back up your identity and settings first. Switching from Meshtastic? Use the clean install instructions. Erasing clears your data.',
  connect:'Attach the antenna and connect your 915 MHz radio with a USB data cable. Open the flasher in Chrome or Edge on a computer.',
  choose:'Choose Companion, your exact board and the MeshCore build. Follow the prompts for your radio.',
  pair:'Turn on Bluetooth. In the app, tap Connect and look for RDUMesh- followed by your radio’s name.',
  existing:'Skip flashing. Pair in MeshCore using your radio’s existing Bluetooth name.',
  identity:'Choose a public name if asked. A fresh RDUMesh install already has the local settings and starter channels.',
  saved:`New channels use ${profiles.phone.channelScope}. For existing channels, including Public, open each channel and choose ⋮ → Set Region Scope → ${profiles.phone.channelScope} for local messages.`,
  confirm:'Watch for a reply from the MeshOMatic bot within a minute. Then introduce yourself in #rdumesh.',
  phone:'In MeshCore, open Settings → Extra Tools → Import Config. Select the file and import all three sections.',
  manual:`After import, open Settings. Set Default Path Hash Size to ${profiles.phone.manual.pathBytes} bytes and Default Region Scope to ${profiles.phone.manual.defaultScope}.`,
  test:'In MeshCore, open Channels → #test and send', command:'/test',
  quiet:'Try a window or a spot outside. Saved channels can replace the starter list. If #test is missing, add it as a hashtag channel.',
  routes:{
    fresh:['backup','connect','choose','pair','identity','test','confirm'],
    meshtastic:['backup','connect','choose','pair','identity','test','confirm'],
    meshcore:['existing','phone','manual','saved','test','confirm'],
    rdumesh:['pair','identity','test','confirm'],
    unknown:['check'], unsupported:['check']
  }
}
export function getPlan({current,platform}) {
  const steps = onboarding.routes[current].map(id => ({id,text:onboarding[id],...(id==='test'?{command:onboarding.command}:{})}))
  const needsBoard = ['fresh','meshtastic','unknown','unsupported'].includes(current)
  return {steps, apps:platform ? [resources[platform]] : [resources.ios,resources.android],
    verifyBoardAt:needsBoard ? resources.flasher : undefined,
    download:current === 'meshcore' ? resources.portal+'rdumesh-companion.json' : undefined,
    troubleshoot:onboarding.quiet, help:resources.discord, bot:resources.bot,
    buying:current === 'unsupported' ? onboarding.buying : undefined}
}
export const datasets = {network,channels,resources,onboarding,regions,'service-area':area}
