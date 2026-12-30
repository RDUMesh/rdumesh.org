# RDUMesh

[Submit a blog article by GitHub pull request](CONTRIBUTING.md#submit-a-blog-article). The guide includes example files and an optional route for pitching ideas.

Astro static portal for the Triangle MeshCore community. Ghost remains the production site. See [migration inventory](content-audit.md) and GitHub issues.

Use Node 26 and npm ci, then npm run dev or npm run build. Edit the short guides in src/pages/index.astro. Preserve the radio, pair and test anchors. The North Carolina artwork comes from the existing RDUMesh publication.

## Preview

Build and copy dist/ and compose.yaml to saru under ~/docker-compose/rdumesh/. Run docker compose up -d there. Only the static output is served. Traefik routes rdumesh.brandyapple.com. Verify HTTPS, the logo and each guide on mobile and desktop. To roll back, rebuild and redeploy the previous revision, or run docker compose down in that directory to withdraw this preview.

Before cutover, keep the portal independent of Ghost and review remaining archive decisions, check the CoreScope handoff, review privacy and canary ownership, test redirects, and remove preview noindex.

## Blog and production indexing

Blog opens /blog/. Each article lives at /slug/ directly. Add a matching pair of src/posts/slug.json and src/posts/slug.html files, following faq.json for metadata. Use UTC ISO timestamps, lowercase hyphenated slugs for files, author IDs and tags, and reviewed, trusted HTML only. Bodies and caption markup are rendered verbatim. Put local images under public/content/images/. The build generates blog, author and tag listings and /sitemap.xml. Keep published filenames stable.

The December 29 import is a static snapshot. Reconcile any subsequent Ghost edits before switching domains. Review the original dated src/legacy/canary.html with the owner before launch. Review the About page's organizational claims as well. Remaining non-post URLs are listed in content-audit.md.

- Preview builds default to noindex. Run npm run build and python3 tests/blog.py (requires beautifulsoup4).
- For rdumesh.org only, run PUBLIC_RDUMESH_LIVE=true npm run build and python3 tests/blog.py --live. Keep this output off the preview domain. Check the deployed robots directives, canonical URLs and sitemap after switching. The preview compose file still routes only the preview host.

## Production image

Each push to main builds the live portal, checks the archive and indexing,
then publishes ghcr.io/rdumesh/portal:latest from dist alone. The OCI revision
label identifies the source commit. The workflow deletes untagged portal versions
and needs package admin rights for cleanup. Dispatch on main to rebuild.
