# System Atlas

**A validated architecture skill that turns system evidence into an explorable component and flow map.**

![System Atlas concept walkthrough](./demo.gif)

> The GIF is the original upstream concept demo. The OzLabs fork keeps the isometric and progressive-disclosure grammar while adding declarative input, grounded component focus, deterministic builds, and publication safety gates.

System Atlas generates two byte-deterministic artifacts from one declarative `data.json` file:

- `atlas.html` — a self-contained, offline isometric map.
- `SYSTEM.md` — a text twin with structures, decisions, flows, evidence, and stable question IDs.

The generator uses Node.js built-ins only. It does not import the atlas input as code, install runtime dependencies, or load remote browser assets.

## What changed in the OzLabs fork

- **Declarative input:** strict JSON replaces executable `data.mjs`.
- **Validation before writes:** closed keys, bounded data, graph references, chapter order, repository-relative evidence paths, output containment, and public-safe representative payloads are checked first.
- **Component focus:** activate a component to inspect inbound, outbound, or full connected paths; unrelated topology dims while the hop timeline stays selectable.
- **Grounded evidence:** every hop carries a repository-relative path, symbol, source range, status, and endpoint/event/table context.
- **Safe rendering:** authored text is rendered with DOM `textContent`; embedded JSON is inert and script-breakout escaped; inline event handlers are not generated.
- **Offline output:** the generated page has no external resources or request APIs and carries a restrictive Content Security Policy.
- **Freshness controls:** outputs embed schema/generator/source metadata and `--check` detects stale bytes without writing.
- **Accessibility foundations:** semantic controls, keyboard activation, a live region, reduced-motion behavior, responsive stacking, and touch-sized controls.

## Prerequisites

- Node.js 20 or 22 (`.nvmrc` selects Node 20).
- No `npm install` is required; there are no package dependencies.

## Five-minute start

From this repository:

```bash
cp skills/system-atlas/assets/data.example.json /tmp/system-atlas-data.json
mkdir -p /tmp/system-atlas-output
node skills/system-atlas/assets/build.mjs \
  --input /tmp/system-atlas-data.json \
  --output-root /tmp/system-atlas-output
node skills/system-atlas/assets/build.mjs \
  --input /tmp/system-atlas-data.json \
  --output-root /tmp/system-atlas-output \
  --check
node tests/static-scan.mjs /tmp/system-atlas-output/atlas.html
```

For a project atlas, keep the source in the project and approve the output destination explicitly:

```bash
mkdir -p docs/my-system/atlas
cp skills/system-atlas/assets/data.example.json docs/my-system/atlas/data.json
node skills/system-atlas/assets/build.mjs \
  --input docs/my-system/atlas/data.json \
  --output-root docs/my-system
```

Update `meta.sourcePath`, `meta.buildCommand`, evidence paths, and the example content before publishing. `meta.outputs.html` and `meta.outputs.markdown` are always resolved beneath the approved `--output-root`; absolute paths, traversal, and symlink ancestors are rejected.

## Explore a component

1. Advance through chapters to reveal a few components at a time.
2. Activate a component in the index or map with click, Enter, or Space.
3. Choose **Inbound**, **Outbound**, or **Full** scope.
4. Optionally choose one connected flow.
5. Select or step through the hop timeline.
6. Review the representative packet and repository path, symbol, line range, and evidence status.
7. Press Escape or **Reset focus** to restore the prior chapter, flow, selection, tab, pan, and zoom state.

Representative payloads must be synthetic or redacted. Never put credentials, local user paths, private repository details, or remote URLs in atlas input.

## Bundled Agent Recorder example

```bash
npm run syntax
npm test
npm run build:example
npm run check:example
npm run scan:external
```

Or run the complete local gate:

```bash
npm run verify
```

Generated files:

- `examples/agent-recorder/atlas.html`
- `examples/agent-recorder/SYSTEM.md`

`npm run check:example` is read-only and fails if either output is missing or stale. CI runs the same syntax, test, build, freshness, and external-request checks on Node 20 and 22, then asserts that rebuilding did not change committed example artifacts.

## Data contract

`skills/system-atlas/assets/schema.json` documents schema version `1.0`. `validate.mjs` additionally enforces invariants that JSON Schema alone does not express:

- unique group, node, flow, hop, chapter, code, and question IDs;
- valid group, flow, node, reveal, and hop references;
- at most three newly revealed components per chapter;
- no chapter flow touching an unrevealed component;
- a final whole-system chapter that references every flow;
- bounded geometry, text, collection sizes, payload bytes, and payload depth;
- at least one grounded evidence record per hop;
- repository-relative paths with no URLs, home paths, drive paths, dot segments, or traversal;
- rejection of credential-like payload keys/values and local-user paths;
- closed object keys and JSON-only values.

See `skills/system-atlas/references/component-flow-exploration.md` for focus semantics and `skills/system-atlas/references/design-language.md` for rendering rules.

## Publishing and review

The output works offline and can be served by any static server, for example:

```bash
python3 -m http.server --directory examples/agent-recorder 8000
```

Before publication:

1. Run `npm run verify`.
2. Run secret, local-path, external-request, and generated-junk scans.
3. Review the exact diff and generated metadata.
4. Verify first, middle, whole-system, component-focus, hop-evidence, reduced-motion, keyboard, and narrow/mobile states in a real browser.
5. Obtain independent product/security review for material renderer or schema changes.

Static checks do not replace browser, accessibility-tree, or visual review.

## Repository map

| Path | Purpose |
|---|---|
| `skills/system-atlas/SKILL.md` | Agent workflow and acceptance contract |
| `skills/system-atlas/assets/data.example.json` | Declarative starter input |
| `skills/system-atlas/assets/schema.json` | JSON Schema documentation |
| `skills/system-atlas/assets/validate.mjs` | Closed-schema and semantic validation |
| `skills/system-atlas/assets/build.mjs` | Deterministic, atomic generator and `--check` |
| `skills/system-atlas/assets/graph.mjs` | Finite directional component-focus traversal |
| `skills/system-atlas/assets/app.mjs` | Safe DOM renderer and interaction state |
| `skills/system-atlas/assets/template.html` | Self-contained HTML/CSS shell and CSP |
| `tests/` | Unit, security, freshness, syntax, and external-request checks |
| `examples/agent-recorder/` | Governed example input and generated outputs |
| `UPSTREAM.md` / `NOTICE` | Pin, provenance, attribution, and update policy |
| `SECURITY.md` | Security model and reporting instructions |

## Provenance and license

This fork derives from [`inkboard/system-atlas`](https://github.com/inkboard/system-atlas) at commit `6b3c91bc54e638ff58699b04199d994369ba7e3c`. See [UPSTREAM.md](./UPSTREAM.md) and [NOTICE](./NOTICE) for the exact pin, archive digest, retained attribution, and sync policy.

MIT — see [LICENSE](./LICENSE).
