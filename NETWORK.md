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
