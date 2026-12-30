# Regional data ownership

| Owner | Fields | Consumers | Independent baseline |
|---|---|---|---|
| Regional maintainers | County IDs and seats, name, public links | About, both JSON-LD publishers, agent geography | tests/geography.json |
| Regional maintainers | Frequency in Hz, bandwidth in Hz, SF, CR denominator, scope, path bytes and region order | Reference, Cascade region labels, phone adapter, firmware comparison | tests/companion.py and tests/phone.sha256 |
| Regional maintainers | Ordered public channel names, purpose, area, membership and warnings | Directory, phone import, agent filters | tests/companion.py |
| Portal | Setup choices, troubleshooting, buying advice, app links and editorial articles | Homepage, public resources, onboarding tool | Browser journey tests and tests/blog.py |
| Flasher | Exact variant IDs, firmware family and role, transport, previous releases and artifact checksums | Picker, static API and selection tools | Flasher picker fixtures and package checks |
| Firmware maintainers | Actual binary behavior and hardware qualification | Per-release evidence and drift checks | Separate release pipelines |

The public import uses kHz for frequency and Hz for bandwidth. Scope and hash defaults set by hand are not fields in the import. Recheck user-visible changes separately before updating any fixture. Never regenerate expectations during tests.

Public entry point [v1 manifest](https://rdumesh.org/data/v1/manifest.json). Component digests cover the normalized source snapshot. File hashes cover the served bytes. Check the revision before combining client responses. Run python3 sync_catalog.py --update to propose a manual refresh. Verify against the release with --verify-source.

WebMCP is progressive. Set PUBLIC_WEBMCP to false in the production workflow and republish to disable registration. The four portal tools only read bundled public data. No serial, location or personal data is requested. python3 tests/tools.py https://rdumesh.org exercises the native trial in Playwright 1.61 Chromium. The evolving ToolManager interface has a separate adapter path.
