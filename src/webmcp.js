// Support the ToolManager draft and the earlier Chromium ModelContext trial.
export const manager = () => window.toolManager ?? navigator.modelContext
export const field = (description, values) => ({
  type:'string', description, minLength:1, maxLength:100, ...(values ? {enum:values} : {})
})
export function register(tools, revision, source) {
  const api = manager()
  if (!api?.registerTool || !revision) return
  const ready = Promise.all(tools.map(async ({name,description,properties={},required=[],run}) => {
    const inputSchema = {type:'object',properties,required,additionalProperties:false}
    const execute = async (input={}) => {
      const info = {revision,source}
      if (!input || typeof input!=='object' || Array.isArray(input) ||
          required.some(key=>!Object.hasOwn(input,key)) ||
          Object.entries(input).some(([key,v])=>!Object.hasOwn(properties,key) ||
            typeof v !== 'string' || !v.trim() || v.length>100 ||
            (properties[key].enum && !properties[key].enum.includes(v))))
        return {...info,error:'Check the required fields and allowed values.'}
      return {...info,...await run(input)}
    }
    if (api===window.toolManager) {
      const naturalLanguageProperties = {description,inputSchema,outputSchema:{type:'object',additionalProperties:true}}
      await api.registerTool({name,execute,naturalLanguageProperties})
    } else {
      await api.registerTool({name,description,inputSchema,execute})
    }
  }))
  ready.catch(()=>console.warn('Some RDUMesh browser tools are unavailable.'))
  api.waitForToolsUntil?.(ready)
}
