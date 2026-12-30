import { archives, posts } from '../blog'

export function GET() {
  const paths = ['', 'about-rdumesh/', 'canary/', 'host/', 'repeaters/', ...archives.map(a => a.path + '/'), ...posts.map(p => p.slug + '/')]
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map(path => '<url><loc>https://rdumesh.org/' + path + '</loc></url>').join('\n')}
</urlset>`, { headers: { 'Content-Type': 'application/xml' } })
}
