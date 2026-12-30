import type Metadata from './posts/hello-radio.json'

type Post = typeof Metadata & { changes?: { date: string, summary: string }[] }

const metadata = import.meta.glob<Post>('./posts/*.json', { eager: true, import: 'default' })
const bodies = import.meta.glob<string>('./posts/*.html', { eager: true, query: '?raw', import: 'default' })

export const posts = Object.entries(metadata).map(([file, post]) => {
  const slug = file.slice('./posts/'.length, -5)
  const body = bodies[`./posts/${slug}.html`]
  if (!body || !/^[a-z0-9-]+$/.test(slug)) throw new Error(`Invalid post: ${file}`)
  return { ...post, slug, body }
}).sort((a,b) => b.published.localeCompare(a.published))

export const archives = [
  { path: 'blog', title: 'Blog', entries: posts },
  ...Array.from(new Set(posts.map(p => p.by)), by => {
    const entries = posts.filter(p => p.by === by)
    return { path: 'author/' + by, title: entries[0].author, entries }
  }),
  ...Array.from(new Set(posts.flatMap(p => p.tags)), tag => ({
    path: 'tag/' + tag, title: '#' + tag, entries: posts.filter(p => p.tags.includes(tag))
  }))
]

export const dateLabel = (date: string) => new Date(date).toLocaleDateString('en-US', {
  dateStyle: 'long', timeZone: 'America/New_York'
})
