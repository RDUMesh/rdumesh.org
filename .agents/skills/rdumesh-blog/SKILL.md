---
name: rdumesh-blog
description: Plan RDUMesh editorial coverage, draft or add Astro blog posts, revise existing articles, and check archive, byline, tag, and URL continuity. Use for blog work or portal changes affecting posts.
---

# RDUMesh blog

Work from the repository root. Keep the portal focused on joining the mesh, the flasher and network tools. Readers find the archive through the main Blog link at `/blog/`.

## Decide what belongs where

- For coverage planning, search `src/posts/` and `src/pages/` first. Use `blog-gap-review.md` for historical leads and `content-audit.md` for old URLs. Check what has changed since those snapshots. Identify the reader's question, existing coverage, missing evidence and best destination.
- Put current setup steps in the portal. Use posts for dated field observations, community stories, experiments and longer explanations. Link to the current guide where it helps. If a new finding affects a guide, flag the discrepancy and verify it before changing instructions.
- For radio coverage claims, distinguish observed exchanges from map markers or predictions. Include relevant location at an appropriate precision, date, conditions, equipment and firmware when known. Credit contributors and avoid disclosing private sites or access details.
- Draft-only requests stay in chat or an agreed private draft location outside the published source. Every paired post builds immediately, including future dates. There is no scheduling or draft filter. Adding source files does not authorize deployment.

## Add or edit an article

1. Choose a stable lowercase hyphenated slug. Check existing posts, portal routes, public directories and legacy URLs for conflicts. The URL is `/<slug>/`. Keep existing filenames, heading IDs, bylines and original publication times on edits. Preserve historical context and label substantive corrections.
2. Create matching `src/posts/<slug>.json` and `src/posts/<slug>.html`. Use `src/posts/faq.json` for field shape. Supply the visible title, SEO title (`seo`), description, excerpt, display author (`author`), author slug (`by`), tags, published and modified times, cover, alt and caption. Reuse the author's existing slug even when the display name differs. Reuse relevant tag slugs. Use UTC ISO timestamps with Z and set both times alike for a new post. Confirm missing attribution or publication details before treating a draft as final.
3. Write the body as an HTML fragment starting with prose or an h2. The template supplies the h1, byline, date, excerpt, cover and tags. Give linkable headings stable IDs. Store approved media under `public/content/images/` and reference it as `/content/images/...`. Include alt text and preserve credits. Review body and caption HTML because the template inserts both directly.
4. Let `src/blog.ts` and the page templates generate the listings and sitemap. Keep the original Ghost inventory fixed when adding new posts. The warrant canary announcement and the separately dated notice are distinct. Never refresh the notice as a side effect of blog work.

## Verify the result

Run `npm run build && python3 tests/blog.py` with the repository dependencies available. Check the rendered article, heading links, images and mobile layout for affected content. Confirm placement in the blog, author and tag listings, the root-level canonical and the sitemap. Preview builds should remain noindex. See README.md for the separate production build procedure.

Report the article path, any unresolved facts, checks performed and whether the change is a draft, local build or deployment.
