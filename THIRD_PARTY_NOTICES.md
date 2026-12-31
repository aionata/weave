# Third-party notices

WEAVE v1.0.0 does not bundle `node_modules` or other third-party package source in its canonical release asset set. No bundled third-party source requiring a separate attribution notice was identified in the ownership inventory.

The development toolchain references the following packages through `packages/validator/package-lock.json`; they remain under their own licenses:

| Package | Locked version | License |
|---|---:|---|
| ajv | 8.20.0 | MIT |
| fast-deep-equal | 3.1.3 | MIT |
| fast-uri | 3.1.9 | BSD-3-Clause |
| json-schema-traverse | 1.0.0 | MIT |
| require-from-string | 2.0.2 | MIT |
| yaml | 2.9.1 | ISC |
| @types/node | 20.19.43 | MIT |
| undici-types | 6.21.0 | MIT |
| typescript | 5.9.3 | Apache-2.0 |

If these packages are redistributed in a future bundled artifact, their original copyright, license and notice files must accompany that artifact. TypeScript's `ThirdPartyNoticeText.txt` must also be retained when its package is redistributed.

External coding hosts, CLIs, MCP servers and provider integrations are separate user-installed dependencies. WEAVE grants no rights to those products.

This notice document does not relicense third-party material and does not replace the root license for approved WEAVE first-party assets.
