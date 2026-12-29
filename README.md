# RDUMesh

Astro static portal for the Triangle MeshCore community. Ghost remains the production site. See [migration inventory](content-audit.md) and GitHub issues.

Use Node 26 and npm ci, then npm run dev or npm run build. Edit the short guides in src/pages/index.astro. Preserve the radio, pair and test anchors. The North Carolina artwork comes from the existing RDUMesh publication.

## Preview

Build and copy dist/ and compose.yaml to saru under ~/docker-compose/rdumesh/. Run docker compose up -d there. Only the static output is served. Traefik routes rdumesh.brandyapple.com. Verify HTTPS, the logo and each guide on mobile and desktop. To roll back, rebuild and redeploy the previous revision, or run docker compose down in that directory to withdraw this preview.

Before cutover, keep the portal independent of Ghost and review remaining archive decisions, check the CoreScope handoff, review privacy and canary ownership, test redirects, and remove preview noindex.
