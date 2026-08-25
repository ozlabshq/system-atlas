# Process and lessons

System Atlas began as an interactive architecture discussion aid. The OzLabs fork keeps the useful product grammar and turns the learned failure modes into executable gates.

## Repeat / avoid

| Area | Repeat | Avoid |
|---|---|---|
| Inputs | Read real repository surfaces and allowed prior art first | Inventing boxes before evidence |
| Discussion | Propose components/flows and ask only non-derivable questions | Generic questionnaires |
| Disclosure | Add at most three components per chapter | A whole-system wall of labels as the first view |
| Evidence | Ground each hop in a path, symbol, source range, and status | Treating illustrative connections as verified |
| Focus | Make component activation show inbound/outbound/full paths and a hop timeline | Selection that changes only prose/highlight |
| Questions | Keep stable IDs and explicit open/routed/resolved states | Renumbering or silently dropping feedback |
| Updates | Edit `data.json`, rebuild, run `--check`, and sweep rejected/stale terms | Hand-editing either generated artifact |
| Payloads | Use synthetic/redacted shapes | Production traffic, secrets, local paths, or remote URLs |
| Review | Run static gates, then browser/a11y verification and independent review | Treating a passing static scan as visual proof |

## Project file table

| File | Role | Edit it? |
|---|---|---|
| `atlas/data.json` | Declarative source: structures, geometry, flows, evidence, chapters, decisions, questions | Yes |
| `atlas.html` | Built interactive atlas | No; generated |
| `SYSTEM.md` | Built text twin | No; generated |
| `CONTEXT.md` | Optional project glossary | By hand |
| `adr/` | Hard-to-reverse decisions | By hand |
| `research/` | Source-backed evidence | Append/review according to project policy |

The generator can remain in the installed skill or be copied as a reviewed set of assets. Do not copy only `build.mjs`: it imports `validate.mjs` and reads `template.html`, `graph.mjs`, and `app.mjs` from the same asset directory.

## Build and freshness loop

```bash
node <skill dir>/assets/build.mjs \
  --input <atlas home>/atlas/data.json \
  --output-root <atlas home>
node <skill dir>/assets/build.mjs \
  --input <atlas home>/atlas/data.json \
  --output-root <atlas home> \
  --check
node <skill repo>/tests/static-scan.mjs <atlas home>/atlas.html
```

The output root must be explicit and approved. Output filenames come from `meta.outputs`, are repository-style relative paths, and cannot escape the root or pass through symlink ancestors. Generation is atomic after validation; `--check` creates nothing and reports every missing/stale output.

To prove the gate rather than only exercise the happy path:

1. copy `data.json` and generated outputs to a disposable directory;
2. change one valid source string only in the copy;
3. run `--check` and require a non-zero stale-output result;
4. delete the disposable copy.

## Feedback and deep dives

Record the person's actual answer under the existing question ID. If they reject a component, vendor, cadence, or responsibility split, update all dependent flows, chapters, decisions, evidence, cost notes, and prose; rebuild; and search both source and outputs for the rejected terms.

For a deep dive, use one brief with:

- the interface the project owns;
- requirements that separate candidates;
- a normalized usage/cost model;
- a fixed source/citation format;
- exact question IDs the research must resolve.

Fold only verified results back into `data.json`, with evidence status and a dated question resolution where appropriate.

## Security lessons now enforced

- `data.mjs` was executable at import time; use JSON parsed from bytes instead.
- JSON inserted directly into a script element could close the element; escape script-significant characters in the inert JSON block and parse `textContent`.
- Raw `innerHTML` and inline event handlers made atlas text executable; build DOM nodes and assign `textContent`, then use `addEventListener` closures.
- Data-controlled output directories could escape; require a trusted CLI output root and contained relative output paths.
- Remote fonts contradicted self-contained output; use local system fonts and scan for request surfaces.
- A procedural “remember to rebuild” rule was weak; embed source digest/generator/schema metadata and enforce `--check` in CI.
- Representative payloads can leak secrets or local paths; validate credential-like keys/values, URLs, depth, and size before generation.

## Product lessons now encoded

- String/object question drift disappears under one explicit question schema.
- Flows use named hop objects, not positional tuples.
- Every hop has code evidence so focus mode explains why a connection exists.
- Finite visited sets handle cycles, fan-in, and fan-out without infinite traversal or duplicate hops.
- Reset restores the previous chapter, selected flow, component, tab, playback, pan, and zoom.
- Reduced motion pauses autonomous packets; manual hop inspection remains complete.
- Responsive stacking and touch-sized controls are baseline behavior, not later polish.

## Pre-publication evidence

Record exact command results for syntax, full tests, example build, `--check`, external-request scan, stale-output proof, secret/local-path/junk scans, and `git diff --check`. Then record real-browser evidence for first/middle/final chapters, component focus, hop evidence, keyboard, reduced motion, and narrow/mobile layouts. If browser evidence is pending, say so and do not merge or publish as reviewed.
