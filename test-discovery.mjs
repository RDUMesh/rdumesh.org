import assert from 'node:assert/strict'
import {build} from './capabilities.mjs'
import {guide} from './discovery.mjs'

const active = build(true,true)
assert.deepEqual(active,build(true,true))
const disabled = build(false,false)
assert.equal(disabled.doc.experimentalAlias,null)
for (const context of disabled.doc.contexts) assert.deepEqual(context.tools,[])
for (const context of active.doc.contexts) {
  for (const tool of context.tools) {
    assert.ok(!disabled.markdown.includes(tool.name) && !guide(disabled).includes(tool.name))
    assert.ok(guide(active).includes(tool.name))
    assert.ok(active.markdown.includes('`'+tool.name+'`'))
  }
}
const first = active.doc.contexts[0].tools[0]
first.description = '<script>alert(1)</script>'
assert.ok(!guide(active).includes('<script>'))
