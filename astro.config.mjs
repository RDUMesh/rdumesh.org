import {fileURLToPath} from 'node:url'
import {generate} from './generate-discovery.mjs'

export default {
  integrations: [{
    name: 'rdumesh-discovery',
    hooks: {
      'astro:build:done': ({dir}) => generate(fileURLToPath(dir))
    }
  }]
}
