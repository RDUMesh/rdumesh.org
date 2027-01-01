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

### Agent discovery

Edit the descriptors alongside the handlers. Describe each tool’s effect and provide an example. Keep the browser adapter and guide on the same input schema. The build writes agents/, llms.txt and an experimental RDUMesh alias at /.well-known/webmcp. Use PUBLIC_WEBMCP_ALIAS=false to retire only the alias. PUBLIC_WEBMCP=false removes active tools from discovery. Use the same environment for the complete build.

Run node test-discovery.mjs and use check_discovery.py against the candidate nginx URL with jsonschema installed. The native browser test compares name, description and full input schema per context. Review independent effect assertions when adding actions. Coordinate discovery.schema.json changes across both sites and the network-data monitor.

### WebMCP compatibility

Use the same browser adapter on both sites. Update and compare src/webmcp.js and site/webmcp.js together. Inspect document.documentElement.dataset for webmcpApi, webmcpState and webmcp (fulfilled count). The count is diagnostic. Verify the native inventory separately. Check node test-adapter.mjs and run the Playwright 149 and Chrome 159 lanes. Use CHROME159 pointing to Chrome 159.0.8154.113 with python3 -B test_chrome159.py and the public origin for read-only checks. Only loopback fixtures exercise selection. The browser trial flag does not imply default support or autonomous agent use.

The shared network-data release pins profiles.repeater.forwarding for the portal and flasher. Compare catalog/network.json and src/forwarding.js with the flasher catalog and site/forwarding.js on coordinated updates. Run node test-forwarding.mjs in both repositories. The build tag, preflight and numeric compact replies are specific to 86ece2b4. Never infer forwarding from a USB readback. The field procedure is at /repeaters/#filters.
