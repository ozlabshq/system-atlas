# Upstream provenance and update policy

## Pinned source

- Upstream repository: https://github.com/inkboard/system-atlas
- Imported commit: `6b3c91bc54e638ff58699b04199d994369ba7e3c`
- Upstream commit date lineage: the complete three-commit upstream `main` history through the pin
- Reviewed source archive: `https://github.com/inkboard/system-atlas/archive/6b3c91bc54e638ff58699b04199d994369ba7e3c.tar.gz`
- Archive SHA-256: `bbdff8d8c475a445692f504ac3a14f9c825979f941dc77e46f1593fd58efa283`
- Retained license SHA-256: `28d538f4ce6d517ea6f04a67fc4a2bf60f69254f696ba21fa1946cc668c21767`
- Initial OzLabs review date: 2026-08-25

The archive digest is an independent review record, not a guarantee that a future download from the mutable hosting endpoint will have the same bytes. Recompute and compare before using an archive.

## Upstream content retained

The fork retains the MIT license, repository history, original demo assets, the System Atlas name/concept, the isometric progressive-disclosure visual grammar, and the original process/reference lineage. `NOTICE` records human-readable attribution.

## OzLabs modification ledger

The first OzLabs hardening/product increment:

- replaces executable `data.mjs` input with declarative `data.json`;
- adds a closed schema and fail-fast semantic validator;
- confines output to an explicit approved root and writes atomically;
- makes generation deterministic and adds read-only stale-output detection;
- replaces unsafe raw HTML/inline-handler rendering with text-only DOM construction;
- embeds escaped inert JSON and adds a restrictive offline CSP;
- adds directional component focus, flow filtering, hop timeline, and grounded code evidence;
- adds keyboard/reduced-motion/responsive foundations;
- adds syntax, validation, graph, build, hostile-string, freshness, and external-request tests;
- adds a governed Agent Recorder example, CI, security policy, provenance, and updated docs/evals.

## Sync procedure

Do not merge or cherry-pick a floating upstream branch into the fork.

1. Fetch upstream and record the exact candidate commit.
2. Download the candidate source archive without executing it; reject unsafe archive members and record SHA-256.
3. Diff every changed blob from the current pin.
4. Repeat executable-code, network/telemetry, dangerous-call, dependency, license, and output-sink review.
5. Pay special attention to module imports of project data, raw HTML/SVG/Markdown, script serialization, inline handlers, output paths, remote resources, request APIs, and package lifecycle scripts.
6. Port only reviewed changes onto a branch; retain attribution and update this ledger/pin/digest.
7. Run all local gates, disposable stale-output proof, cleanup/security scans, and real-browser review.
8. Require independent product/security review and green CI before merge.

A version, branch, tag, or `npx` reference is not an artifact integrity pin. Do not replace the exact source/digest record with a floating installer command.
