import resources from './catalog/resources.json' with {type:'json'}
import lock from './catalog/lock.json' with {type:'json'}

const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;')
const link = (url,text) => '<a href="'+escape(url)+'">'+escape(text)+'</a>'

export function discovery(site, contexts, enabled, alias) {
  const portal = site === 'portal'
  const origin = resources[site]
  const peer = portal ? resources.flasher : resources.portal
  for (const url of [origin,peer]) {
    if (!['https://rdumesh.org/','https://flasher.rdumesh.org/'].includes(url))
      throw Error('Unexpected discovery origin')
  }
  const title = portal ? 'RDUMesh portal' : 'RDUMesh radio flasher'
  const purpose = portal
    ? 'Find MeshCore settings, channels and setup steps for Raleigh, Durham, Chapel Hill and the surrounding counties. A county match does not predict reception.'
    : 'Check radio variants and available firmware. Choose the correct role before looking up a board. An available build does not establish hardware qualification.'
  const safety = portal ? 'All portal tools are read-only.' :
    'Only select a build on explicit request. Selection changes the page only. It cannot confirm, connect, download, erase or flash. Back up first and verify the exact hardware yourself.'
  const availability = enabled
    ? 'Open a launch page in a compatible browser and check its live WebMCP tools before use.'
    : 'WebMCP is disabled for this build. Use the public data files instead.'
  const doc = {
    format:'RDUMesh discovery', version:1, site, origin, peer,
    guide:origin+'agents/', capabilities:origin+'agents/capabilities.json',
    data:origin+'data/v1/manifest.json', siteRevision:process.env.GITHUB_SHA || 'local',
    catalogRevision:lock.revision, enabled, availability, safety,
    experimentalAlias:alias ? origin+'.well-known/webmcp' : null,
    contexts:contexts.map(({role,tools})=>({
      role, launch:portal ? origin : origin+'?role='+role, tools:enabled ? tools : []
    }))
  }
  const other = portal ? 'Radio flasher' : 'Network portal'
  const markdown = [
    '# '+title, '', '> '+purpose, '', availability, safety, '',
    '- [Repeater policy](https://rdumesh.org/repeaters/#filters) — profiles.repeater.forwarding in network.json. Full Cascade 1.19.0.2 only. Keep saved rules unless explicitly confirmed. Radio delivery unverified.',
    '- [Agent guide]('+doc.guide+')', '- [Capabilities]('+doc.capabilities+')',
    '- [Public data]('+doc.data+')', '- ['+other+']('+peer+')',
    '- [Related agent guide]('+peer+'agents/)',
    '- [Related data]('+peer+'data/v1/manifest.json)', '',
    ...doc.contexts.map(c=>'- ['+c.role+']('+c.launch+')'+
      (c.tools.length ? ' — '+c.tools.map(t=>'`'+t.name+'`').join(', ') : '')), ''
  ].join('\n')
  return {doc, markdown, json:JSON.stringify(doc,null,2)+'\n', title, purpose, other}
}

function toolCard({name,description,effect,inputSchema,example}) {
  const args = Object.entries(inputSchema.properties).map(([key,p])=>
    '<li><code>'+escape(key)+'</code> · '+(inputSchema.required.includes(key)?'required':'optional')+
    ' · '+escape(p.description)+(p.enum?' · '+escape(p.enum.join(', ')):'')+'</li>').join('')
  return '<div class="tool"><h3>'+escape(name)+'</h3><small>'+
    (effect==='read'?'Read only':'Changes the visible selection')+'</small><p>'+escape(description)+
    '</p><ul>'+args+'</ul><p>Example input</p><pre>'+escape(JSON.stringify(example,null,2))+'</pre></div>'
}

export function guide({doc,title,purpose,other}) {
  return `<style>
  .agent-guide{max-width:54rem;margin:2rem auto;padding:1rem;font:1rem/1.6 system-ui;overflow-wrap:anywhere}
  .agent-guide h1,.agent-guide h2,.agent-guide h3{font:700 1.4rem/1.25 system-ui;letter-spacing:normal;margin:1.5rem 0 .6rem}
  .agent-guide h1{font-size:clamp(2rem,6vw,3.2rem)}
  .agent-guide a{color:inherit;text-decoration:underline;text-underline-offset:.2em}
  .agent-guide .tool{border-top:1px solid #81949e80;margin-top:1.5rem}
  .agent-guide small{font-weight:bold}
  .agent-guide pre{padding:1rem;background:#163246;color:white;white-space:pre-wrap;border-radius:.5rem}
  .agent-guide ul{padding-left:1.3rem}
  </style><main class="agent-guide">
  <a href="/">← ${title}</a>
  <h1>Agent guide</h1><p><a href="https://rdumesh.org/repeaters/#filters">Repeater policy</a> · Read profiles.repeater.forwarding in network.json for the exact build, commands and expected replies. Check role and eight generalized slots on the radio. Back up and confirm before replacing changed rows or deleting extras. Wildcard forwarding preserves independent gates. Catalog validation cannot establish radio delivery.</p><p>${purpose}</p><p>${doc.availability} ${doc.safety}</p>
  <p>${link(doc.capabilities,'Capability schemas')} · ${link(doc.data,'Public JSON data')} · ${link('/llms.txt','Text summary')}</p>
  <p>Use the data manifest without JavaScript. Match the site revision before combining files. These URLs do not execute tools.</p>
  ${doc.experimentalAlias?'<p>The '+link(doc.experimentalAlias,'experimental alias')+' is an RDUMesh convention.</p>':''}
  ${doc.enabled && doc.site==='flasher'?'<p>Replace placeholders with the exact ID from the device list and a matching family and folder from the release list. Reload and query again if the selection is stale.</p>':''}
  ${doc.contexts.map(c=>'<section><h2>'+link(c.launch,'Open '+c.role)+'</h2>'+c.tools.map(toolCard).join('')+'</section>').join('')}
  <h2>Continue on the other site</h2>
  <p>${link(doc.peer,other)} · ${link(doc.peer+'agents/','Related agent guide')} · ${link(doc.peer+'data/v1/manifest.json','Related data')}</p>
  </main>`
}
