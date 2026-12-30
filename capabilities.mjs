import {tools} from './src/descriptors.js'
import {discovery} from './discovery.mjs'

export const build = (enabled,alias) => discovery('portal',[{role:'portal',tools}],enabled,alias)
