// Only fixed queries and validated, reviewed settings reach the serial console.
export const regionNames=['us','us-east','us-southeast','us-nc','rdu']
export function available(){return 'serial' in navigator}
type Report=(s:string)=>void
type Query=(command:string, pattern:RegExp)=>Promise<string>
async function session<T>(report:Report, run:(query:Query)=>Promise<T>){
 const port=await (navigator as Navigator & {serial:{requestPort():Promise<{
  open(options:{baudRate:number}):Promise<void>
  readable:ReadableStream<Uint8Array>
  writable:WritableStream<Uint8Array>
  close():Promise<void>
 }>}}).serial.requestPort()
 await port.open({baudRate:115200})
 const reader=port.readable.getReader()
 const writer=port.writable.getWriter()
 const decoder=new TextDecoder()
 let pending=''
 async function exchange(command:string){
  await writer.write(new TextEncoder().encode(command+'\r'))
  for(;;){
   const {value,done}=await reader.read()
   if(done) throw Error('USB disconnected.')
   pending+=decoder.decode(value,{stream:true})
   if(pending.length>16384) throw Error('Unexpected console output.')
   const lines=pending.split(/\r\n|[\r\n]/)
   pending=lines.pop()!
   for(const line of lines){
    const reply=/^\s*->\s*(.*)$/.exec(line)
    if(reply)return reply[1].trim()
   }
  }
 }
 async function query(command:string,pattern:RegExp){
  report(command+'…')
  let timer:number|undefined
  try{
   const reply=await Promise.race([exchange(command),new Promise<never>((_,reject)=>{
    timer=window.setTimeout(()=>reject(Error('No reply to '+command+'. Check the USB console and retry.')),4000)
   })])
   const match=pattern.exec(reply)
   if(!match)throw Error('Unexpected reply to '+command+'. Check the repeater role and firmware.')
   return (match[1]??match[0]).trim()
  }finally{clearTimeout(timer)}
 }
 try{
  report('Opening the USB console…')
  await new Promise(resolve=>setTimeout(resolve,1500))
  return await run(query)
 }finally{
  await reader.cancel().catch(()=>{})
  reader.releaseLock()
  writer.releaseLock()
  await port.close().catch(()=>{})
 }
}

export const policy = ['del flood.rule all',
 'set flood.rule.1 type=grp_txt hops=all channel=public in=none stop',
 'set flood.rule type=grp_txt hops=all channel=#hamradio in=none stop',
 'set flood.rule type=grp_txt hops=all channel=#rdumesh in=none stop',
 'region denyf * except-text',
 'region save',
 'set flood.rule type=any hops=all in=none drop']

function isSlot(line:string,slot:number){
 return line.startsWith('> '+slot+' ')||line.startsWith('set fr.'+slot+' ')
}

async function snapshot(query:Query){
  const version=await query('ver',/^(.+\d+\.\d+.*)$/)
  await query('get role',/^>\s*(repeater)$/i)
  const key=await query('get public.key',/^>\s*([0-9a-f]{64})$/i)
  const name=await query('get name',/^>\s*(.*)$/)
  const reportedRegion=await query('region default',/^default scope is (\S+)$/)
  // Cascade uses ID 0 for both the wildcard and an unset default.
  // Wildcard forwarding is independent and must still be checked below.
  const region=reportedRegion==='<null>'?'*':reportedRegion
  const hash=await query('get path.hash.mode',/^>\s*([012])$/)
  const local=await query('get advert.interval',/^>\s*(\d+)$/)
  const flood=await query('get flood.advert.interval',/^>\s*(\d+)$/)
  const wildcard=await query('region get *',/^\*\s*(.*)$/)
  const tree:Record<string,string>={}
  for(const key of regionNames){
   const line=await query('region get '+key,/^(.+)$/)
   if(/^Err - unknown region$/i.test(line))tree[key]='Missing'
   else if(line.split(' ')[0].toLowerCase()===key)tree[key]=line
   else throw Error('Could not confirm exact region '+key+'. Check the region tree manually.')
  }
  const filters=await query('get flood.rule',/^(.+)$/)
  const rules:string[]=[]
  let complete=!filters.includes('...')
  if(!complete){
   // The summary is capped at 160 bytes. Query the board's capacity, then
   // include empty slots in the scan because operators can leave gaps.
   const range=await query('get flood.rule.255',/^(.+)$/)
   const limit=Number(/^Err - filter slot(?: must be|:) 1-(\d+)$/.exec(range)?.[1])
   if(limit>=1&&limit<=254){
    for(let slot=1;slot<=limit;slot++){
     const line=await query('get flood.rule.'+slot,/^(.+)$/)
     if(line==='Err - empty filter slot')continue
     if(!isSlot(line,slot))throw Error('Could not read filter slot '+slot+'.')
     rules.push(line)
    }
    complete=true
   }
  }else{
   for(const match of filters.matchAll(/(?:^|\s)(\d{1,3})=/g)){
    const line=await query('get flood.rule.'+match[1],/^(.+)$/)
    if(!isSlot(line,Number(match[1])))throw Error('Unexpected rule detail.')
    rules.push(line)
   }
  }
  return {key,rules,filters,complete,version,name,reportedRegion,region,hash,local,flood,wildcard,tree}
}

export type Snapshot=Awaited<ReturnType<typeof snapshot>>
export function readCascade(report:Report){return session(report,snapshot)}

export type Selection={
 name:string; region:string; hash:string; local:string; flood:string; replace:boolean
}
export function additions(before:Snapshot){
 return regionNames.flatMap((name,i)=>before.tree[name]==='Missing'
  ? [{name,parent:regionNames[i-1]??'*'}]:[])
}
export function plan(before:Snapshot, target:Selection){
 const {name,region,hash,local,flood,replace}=target
 if(!['*',...regionNames].includes(region)||!/^\d+$/.test(local)||Number(local)%2||
    Number(local)<60||Number(local)>240||!/^\d+$/.test(flood)||Number(flood)<3||
    Number(flood)>168||! /^[012]$/.test(hash))throw Error('Invalid settings.')
 const lines:string[]=[]
 if(name!==before.name){
  if(!/^[a-zA-Z0-9][a-zA-Z0-9 ._-]{0,23}$/.test(name))throw Error('Invalid name.')
  lines.push('set name '+name)
 }
 const missing=additions(before)
 for(const {name,parent} of missing)lines.push('region put '+name+' '+parent)
 if(region!==before.region)lines.push('region default '+region)
 if(missing.length||region!==before.region)lines.push('region save')
 if(hash!==before.hash)lines.push('set path.hash.mode '+hash)
 if(local!==before.local)lines.push('set advert.interval '+local)
 if(flood!==before.flood)lines.push('set flood.advert.interval '+flood)
 if(replace)lines.push(...policy,'region get *','get flood.rule')
 return lines
}

export function matchesPolicy(snapshot:Snapshot){
 if(!snapshot.complete||snapshot.wildcard!=='except-text'||snapshot.rules.length!==4)return false
 return ['public','#hamradio','#rdumesh','*'].every((channel,i)=>{
  const type=i===3?'any':'grp_txt'
  const action=i===3?'drop priority=0':'priority=0 stop'
  const expected=`> ${i+1} type=${type} mode=radio hops=all channel=${channel} prefix=* in=none ${action}`
  return snapshot.rules[i].replace(/\s+/g,' ').trim()===expected
 })
}

function verifyRules(after:Snapshot){
 if(after.wildcard!=='except-text'||after.rules.length!==4||after.filters.includes('...'))
  throw Error('Wildcard or rule count mismatch.')
 const channels=['public','#hamradio','#rdumesh','*']
 after.rules.forEach((line,i)=>{
  const words=line.replace(/^> /,'').toLowerCase().split(/\s+/)
  const required=[String(i+1),'type='+(i===3?'any':'grp_txt'),'channel='+channels[i],
   'in=none','hops=all',i===3?'drop':'stop']
  if(!required.every(word=>words.includes(word)))throw Error('Check flood rule '+(i+1)+' manually.')
 })
}

export function applyCascade(before:Snapshot,target:Selection,report:Report){
 const commands=plan(before,target)
 return session(report,async query=>{
  const fresh=await snapshot(query)
  if(JSON.stringify(fresh)!==JSON.stringify(before))
   throw Error('Device or settings changed since review. Read again.')
  if(target.replace){
   if(!/^>\s*(off$|\d+=)/i.test(before.filters)||!before.complete)
    throw Error('Incomplete rule summary. Review filters manually.')
   await query('get flood.rule.4',/^(?:>\s*4\s+.+|set fr\.4 .+|Err - empty filter slot)$/i)
  }
  let last=''
  try{
   for(const line of commands){
    if(line==='region get *'||line==='get flood.rule')continue // included in snapshot below
    last=line
    if(line.startsWith('region put ')){
     await query(line,/^OK - \(flood allowed\)$/)
    }else if(line.startsWith('region default ')){
     const scope=await query(line,/^default scope is now (\S+)$/)
     if(scope!==target.region)throw Error('Unexpected region.')
    }else if(line==='region save'){
     await query(line,/^OK$/)
     for(const {name,parent} of additions(before)){
      const expected=name+(parent==='*'?'':' ('+parent+')')+' F'
      if(await query('region get '+name,/^(.+)$/)!==expected)throw Error('Check new region '+name+'.')
     }
    }else if(line.startsWith('set flood.rule')||line==='del flood.rule all'){
     await query(line,/^OK(?: - .+)?$/)
    }else await query(line,/^OK$/)
   }
   last='' // All writes acknowledged. Report verification errors separately.
   const after=await snapshot(query)
   for(const key of ['name','region','hash','local','flood'] as const)
    if(after[key]!==target[key])throw Error('Readback mismatch for '+key+': expected '+target[key]+', received '+after[key]+'.')
   if(after.key!==before.key)throw Error('Identity changed.')
   if(target.replace)verifyRules(after)
   else if(after.filters!==before.filters||JSON.stringify(after.rules)!==JSON.stringify(before.rules)||
    after.wildcard!==before.wildcard)throw Error('Check the forwarding policy manually.')
   return after
  }catch(error){
   if(!last)throw Error('Writes acknowledged, verification incomplete. '+String(error)+' Read again before retrying.')
   throw Error('Partial changes possible. Last command: '+last+'. '+String(error)+' Read again before retrying.')
  }
 })
}
