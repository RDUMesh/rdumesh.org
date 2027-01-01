// Cascade 86ece2b4, MyMesh.cpp and FloodRuleCLI.h. The catalog holds
// numbered long commands and their exact compact (numeric) USB replies.
export async function inspect(query,version,policy){
 const filters=await query('get flood.rule',/^(.+)$/)
 const rules=[]
 const range=await query('get flood.rule.255',/^(.+)$/)
 const capacity=Number(/^Err - filter slot(?: must be|:) 1-(\d+)$/.exec(range)?.[1])||0
 const current=version.split(' ')[0]===policy.build
 // The generalized parser accepts a selector even on an empty slot.
 const probe=current && capacity>=8 && await query('get fr.1 sender',/^(.+)$/)
 const generalized=Boolean(probe && /^(?:>|Err - (?:rule slot is empty|empty rule slot|field: name\|pubkey)$)/.test(probe))
 let complete=capacity>0 && capacity<255 && /^>\s*(off$|\d+=)/i.test(filters)
 if(complete){
  for(let slot=1;slot<=capacity;slot++){
   const line=await query((generalized?'get fr.':'get flood.rule.')+slot,/^(.+)$/)
   if(line==='Err - empty filter slot')continue
   if(!line.startsWith('set fr.'+slot+' ') && (generalized||!line.startsWith('> '+slot+' '))){
    complete=false
    break
   }
   rules.push(line)
  }
  const listed=Array.from(filters.matchAll(/\s(\d+)=/g),m=>Number(m[1]))
  if(listed.some((n,i)=>slotOf(rules[i])!==n) ||
     (!filters.includes('...') && listed.length!==rules.length))complete=false
 }
 const gates={}
 if(generalized){
  for(const key of ['repeat','flood.max','flood.max.unscoped','flood.max.unscoped.data',
     'flood.max.advert','flood.channel.data','flood.channel.scope','flood.channel.scope.require',
     'flood.moderation','loop.detect']){
   gates[key]=await query('get '+key,/^(.+)$/)
  }
 }
 return {filters,rules,capacity,generalized,complete,gates}
}

function slotOf(line){
 return Number(/^(?:set fr\.|> )(\d+) /.exec(line||'')?.[1])
}

export function differences(before,{commands,readback}){
 if(!before.complete||!before.generalized||before.capacity<8)
  throw Error('Inspection only. Use the full Cascade 1.19.0.2 repeater with eight readable slots.')
 const lines=commands.slice(0,8).filter((_,i)=>!before.rules.includes(readback[i]))
 for(const rule of before.rules){
  const slot=slotOf(rule)
  if(slot>8)lines.push('del flood.rule.'+slot)
 }
 return lines
}

export async function writeSlot(query,line,{commands,readback}){
 const slot=Number(line.split('.')[2].split(' ')[0])
 const expected=slot>8?'Err - empty filter slot':readback[slot-1]
 if(!Number.isInteger(slot)||slot<1||slot>254||
    line!==(slot>8?'del flood.rule.'+slot:commands[slot-1]))throw Error('Invalid rule write.')
 await query(line,/^OK(?: - .+)?$/)
 if(await query('get fr.'+slot,/^(.+)$/)!==expected)throw Error('Rule readback mismatch in slot '+slot+'.')
}

export function diagnostics({gates}){
 if(!gates?.repeat)return 'Forwarding restrictions unverified.'
 const flags=[]
 for(const [key,value] of Object.entries(gates)){
  if(!value.startsWith('>'))flags.push(key+' unavailable')
  else if(key==='repeat' && value!=='> on')flags.push('Forwarding disabled')
  else if(key.startsWith('flood.max') && key!=='flood.max.advert' && /^> \d+/.test(value) && parseInt(value.slice(2))<10)
   flags.push(key+' may shorten mapping range')
  else if(key==='flood.channel.data'&&!value.startsWith('> on'))flags.push('Group data restricted')
  else if(key.startsWith('flood.channel.scope')&&!value.startsWith('> 0/'))flags.push('Review '+key)
 }
 return (flags.length?'Review: '+flags.join(', ')+'. ':'')+
   Object.entries(gates).map(([k,v])=>k+' '+v).join(' · ')+' · Battery state and over-the-air forwarding unverified.'
}
