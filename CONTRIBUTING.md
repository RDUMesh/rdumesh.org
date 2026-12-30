# Contributing to RDUMesh

## Submit a blog article

**Open a GitHub pull request against `main` with your article and photos.** You can submit directly. If you want feedback on an idea or help preparing the files, choose **Issues → New issue → Blog article idea** first.

We welcome local stories, field reports, hardware experiments and explanations for beginners. What did you try? What surprised you? What could a neighbor learn from it? For changes to everyday setup instructions, link to the relevant portal guide and flag any correction in your PR.

### 1. Start a branch

On GitHub, fork the repository if you need to, then create a branch from `main` such as `post/durham-radio-walk`. You can use **Add file → Create new file** and **Upload files** in the browser. Save all files to the same branch. No local setup is required to submit.

Choose a short, unique slug using lowercase letters, numbers and hyphens. Check existing posts, site pages and the [original URL inventory](content-audit.md) for conflicts. The example below creates **/durham-radio-walk/**. The blog listing lives at **/blog/**. Keep the slug fixed after publication, even if the headline changes.

### 2. Add two files and a cover image

Replace the illustrative details below with your own. Use the same filename stem for both files.

**`src/posts/durham-radio-walk.json`**

```json
{
  "title": "A radio walk in Durham",
  "seo": "Testing MeshCore reception on foot in Durham | RDUMesh",
  "description": "How two neighbors compared radio reception at a wooded trail and a nearby clearing in Durham.",
  "excerpt": "Could we get a reply just by walking out from under the trees?",
  "author": "River",
  "by": "river",
  "published": "2026-12-15T17:00:00.000Z",
  "modified": "2026-12-15T17:00:00.000Z",
  "tags": ["community", "rf"],
  "cover": "/content/images/durham-radio-walk.jpg",
  "alt": "A handheld radio beside a trail leading into a clearing",
  "caption": "Photo by River"
}
```

- `author` is your public byline. A handle is welcome. `by` is the permanent slug for your author page. Reuse it if you've written here before. Look in [existing articles](src/posts/) for relevant tag slugs.
- Use UTC timestamps ending in `Z`. Start with the same proposed time for both fields. Dates display in North Carolina time. Reviewers should confirm the publication date before merging. **Future dates do not delay publication.** Use a draft PR for work in progress.
- Upload the example cover to `public/content/images/durham-radio-walk.jpg` or change the path to match your file. Omit `public` from image URLs. Include meaningful alt text and credit the photographer. Use only material you have permission to publish.

**`src/posts/durham-radio-walk.html`**

```html
<p>We picked two places along the same trail and arranged a radio check with a neighbor.</p>
<h2 id="what-we-tried">What we tried</h2>
<p>We kept the radio and antenna the same and recorded whether we heard a reply at each stop.</p>
```

Write the rest of your story in the HTML file. The site adds the headline, byline, date, excerpt, cover and tags. Start sections with `<h2>` and give them stable IDs for links. Use simple HTML without scripts, event handlers or tracking embeds. The site renders both the article and caption as HTML.

For field reports, include conditions, equipment, firmware and what you actually observed. A map marker alone doesn't establish coverage. Cite sources for technical claims. Leave out private addresses, exact host coordinates, access arrangements and identifying photo metadata. Check consent before naming others. These precautions apply to issues, PRs and file history too.

### 3. Open the pull request

Choose **Compare & pull request** with this repository's `main` as the base. Use a title such as **Blog: A radio walk in Durham**. Fill in the article section of the PR template, link any related issue and mention anything you'd like help checking. A draft PR is visible to people with repository access.

The site generates the blog, author and tag listings and sitemap. You only need to submit your source files and media. Leave the historical inventory and generated `dist/` files alone.

### Preview and review

If you're using GitHub in a browser, ask a reviewer to run these checks. For a local preview use Node 26, Python 3 and the Python package `beautifulsoup4`. From the repository root run:

```sh
npm ci
npm run build
python3 tests/blog.py
npm run dev
```

Open the local address printed by Astro. Check **Blog**, the article at its root URL, author and tag pages, images, links and narrow-screen layout. Review the HTML and credits before merging. A merge makes the article part of the next site build. Deployment is separate.

## Correct an existing article

Edit the existing pair of files. Preserve the slug, byline, original `published` timestamp and linked heading IDs. Update `modified` for substantive edits and explain corrections in context. For a revision, add a short entry at the front of the JSON `changes` array. Use the same UTC timestamp as `modified`. Keep earlier entries. The template displays the change log under the byline.

```json
"changes": [
  { "date": "2026-12-29T17:00:00.000Z", "summary": "Updated the radio check instructions." }
]
```

If a historical recommendation has changed, link to the current guide.

## Other contributions

For portal and code changes, see the [README](README.md). Explain what changed and how you checked it in the PR. Include screenshots for visible changes when useful.
