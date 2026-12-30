# RDUMesh public content audit · 2026-12-28

[Ghost sitemap](https://rdumesh.org/sitemap.xml) · 10 pages including home, 14 posts, 5 author archives and 14 tag archives. All 43 returned HTML. Public crawl only. Embedded apps, membership access, subscriber data and media completeness require separate checks.

## December 29 update

All 14 posts retain their original root-level slugs, including both introductory articles. The blog index lives at /blog/ under More. Author and tag paths also remain. This supersedes earlier post migration proposals below. The About RDUMesh and dated canary pages linked by posts have local copies pending review.

## Proposed navigation

**Join** → choose a companion or bring one → configure → send a test → troubleshoot.  
**Map** → nearby nodes and local guides. **Settings & channels** → fast reference for returning users. **Host a repeater** → site requirements before technical setup. **Community** → Discord, mission, contributors and field notes.

## Migration decisions

Same means preserve the current path. Targets are proposals. Preserve bylines, dates and meaningful anchors. Test redirects and embedded assets in preview before switching DNS.

| Current URL | Proposed path | Action |
|---|---|---|
| [/](https://rdumesh.org/) | / | Replace feed with Join, map and help |
| [/canary/](https://rdumesh.org/canary/) | /canary/ | Preserve exact dated notice and URL. Require owner review |
| [/about-rdumesh/](https://rdumesh.org/about-rdumesh/) | /about-rdumesh/ | Keep mission, people and contact |
| [/mesh-network-chapel-hill/](https://rdumesh.org/mesh-network-chapel-hill/) | same | Keep local details and link directly to Join and map |
| [/mesh-network-raleigh/](https://rdumesh.org/mesh-network-raleigh/) | same | Keep local details and link directly to Join and map |
| [/mesh-network-durham/](https://rdumesh.org/mesh-network-durham/) | same | Keep local details and link directly to Join and map |
| [/p5-js-test/](https://rdumesh.org/p5-js-test/) | review | Check dependencies before retiring test |
| [/asteroids/](https://rdumesh.org/asteroids/) | review | Check inbound links before moving to extras |
| [/map/](https://rdumesh.org/map/) | /map/ | Keep embed with direct link and reach caveat |
| [/about/](https://rdumesh.org/about/) | /about-rdumesh/ | Resolve newsletter links then redirect publication boilerplate |
| [/meshcore-region-scoping-setup-guide/](https://rdumesh.org/meshcore-region-scoping-setup-guide/) | same | Keep deep guide and extract companion steps into setup |
| [/rdumesh-explained-like-youre-five/](https://rdumesh.org/rdumesh-explained-like-youre-five/) | same | Keep plain language explainer and summarize on Join |
| [/heltec-v43-easyskymesh-power-saving/](https://rdumesh.org/heltec-v43-easyskymesh-power-saving/) | same | Index under operator field notes |
| [/faq/](https://rdumesh.org/faq/) | /faq/ | Keep reference and link common questions from troubleshooting |
| [/your-pine-trees-are-not-a-conspiracy-what-we-actually-know-about-915-mhz-and-pine-needles-2/](https://rdumesh.org/your-pine-trees-are-not-a-conspiracy-what-we-actually-know-about-915-mhz-and-pine-needles-2/) | same | Index under field notes |
| [/warrant-canary/](https://rdumesh.org/warrant-canary/) | same | Preserve announcement and link to original dated notice |
| [/tarheel-backhaul-how-chapel-hill-joined-the-mesh/](https://rdumesh.org/tarheel-backhaul-how-chapel-hill-joined-the-mesh/) | same | Surface in Chapel Hill as local evidence |
| [/device-quick-start-guide/](https://rdumesh.org/device-quick-start-guide/) | /device-quick-start-guide/ | Split by device role with Bluetooth first |
| [/welcome-to-rdumesh/](https://rdumesh.org/welcome-to-rdumesh/) | /join/ | Merge beginner introduction |
| [/hello-radio/](https://rdumesh.org/hello-radio/) | /join/ | Check historical context then merge beginner advice |
| [/repeater-host-faq/](https://rdumesh.org/repeater-host-faq/) | same | Keep separate path for site hosts |
| [/rdumesh-channels/](https://rdumesh.org/rdumesh-channels/) | same | Keep directory and surface test etiquette in setup |
| [/ota-repeater-upgrades-on-nrf52-hardware/](https://rdumesh.org/ota-repeater-upgrades-on-nrf52-hardware/) | same | Review firmware applicability before featuring |
| [/recommended-hardware/](https://rdumesh.org/recommended-hardware/) | same | Lead with first companion choices and separate infrastructure |
| [/author/magnus/](https://rdumesh.org/author/magnus/) | same | Preserve author credits and listing |
| [/author/darius/](https://rdumesh.org/author/darius/) | same | Preserve author credits and listing |
| [/author/fauxreigner/](https://rdumesh.org/author/fauxreigner/) | same | Preserve author credits and listing |
| [/author/chris/](https://rdumesh.org/author/chris/) | same | Preserve author credits and listing |
| [/author/trevor/](https://rdumesh.org/author/trevor/) | same | Preserve author credits and listing |
| [/tag/mesh-networking/](https://rdumesh.org/tag/mesh-networking/) | same | Keep as filtered archive outside main navigation |
| [/tag/beginners/](https://rdumesh.org/tag/beginners/) | same | Keep as filtered archive outside main navigation |
| [/tag/nrf52/](https://rdumesh.org/tag/nrf52/) | same | Keep as filtered archive outside main navigation |
| [/tag/ota/](https://rdumesh.org/tag/ota/) | same | Keep as filtered archive outside main navigation |
| [/tag/rf/](https://rdumesh.org/tag/rf/) | same | Keep as filtered archive outside main navigation |
| [/tag/community/](https://rdumesh.org/tag/community/) | same | Keep as filtered archive outside main navigation |
| [/tag/meshcore/](https://rdumesh.org/tag/meshcore/) | same | Keep as filtered archive outside main navigation |
| [/tag/faq/](https://rdumesh.org/tag/faq/) | same | Keep as filtered archive outside main navigation |
| [/tag/guide/](https://rdumesh.org/tag/guide/) | same | Keep as filtered archive outside main navigation |
| [/tag/hardware/](https://rdumesh.org/tag/hardware/) | same | Keep as filtered archive outside main navigation |
| [/tag/solar/](https://rdumesh.org/tag/solar/) | same | Keep as filtered archive outside main navigation |
| [/tag/heltec/](https://rdumesh.org/tag/heltec/) | same | Keep as filtered archive outside main navigation |
| [/tag/firmware/](https://rdumesh.org/tag/firmware/) | same | Keep as filtered archive outside main navigation |
| [/tag/repeater/](https://rdumesh.org/tag/repeater/) | same | Keep as filtered archive outside main navigation |

## Pilot acceptance

- From a phone, a newcomer can choose a radio, and an existing owner can skip purchasing and flashing when already configured.
- A local operator verifies the manual settings, scope guidance and first test on real hardware. Keep manual steps printable. Test any profile import separately.
- With the map unavailable, city guidance, setup and help still work. Never infer household reception from node markers.
- Compare against a Ghost export before retiring anything. Decide who owns newsletter delivery, member access and canary review. Preserve the old site for rollback.
