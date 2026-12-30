import { archives, posts } from '../blog'

export function GET() {
  const pages = Object.keys(import.meta.glob('./**/*.astro'))
    .filter(file => !file.includes('[') && !['./404.astro', './500.astro'].includes(file))
    .map(file => file.slice(2, -6).replace(/(^|\/)index$/, '$1').replace(/([^/])$/, '$1/'))
  const paths = [...pages, ...archives.map(a => a.path + '/'), ...posts.map(p => p.slug + '/')].sort()
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map(path => '<url><loc>https://rdumesh.org/' + path + '</loc></url>').join('\n')}
</urlset>`, { headers: { 'Content-Type': 'application/xml' } })
}
