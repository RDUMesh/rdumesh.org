// MeshCore Bluetooth Companion frames. Only keep the fields needed for onboarding.
const encoder=new TextEncoder()
function decode(bytes:Uint8Array){
 const end=bytes.indexOf(0)
 return new TextDecoder('utf-8',{fatal:true}).decode(end<0?bytes:bytes.subarray(0,end))
}
const uuid=(n:number)=>'6e40000'+n+'-b5a3-f393-e0a9-e50e24dcca9e'
type Characteristic=EventTarget & {value:DataView;startNotifications():Promise<void>;writeValueWithResponse(frame:Uint8Array):Promise<void>}
type Device=EventTarget & {gatt:{connect():Promise<{getPrimaryService(id:string):Promise<{getCharacteristic(id:string):Promise<Characteristic>}>}>;disconnect():void}}
type Bluetooth={requestDevice(options:object):Promise<Device>}
const bluetooth=(navigator as Navigator & {bluetooth?:Bluetooth}).bluetooth
export const supported=!!bluetooth
const channels=['#test','#rdumesh','#raleigh','#cary','#apex','#durham','#bullcity','#hamradio','#2600','#emergency']
const same=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((v,i)=>b[i]===v)
async function publicKey(label:string){
 return new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(label))).slice(0,16)
}
const preset=new Uint8Array(10)
const radio=new DataView(preset.buffer)
radio.setUint32(0,910525,true)
radio.setUint32(4,62500,true)
preset.set([7,5],8)
type Progress=(percent:number,message:string)=>void
type Request=(command:number[],reply:number)=>Promise<Uint8Array>
const check=(ok:boolean,message='Incompatible radio')=>{if(!ok)throw Error(message)}

async function read(send:Request,progress:Progress,start:number,end:number){
 const device=await send([22,3],13)
 check(device.length>=82&&device[1]>=10&&device[3]>0&&device[80]<=1&&device[81]<=2)
 const self=await send([1,3,0,0,0,0,0,0,...encoder.encode('RDUMesh')],5)
 check(self.length>=58&&self[1]===1)
 const scope=await send([64],28)
 check(scope.length===1||scope.length===48)
 const found=new Set<string>(),free:number[]=[]
 for(let i=0;i<device[3];i++){
  const frame=await send([31,i],18)
  check(frame.length===50&&frame[1]===i)
  const name=decode(frame.slice(2,34))
  if(!name&&i>0&&frame.slice(34).every(v=>v===0))free.push(i)
  if(channels.includes(name.toLowerCase())){
   check(same(frame.slice(34),await publicKey(name.toLowerCase())),'Channel conflict '+name.toLowerCase())
   found.add(name.toLowerCase())
  }
  progress(start+Math.round((i+1)*(end-start)/device[3]),start<50?'Checking channels…':'Verifying settings…')
 }
 return {name:decode(self.slice(58)),radio:self.slice(48,58),repeat:device[80],hash:device[81],
  scoped:scope.length===48&&decode(scope.slice(1,32)).replace(/^#/,'')==='rdu'&&same(scope.slice(32),await publicKey('#rdu')),
  missing:channels.filter(c=>!found.has(c)),free}
}

// Chromium can report several pairing failures as the same NetworkError.
// Use the failed step to suggest recovery without claiming a specific cause.
type Phase='choose'|'connect'|'service'|'pair'|'read'
export class SetupError extends Error {}
function recovery(error:unknown,phase:Phase){
 const reason=error instanceof Error?error.name:''
 const message=error instanceof Error?error.message:''
 if(message==='Canceled')return 'Canceled. No changes made.'
 if(reason==='SecurityError'||reason==='NotAllowedError')
  return 'Bluetooth access is blocked. Allow Bluetooth for this site and your browser in system settings, then try again.'
 if(phase==='choose'){
  if(reason==='NotFoundError')return 'No radio selected. Turn on your radio, disconnect it from the MeshCore app and choose it again.'
  return 'Couldn’t open Bluetooth. Turn Bluetooth on and try again in Chrome or Edge.'
 }
 if(phase==='service'&&reason==='NotFoundError')
  return 'This device didn’t offer the MeshCore connection. Choose a radio running Bluetooth Companion firmware.'
 if(phase==='pair'||/authenticat|pairing|passkey|pin code/i.test(message))
  return 'Pairing didn’t finish. Accept the Bluetooth prompt and enter the radio’s PIN. For a screenless radio, try 123456 unless you changed it.'
 if(phase==='connect'||phase==='service')
  return 'Couldn’t connect. Move the radio closer, disconnect it from other apps and try again.'
 if(message==='Disconnected')return 'Bluetooth disconnected. Keep the radio nearby and reconnect. No settings changed.'
 if(message==='No free channels')return 'Not enough channel slots. Free up space in MeshCore or add channels manually.'
 if(message.startsWith('Channel conflict '))return `Check ${message.split(' ')[2]} in MeshCore. Its key differs from the public channel key. Nothing was replaced.`
 if(message==='Channel changed')return 'A channel changed during setup. Disconnect other apps and try again.'
 if(message==='Check repeat mode')return 'This radio has repeat mode enabled. Check its radio settings in MeshCore before continuing.'
 if(message==='Incompatible radio')return 'Check that your radio runs current MeshCore Bluetooth Companion firmware.'
 return 'The radio didn’t respond. Disconnect the MeshCore app and try again. If prompted, confirm the PIN.'
}

export async function configure(progress:Progress,ask:(name:string,signal:AbortSignal)=>Promise<string>){
 let device:Device
 try{device=await bluetooth!.requestDevice({filters:[{services:[uuid(1)]},{namePrefix:'MeshCore'}],optionalServices:[uuid(1)]})}
 catch(error){throw new SetupError(recovery(error,'choose'))}
 let phase:Phase='connect'
 const abort=new AbortController()
 let writing=false
 const lost=()=>abort.abort()
 device.addEventListener('gattserverdisconnected',lost)
 try{
  progress(6,'Connecting…')
  const server=await device.gatt.connect()
  phase='service'
  const service=await server.getPrimaryService(uuid(1))
  const rx=await service.getCharacteristic(uuid(2))
  const tx=await service.getCharacteristic(uuid(3))
  phase='pair'
  progress(9,'Confirm pairing…')
  await tx.startNotifications()
  phase='read'
  const send:Request=(bytes,expected)=>new Promise((resolve,reject)=>{
   const finish=(data?:Uint8Array,error?:unknown)=>{
    clearTimeout(timer)
    tx.removeEventListener('characteristicvaluechanged',receive)
    abort.signal.removeEventListener('abort',fail)
    if(data)resolve(data)
    else reject(error??Error(abort.signal.aborted?'Disconnected':'Check connection'))
   }
   const fail=()=>finish()
   const receive=()=>{
    const value=tx.value
    const data=new Uint8Array(value.buffer,value.byteOffset,value.byteLength)
    if(data[0]===expected)finish(data.slice())
    else if(data[0]===1)finish()
   }
   const timer=setTimeout(fail,8000)
   if(abort.signal.aborted)return fail()
   abort.signal.addEventListener('abort',fail)
   tx.addEventListener('characteristicvaluechanged',receive)
   rx.writeValueWithResponse(new Uint8Array(bytes)).catch(error=>finish(undefined,error))
  })
  progress(12,'Reading radio…')
  const current=await read(send,progress,14,38)
  check(current.free.length>=current.missing.length,'No free channels')
  check(!current.repeat||same(current.radio,preset),'Check repeat mode')
  const requested=await ask(current.name,abort.signal)
  check(!abort.signal.aborted,'Disconnected')
  const changes:number[][]=[]
  if(requested!==current.name)changes.push([8,...encoder.encode(requested)])
  if(!same(current.radio,preset))changes.push([11,...preset,current.repeat])
  if(current.hash!==1)changes.push([61,0,1])
  if(!current.scoped){
   const command=new Uint8Array(48)
   command.set([63,...encoder.encode('rdu')])
   command.set(await publicKey('#rdu'),32)
   changes.push([...command])
  }
  for(const [i,label] of current.missing.entries()){
   const slot=current.free[i]
   const frame=await send([31,slot],18)
   check(frame.length===50&&frame[1]===slot&&frame[2]===0&&frame.slice(34).every(v=>v===0),'Channel changed')
   const command=new Uint8Array(50)
   command.set([32,slot,...encoder.encode(label)])
   command.set(await publicKey(label),34)
   changes.push([...command])
  }
  for(const [i,command] of changes.entries()){
   writing=true
   progress(42+Math.round(i*33/changes.length),'Updating radio…')
   await send(command,0)
  }
  progress(78,'Verifying settings…')
  const after=await read(send,progress,79,99)
  check(after.name===requested&&same(after.radio,preset)&&after.repeat===current.repeat&&after.hash===1&&after.scoped&&!after.missing.length)
 }catch(error){
  if(writing)throw new SetupError('Setup couldn’t be verified. Some changes may have saved. Reconnect to check your radio.')
  throw new SetupError(recovery(error,phase))
 }finally{
  device.removeEventListener('gattserverdisconnected',lost)
  device.gatt.disconnect()
 }
}
