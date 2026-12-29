// Read one snapshot from Cascade's line-oriented USB console. Never send form data.
export const regionNames=['us','us-east','us-southeast','us-nc','rdu']
export function available(){return 'serial' in navigator}
export async function readCascade(report:(s:string)=>void){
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
  report('Reading '+command+'…')
  let timer:number|undefined
  try{
   const reply=await Promise.race([exchange(command),new Promise<never>((_,reject)=>{
    timer=window.setTimeout(()=>reject(Error('No reply to '+command+'. Check the USB console and retry.')),4000)
   })])
   const match=pattern.exec(reply)
   if(!match)throw Error('Unexpected reply to '+command+'. Check the repeater role and firmware.')
   return match[1].trim()
  }finally{clearTimeout(timer)}
 }
 try{
  report('Opening the USB console…')
  await new Promise(resolve=>setTimeout(resolve,1500))
  const version=await query('ver',/^(.+\d+\.\d+.*)$/)
  await query('get role',/^>\s*(repeater)$/i)
  const name=await query('get name',/^>\s*(.*)$/)
  const region=await query('region default',/^default scope is (\S+)$/)
  const hash=await query('get path.hash.mode',/^>\s*([012])$/)
  const local=await query('get advert.interval',/^>\s*(\d+)$/)
  const flood=await query('get flood.advert.interval',/^>\s*(\d+)$/)
  const wildcard=await query('region get *',/^\*\s*(.*)$/)
  const tree:Record<string,string>={}
  for(const key of regionNames){
   const line=await query('region get '+key,/^(.+)$/)
   tree[key]=/^Err - unknown region$/i.test(line)?'Missing':line
  }
  const filters=await query('get flood.rule',/^(.+)$/)
  return {filters,version,name,region,hash,local,flood,wildcard,tree}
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
