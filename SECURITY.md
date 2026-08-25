# Security policy

## Reporting a vulnerability

Do not open a public issue for a suspected vulnerability or include live credentials, private source, or exploit data in an atlas.

Report privately through GitHub Security Advisories for this repository:

https://github.com/ozlabshq/system-atlas/security/advisories/new

Include the affected commit, minimal public-safe reproduction, expected/actual behavior, and impact. Use synthetic values only. If private vulnerability reporting is unavailable, contact the repository owners through a private organization channel before sharing details.

## Supported code

Security fixes target the current `main` branch. This fork is pre-release and has no long-term support branches or published package. Upstream updates are not trusted automatically; every sync must repeat the review and verification process in `UPSTREAM.md`.

## Security model

System Atlas treats `data.json` as untrusted input and generated `atlas.html` as a potentially public artifact.

The intended controls are:

- JSON parsing rather than module import or other code execution;
- closed-schema and semantic validation before any output write;
- bounded strings, geometry, collection counts, payload size, and payload depth;
- unique IDs and verified graph/chapter references;
- explicit, canonical output-root confinement with traversal and symlink-ancestor rejection;
- credential-like key/value, local-user-path, URL, and unsafe evidence-path rejection;
- inert JSON serialization that escapes script-significant characters;
- DOM construction and `textContent` for authored values, with no generated inline handlers;
- a restrictive CSP and no remote fonts/resources or browser request APIs;
- deterministic generated metadata and read-only `--check` freshness enforcement;
- static external-request and hostile-string regression tests.

## Out of scope / trust boundaries

- The tool does not prove that architecture claims or source ranges are true; reviewers must verify evidence against the pinned source revision.
- `verified`, `inferred`, and `planned` are author assertions, not cryptographic attestations.
- The output is an interactive local document, not a sandbox for arbitrary HTML, JavaScript, SVG, Markdown, URLs, or code snippets.
- Representative packets are display-only and are not executed or replayed.
- The generator does not redact arbitrary prose after acceptance. Authors must provide public-safe text; the validator blocks common high-risk shapes but is not a general data-loss-prevention system.
- A passing static scan does not replace browser, accessibility, product, or independent security review.

## Publication rules

Before publishing generated output:

1. Run `npm run verify`.
2. Run secret, absolute-user-path, temp/cache/generated-junk, and external-request scans.
3. Inspect the exact source and generated diff.
4. Verify the artifact in a real browser, including focus, keyboard, reduced motion, and narrow/mobile states.
5. Record any pending review explicitly; do not merge or publish as reviewed while a required gate remains pending.
