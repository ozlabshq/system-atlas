---
name: system-atlas
description: Build a validated, explorable architecture atlas from declarative JSON, with progressive chapters, component-focused flow traversal, grounded code evidence, a generated SYSTEM.md twin, and stale-output/security gates. Use when someone asks to map, review, explain, or update a codebase, agent, pipeline, service, or architecture visually across feedback rounds.
---

# System Atlas

A System Atlas has one editable source, `data.json`, and two generated outputs:

- `atlas.html`: a self-contained, offline isometric map.
- `SYSTEM.md`: the matching text twin for repository and future-session context.

The JSON input is data, never executable code. The generator validates the entire model before writing, renders atlas-authored values as text, and records generator/schema/source-digest metadata in both outputs.

## When to use it

Use System Atlas when architecture vocabulary, evidence, decisions, and questions are still moving; when there will be several review rounds; or when a reader needs to inspect how components connect rather than see one static overview.

Prefer a static editorial diagram for a small, settled explanation or a one-off PR figure. Do not use an atlas to publish secrets, private source excerpts, production payloads, or unverified architecture claims.

## Required process

1. **Read before drawing.** Inspect the repository, vision/spec, existing docs, and allowed prior art. Map each proposed component and hop to a real source surface or label it `inferred`/`planned`.
2. **Discuss the model.** Propose components, groups, flows, locked decisions, and only the questions that cannot be answered from evidence.
3. **Create declarative input.** Copy `assets/data.example.json` to `<atlas home>/atlas/data.json`. Keep IDs stable. Use named hop objects and repository-relative evidence paths.
4. **Validate and build explicitly.** Use the skill generator and an approved output root:

   ```bash
   node <skill dir>/assets/build.mjs \
     --input <atlas home>/atlas/data.json \
     --output-root <atlas home>
   ```

   The generator writes only the paths declared under `meta.outputs`, confined beneath `--output-root`. It rejects traversal, absolute paths, symlink ancestors, unknown fields, broken graph references, unsafe payloads, and unsupported schema versions before any write.
5. **Apply progressive disclosure.** Each chapter reveals at most three new components; chapter flows may touch only revealed components. The final chapter reveals nothing new and references every flow.
6. **Make focus the main exploration path.** Activating a component enters focus mode. The reader can select inbound, outbound, or full scope; select one connected flow; step a finite hop timeline; and inspect evidence. Unrelated topology dims instead of disappearing.
7. **Ground every hop.** Include a synthetic/redacted representative payload and one or more evidence records with repository-relative path, symbol, positive source range, evidence status, and endpoint/event/table context.
8. **Track questions explicitly.** Every question has a stable ID and one state: `open`, `routed` with `route`, or `resolved` with `answer` and `YYYY-MM-DD` date. Preserve IDs across revisions.
9. **Rebuild after every source change.** Never hand-edit generated outputs. Run `--check`; it must pass without writing.
10. **Review before publishing.** Run syntax, tests, external-request scan, secret/local-path/junk scans, and browser verification. Static checks do not replace visual, keyboard, reduced-motion, mobile, or accessibility-tree review.

## Component focus behavior

The component focus contract is detailed in `references/component-flow-exploration.md`:

- component activation snapshots chapter, selection, global flow, panel tab, playback, pan, and zoom;
- inbound traversal follows reverse adjacency, outbound follows forward adjacency, and full uses both;
- visited node/hop sets terminate fan-in, fan-out, and cycles without duplication;
- a connected-flow selector filters the ordered hop timeline;
- selecting a hop highlights its edge/endpoints and shows packet plus code evidence;
- Escape or Reset restores the exact snapshot rather than choosing new defaults.

All labels, prose, evidence, and packet content are text-only. Never add raw HTML, inline handlers, arbitrary SVG/style/URL attributes, remote syntax highlighters, or data-controlled marker IDs.

## Data and publication safety

- Treat inputs as untrusted even when an agent generated them.
- Use only synthetic or redacted packet shapes.
- Never include credentials, credential-like keys, private keys, cookies, authorization headers, local user paths, absolute paths, URLs, or confidential source text.
- Keep evidence paths repository-relative and verify line ranges against the pinned source revision.
- Do not loosen the hostile-string canary. Strings containing `</script>`, tags, entities, quotes, equals signs, backticks, pipes, and template-token text must remain data, preserve their display value after parsing, and never create executable or script-closing markup.
- Generated output must pass `tests/static-scan.mjs` and retain CSP `default-src 'none'` plus `connect-src 'none'`.

## Verification

From this repository, the canonical checks are:

```bash
npm run syntax
npm test
npm run build:example
npm run check:example
npm run scan:external
# or: npm run verify
```

For another atlas, run the equivalent build, then:

```bash
node <skill dir>/assets/build.mjs \
  --input <atlas home>/atlas/data.json \
  --output-root <atlas home> \
  --check
node <skill repo>/tests/static-scan.mjs <atlas home>/atlas.html
```

A complete review also checks:

- both outputs carry the same source SHA-256, generator version, and schema version;
- a disposable source-only mutation makes `--check` fail for stale outputs;
- the generated page has no remote resources or request APIs;
- secret, absolute-user-path, temp/cache, and generated-junk scans are clean;
- `git diff --check` passes;
- a real browser covers first/middle/final chapters, focus scopes, hop evidence, Reset/Escape restoration, keyboard, reduced motion, and narrow/mobile layouts.

## Done criteria

- `data.json` validates and is the only authored atlas source.
- `atlas.html` and `SYSTEM.md` are byte-current and generated into an approved root.
- Question IDs/states and flow/evidence semantics agree across both outputs.
- Every hop has grounded evidence and a public-safe representative payload.
- Component focus supports inbound, outbound, full, flow filtering, hop selection, and state restoration.
- Static security/external-request gates pass.
- Browser verification and independent review are recorded before merge or publication.

## Files

- `assets/data.example.json` — valid declarative starter.
- `assets/schema.json` — schema version `1.0` documentation.
- `assets/validate.mjs` — fail-fast closed-schema and semantic validation.
- `assets/build.mjs` — deterministic atomic generation and `--check`.
- `assets/graph.mjs` — finite directional focus traversal.
- `assets/app.mjs` — safe DOM interactions and focus state.
- `assets/template.html` — offline HTML/CSS shell and CSP.
- `references/design-language.md` — visual, responsive, accessibility, and copy rules.
- `references/component-flow-exploration.md` — focus-mode state and graph contract.
- `references/process-and-lessons.md` — update/review workflow and learned pitfalls.
