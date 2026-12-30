export function GET() {
  const policy = import.meta.env.PUBLIC_RDUMESH_LIVE === 'true'
    ? 'Allow: /\nSitemap: https://rdumesh.org/sitemap.xml'
    : 'Disallow: /'
  return new Response(`User-agent: *\n${policy}\n`, {
    headers: { 'Content-Type': 'text/plain' }
  })
}
