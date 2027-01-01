// Only fixed queries and validated, reviewed settings reach the serial console.
import network from '../catalog/network.json'
export const regionNames=network.regions.map(region=>region.id).reverse()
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

import {inspect,differences,writeSlot} from './forwarding.js'
export {diagnostics} from './forwarding.js'
const forwarding=network.profiles.repeater.forwarding
export const {build,commands,readback}=forwarding
export const policy=commands

async function snapshot(query:Query){
  const version=await query('ver',/^(.+\d+\.\d+.*)$/)
  await query('get role',/^>\s*(repeater)$/i)
  if(!/^v[0-9.]+-halo-keymind-cascade-dev-[a-f0-9]+(?: |$)/i.test(version))throw Error('Use KeyMind Cascade. Other distributions require their own setup tools.')
  const key=await query('get public.key',/^>\s*([0-9a-f]{64})$/i)
  const name=await query('get name',/^>\s*(.*)$/)
  const reportedRegion=await query('region default',/^default scope is (\S+)$/)
  // Cascade uses ID 0 for both the wildcard and an unset default.
  // Wildcard forwarding is independent and must still be checked below.
  const region=reportedRegion==='<null>'?'*':reportedRegion
  const hash=await query('get path.hash.mode',/^>\s*([012])$/)
  const local=await query('get advert.interval',/^>\s*(\d+)$/)
  const flood=await query('get flood.advert.interval',/^>\s*(\d+)$/)
  const reply=await query('gps advert',/^(.+)$/)
  const position=/^>\s*(prefs|share|none)$/i.exec(reply)?.[1].toLowerCase()??'unsupported'
  const wildcard=await query('region get *',/^\*\s*(.*)$/)
  const tree:Record<string,string>={}
  for(const key of regionNames){
   const line=await query('region get '+key,/^(.+)$/)
   if(/^Err - unknown region$/i.test(line))tree[key]='Missing'
   else if(line.split(' ')[0].toLowerCase()===key)tree[key]=line
   else throw Error('Could not confirm exact region '+key+'. Check the region tree manually.')
  }
  return {position,key,...await inspect(query,version,forwarding),version,name,reportedRegion,region,hash,local,flood,wildcard,tree}
}

export type Snapshot=Awaited<ReturnType<typeof snapshot>>
export function readCascade(report:Report){return session(report,snapshot)}

export type Selection={
 name:string; region:string; hash:string; local:string; flood:string; useSaved:boolean; replace:boolean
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
 if(replace)lines.push(...differences(before,forwarding))
 const missing=additions(before)
 for(const {name,parent} of missing)lines.push('region put '+name+' '+parent)
 if(region!==before.region)lines.push('region default '+region)
 const open=replace && before.wildcard!=='F' && !(region==='*' && region!==before.region)
 if(open)lines.push(policy[8])
 if(open||missing.length||region!==before.region)lines.push('region save')
 if(hash!==before.hash)lines.push('set path.hash.mode '+hash)
 if(local!==before.local)lines.push('set advert.interval '+local)
 if(flood!==before.flood)lines.push('set flood.advert.interval '+flood)
 if(target.useSaved&&before.position!=='prefs'&&before.position!=='unsupported')lines.push('gps advert prefs')

 return lines
}

export function matchesPolicy(snapshot:Snapshot){
 return snapshot.complete && snapshot.generalized && snapshot.wildcard==='F' &&
   JSON.stringify(snapshot.rules)===JSON.stringify(readback)
}

export function applyCascade(before:Snapshot,target:Selection,report:Report){
 if(!before.generalized||!before.complete)throw Error('Inspection only. Check firmware and capacity.')
 const commands=plan(before,target)
 return session(report,async query=>{
  const fresh=await snapshot(query)
  if(JSON.stringify(fresh)!==JSON.stringify(before))
   throw Error('Device or settings changed since review. Read again.')
  let last=''
  try{
   for(const line of commands){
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
    }else if(line==='gps advert prefs'){
     await query(line,/^ok$/i)
    }else if(line.startsWith('set flood.rule')||line.startsWith('del flood.rule.')){
     await writeSlot(query,line,forwarding)
    }else await query(line,/^OK$/)
   }
   last='' // All writes acknowledged. Report verification errors separately.
   const after=await snapshot(query)
   for(const key of ['name','region','hash','local','flood'] as const)
    if(after[key]!==target[key])throw Error('Readback mismatch for '+key+': expected '+target[key]+', received '+after[key]+'.')
   const expectedPosition=target.useSaved&&before.position!=='unsupported'?'prefs':before.position
   if(after.position!==expectedPosition)throw Error('Readback mismatch for position advertising.')
   if(after.key!==before.key||after.version!==before.version)throw Error('Identity or firmware changed.')
   if(target.replace){
    if(!matchesPolicy(after))throw Error('Wildcard or eight-rule readback mismatch. Inspect the radio before retrying.')
   }
   else if(after.filters!==before.filters||JSON.stringify(after.rules)!==JSON.stringify(before.rules)||
    after.wildcard!==before.wildcard)throw Error('Check the forwarding policy manually.')
   return after
  }catch(error){
   if(!last)throw Error('Writes acknowledged, verification incomplete. '+String(error)+' Read again before retrying.')
   throw Error('Partial changes possible. Last command: '+last+'. '+String(error)+' Read again before retrying.')
  }
 })
}
