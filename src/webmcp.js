// This module is also imported during static generation. Resolve globals only at mount.
export function producer(win, doc, nav) {
  for (const [family, api] of [['draft',win.toolManager],['document',doc.modelContext],['navigator',nav.modelContext]]) {
    if (typeof api?.registerTool === 'function') return {family,api}
  }
}

export const field = (description, values) => ({
  type:'string', description, minLength:1, maxLength:100, ...(values ? {enum:values} : {})
})

export function describe(records) {
  const names = new Set()
  return records.map(({name,description,properties={},required=[],effect,example,returns,external=false}) => {
    if (!/^[a-z][a-z_0-9]*$/.test(name) || names.has(name) || !description ||
        !['read','selection'].includes(effect) || !example || !Object.keys(returns).length)
      throw Error('Invalid or duplicate tool '+name)
    names.add(name)
    const fields = Object.fromEntries(Object.entries(returns).map(([key,type])=>
      [key,typeof type==='string'?{type}:type]))
    return {name,description,effect,example,external,
      inputSchema:{type:'object',properties,required,additionalProperties:false},
      outputSchema:{type:'object',required:['revision','source'],
        properties:{revision:{type:'string'},source:{type:'string'},error:{type:'string'},...fields},
        oneOf:[{required:['error']},{required:Object.keys(fields)}]}}
  })
}

function report(name, error) {
  const kind = ['TypeError','InvalidStateError','SecurityError','AbortError','TimeoutError'].includes(error?.name)
    ? error.name : 'Error'
  console.warn('WebMCP',name,kind)
}

export async function publish(target, bundle, owner) {
  const {api,family} = target
  const {tools,handlers,revision,source} = bundle
  if (!revision || !tools.length || Object.keys(handlers).length !== tools.length ||
      tools.some(t=>!Object.hasOwn(handlers,t.name) || typeof handlers[t.name] !== 'function'))
    throw Error('Tool handlers and descriptors disagree')
  const jobs = tools.map(async ({name,description,inputSchema,outputSchema,effect,external}) => {
    const {properties,required} = inputSchema
    const execute = async (input={}, options={}) => {
      const signal = options.signal ? AbortSignal.any([owner,options.signal]) : owner
      signal.throwIfAborted()
      const info = {revision,source}
      if (!input || typeof input!=='object' || Array.isArray(input) ||
          required.some(key=>!Object.hasOwn(input,key)) ||
          Object.entries(input).some(([key,v])=>!Object.hasOwn(properties,key) ||
            typeof v !== 'string' || !v.trim() || v.length>properties[key].maxLength ||
            (properties[key].enum && !properties[key].enum.includes(v))))
        return {...info,error:'Check the required fields and allowed values.'}
      const result = await handlers[name](input,signal)
      signal.throwIfAborted()
      return {...info,...result}
    }
    const read = effect==='read'
    try {
      owner.throwIfAborted()
      if (family==='draft') {
        const annotations = {effectHint:read?'none':'modifies',outputTrustHint:external?'untrusted':'trusted'}
        const naturalLanguageProperties = {description,inputSchema,outputSchema,annotations}
        await api.registerTool({name,execute,naturalLanguageProperties,signal:owner})
      } else {
        const annotations = {readOnlyHint:read,untrustedContentHint:external,consequentialHint:false}
        await api.registerTool({name,description,inputSchema,outputSchema,annotations,execute},{signal:owner})
      }
      return true
    } catch (error) {
      if (!owner.aborted) report(name,error)
      return false
    }
  })
  const count = (await Promise.all(jobs)).filter(Boolean).length
  return {count,state:count===tools.length?'ready':count?'partial':'failed'}
}

let mounted
export function mount(enabled, load, timeout=15000) {
  if (mounted) return mounted
  const data = document.documentElement.dataset
  const target = enabled && producer(window,document,navigator)
  function status(state,count=0) {
    data.webmcp = String(count)
    data.webmcpState = state
    data.webmcpApi = target?.family || 'none'
  }
  if (!target) {
    status(enabled?'unsupported':'disabled')
    return Promise.resolve()
  }
  status('loading')
  const owner = new AbortController()
  const {signal} = owner
  const timer = setTimeout(()=>owner.abort(new DOMException('','TimeoutError')),timeout)
  const stopped = new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))
  const job = Promise.resolve().then(load).then(bundle=>publish(target,bundle,signal))
  mounted = Promise.race([job,stopped]).then(({state,count})=>{
    if (!signal.aborted) status(state,count)
  }).catch(error=>{
    if (error.name!=='AbortError') {
      report('initialization',error)
      status('failed')
    }
  }).finally(()=>clearTimeout(timer))
  window.addEventListener('pagehide',()=>{
    owner.abort()
    mounted = undefined
    window.addEventListener('pageshow',event=>{
      if (event.persisted) mount(enabled,load,timeout)
    },{once:true})
    status('retired')
  },{once:true})
  try { target.api.waitForToolsUntil?.(mounted) } catch (error) { report('readiness',error) }
  return mounted
}
