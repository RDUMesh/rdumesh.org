import {datasets, lock, resources} from '../../../network.js'
import {createHash} from 'node:crypto'

export function getStaticPaths() {
  const files = Object.entries(datasets).map(([dataset, data]) => ({
    params:{dataset}, props:{body: JSON.stringify(data)+'\n'}
  }))
  const manifest = {...lock, siteRevision:process.env.GITHUB_SHA || 'local',
    files:Object.fromEntries(files.map(({params,props}) => [params.dataset,{
      url:resources.portal+'data/v1/'+params.dataset+'.json',
      sha256:createHash('sha256').update(props.body).digest('hex')
    }]))}
  return [...files,{params:{dataset:'manifest'},props:{body:JSON.stringify(manifest)+'\n'}}]
}
export function GET({props}) {
  return new Response(props.body,{headers:{'Content-Type':'application/json'}})
}
