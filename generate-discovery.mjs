import {mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {build} from './capabilities.mjs'

export function generate(root) {
  const {doc,json,markdown} = build(process.env.PUBLIC_WEBMCP==='true',process.env.PUBLIC_WEBMCP_ALIAS!=='false')
  mkdirSync(join(root,'agents'),{recursive:true})
  writeFileSync(join(root,'agents/capabilities.json'),json)
  writeFileSync(join(root,'llms.txt'),markdown)
  const alias = join(root,'.well-known/webmcp')
  if (doc.experimentalAlias) {
    mkdirSync(join(root,'.well-known'),{recursive:true})
    writeFileSync(alias,json)
  } else rmSync(alias,{force:true})
}
