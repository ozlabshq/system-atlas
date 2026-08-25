<!-- GENERATED FILE: DO NOT EDIT -->
<!-- system-atlas generator=1.0.0-ozlabs.1 schema=1.0 source-sha256=34e80f5c12a54a2c188211e17cc12e4d87351d5d36f7a57054c9198d86677a8f -->
# Agent Recorder — System Definition

A public-safe architecture atlas of Agent Recorder's command capture, redaction, trace, evaluation, and replay surfaces.

_Question status: **4 open · 2 routed · 1 resolved**._

## One paragraph

Agent Recorder wraps a command, captures bounded output and optional git evidence, redacts sensitive values before persistence, writes a JSONL event trace plus private artifacts, and exposes inspect, evaluation, replay-packet, and comparison commands over those recorded files.

## Decisions locked

| Axis | Decision | ADR path |
|---|---|---|
| Input safety | Atlas input is declarative JSON validated before any output write. | `SECURITY.md` |
| Replay boundary | The Agent Recorder example depicts dry-run replay guidance, not executed replay. | `examples/agent-recorder/SYSTEM.md` |
| Publication | Example payloads are synthetic and evidence paths are repository-relative public source paths. | `examples/agent-recorder/atlas/data.json` |

## Cost model

- Generation is local and uses only Node.js built-ins.
- The generated HTML makes no runtime network requests.

## Reading order

1. **Capture starts at one command boundary** — The command router validates intent before Recorder creates a run. _(adds cli, recorder)_
2. **Sensitive values cross a redaction boundary** — Arguments and output are redacted before lifecycle events are persisted. _(adds redactor, trace)_
3. **Large evidence stays in private files** — Trace events point to bounded files and their hashes. _(adds artifacts)_
4. **Evaluation reads evidence without replaying commands** — Suites check trace shape, artifact content, and changed-path policy. _(adds evaluator)_
5. **Replay is guidance, comparison is evidence** — The alpha surface explains or compares a run but intentionally does not execute it. _(adds replay)_
6. **The complete evidence loop** — Every command, safety boundary, artifact, and review surface is visible together.

## Structures

### Command surface

#### CLI · Command router

**In one line.** Parses run, inspect, report, eval, replay, replay-packet, and compare commands.

**What it does.** The command router turns a user invocation into one bounded Agent Recorder operation and returns an operation-specific exit code.

**How it is built.** argparse subcommands bind directly to small handler functions that call the recorder, evaluator, or replay helpers.

**Steps in execution.**

1. **Parse** — Build the command parser and validate the selected subcommand.
2. **Dispatch** — Call the bound handler with explicit arguments.
3. **Return** — Propagate a stable process exit code and artifact path.

**Questions.**

- **Q-CLI1** Should report rendering remain a minimal built-in HTML surface? — open

### Capture and safety

#### REC · Recorder

**In one line.** Runs a command with bounded stdout and stderr capture and emits lifecycle evidence.

**What it does.** Recorder creates a private run directory, executes one command, enforces timeout and output limits, writes artifacts, and records run\_start, command, git\_diff, and run\_end events.

**How it is built.** subprocess.Popen streams into capped buffers while helpers enforce private permissions, run-root containment, optional diff capture, and redacted event fields.

**Steps in execution.**

1. **Prepare run** — Sanitize the run name, create a contained private directory, and open the trace.
2. **Execute** — Stream stdout and stderr into bounded buffers while waiting with a timeout.
3. **Persist** — Redact text, write private artifacts, hash them, and append terminal events.

**Questions.**

- **Q-REC1** Should command execution gain a pluggable sandbox boundary? — routed: security design review

#### RED · Redaction boundary

**In one line.** Removes credential-shaped text and command arguments before persistence.

**What it does.** The redaction boundary recognizes sensitive flags, inline flag values, common token formats, and private-key blocks.

**How it is built.** Compiled regular expressions and an allowlisted sensitive-flag set transform argv and captured text to \[REDACTED\].

**Steps in execution.**

1. **Inspect arguments** — Detect separate and inline secret-bearing flags.
2. **Inspect text** — Apply credential-shape patterns to captured strings.
3. **Replace** — Persist only redacted placeholders for matched values.

**Questions.**

- **Q-RED1** Are redaction patterns sufficient for every provider token family? — open

### Recorded evidence

#### TRC · Trace event model

**In one line.** Defines and reads the append-only JSONL event vocabulary.

**What it does.** Each trace event carries an event type, run identity, timestamp, optional agent and model labels, and an open data object.

**How it is built.** A dataclass serializes sorted compact JSON; the reader reconstructs events line by line and the validator checks required top-level fields and event types.

**Steps in execution.**

1. **Create** — Assign a run ID and UTC timestamp.
2. **Serialize** — Write deterministic compact JSON for one event.
3. **Read** — Parse non-empty JSONL lines back into TraceEvent instances.

**Questions.**

- **Q-TRC1** Should trace data fields move to versioned per-event schemas? — open

#### ART · Private run artifacts

**In one line.** Stores stdout, stderr, optional diff content, and hashes inside one run directory.

**What it does.** Artifacts keep captured evidence separate from the event stream while trace events record their relative paths, sizes, hashes, and truncation state.

**How it is built.** Recorder writes files with private permissions and replay helpers reject absolute paths, traversal, and escapes outside the run root.

**Steps in execution.**

1. **Write** — Persist redacted output and diff text with private file modes.
2. **Reference** — Record relative paths and hashes in the trace.
3. **Verify** — Recompute hashes before run comparisons.

**Questions.**

- **Q-ART1** Should large artifacts move to a content-addressed store? — resolved: Not in the bounded alpha; private per-run files remain the explicit storage model. (2026-08-25)

### Review and reuse

#### EVL · Evaluation engine

**In one line.** Checks trace shape and optional artifact and changed-path assertions.

**What it does.** The evaluator loads a JSON or small YAML suite, validates every trace event, then runs structured or legacy assertions against captured artifacts and changed files.

**How it is built.** Pure Python helpers return EvalFinding records that the CLI summarizes as PASS or FAIL without executing recorded commands.

**Steps in execution.**

1. **Load suite** — Read JSON or the supported minimal YAML subset.
2. **Validate trace** — Check each event against the trace contract.
3. **Evaluate evidence** — Apply artifact regex and diff-path policies and summarize findings.

**Questions.**

- **Q-EVL1** Which additional assertion types are required before a stable release? — open

#### RPL · Replay and compare

**In one line.** Builds safe replay guidance and compares recorded evidence without executing it.

**What it does.** Replay creates a dry-run plan or sanitized handoff packet; compare recomputes artifact hashes and reports whether two runs agree on command, exits, stdout, stderr, and diff evidence.

**How it is built.** Path containment helpers resolve only relative artifacts beneath the run directory, and replay packets state that execution is intentionally not implemented.

**Steps in execution.**

1. **Read trace** — Locate lifecycle, command, diff, and terminal events.
2. **Resolve artifacts** — Reject absolute, traversing, or escaping paths.
3. **Explain or compare** — Render a handoff packet or recompute hash equality.

**Questions.**

- **Q-RPL1** What isolation contract is required before any executed replay exists? — routed: future threat model

## Flows and grounded evidence

Payloads are synthetic or redacted representative shapes, not measured traffic.

### Command dispatch

| # | Route | Packet | Evidence |
|---:|---|---|---|
| 1 | cli → recorder | validated run request | verified: src/agent\_recorder/cli.py:12-37 \_cmd\_run |

### Redacted trace capture

| # | Route | Packet | Evidence |
|---:|---|---|---|
| 1 | recorder → redactor | raw argv and captured text | verified: src/agent\_recorder/core.py:125-158 Recorder.run; verified: src/agent\_recorder/redact.py:20-79 redact\_argv / redact\_text |
| 2 | redactor → trace | redacted lifecycle events | verified: src/agent\_recorder/core.py:149-158 emit / Recorder.run; verified: src/agent\_recorder/core.py:201-259 Recorder.run |

### Private artifact persistence

| # | Route | Packet | Evidence |
|---:|---|---|---|
| 1 | recorder → artifacts | redacted files and hashes | verified: src/agent\_recorder/core.py:201-248 \_write\_private\_text / Recorder.run |

### Evaluate recorded run

| # | Route | Packet | Evidence |
|---:|---|---|---|
| 1 | cli → evaluator | evaluation request | verified: src/agent\_recorder/cli.py:53-56 \_cmd\_eval |
| 2 | evaluator → trace | trace events and assertion findings | verified: src/agent\_recorder/eval.py:174-204 evaluate\_run |

### Replay packet and comparison

| # | Route | Packet | Evidence |
|---:|---|---|---|
| 1 | cli → replay | replay or compare request | verified: src/agent\_recorder/cli.py:59-78 \_cmd\_replay / \_cmd\_replay\_packet / \_cmd\_compare |
| 2 | replay → trace | read lifecycle and command events | verified: src/agent\_recorder/replay.py:13-29 replay\_packet |
| 3 | replay → artifacts | contained artifact reads and hash checks | verified: src/agent\_recorder/replay.py:99-114 \_artifact\_path; verified: src/agent\_recorder/replay.py:212-293 compare\_runs |

## Questions — index

- **Q-CLI1** (CLI) Should report rendering remain a minimal built-in HTML surface? — open
- **Q-REC1** (REC) Should command execution gain a pluggable sandbox boundary? — routed: security design review
- **Q-RED1** (RED) Are redaction patterns sufficient for every provider token family? — open
- **Q-TRC1** (TRC) Should trace data fields move to versioned per-event schemas? — open
- **Q-ART1** (ART) Should large artifacts move to a content-addressed store? — resolved: Not in the bounded alpha; private per-run files remain the explicit storage model. (2026-08-25)
- **Q-EVL1** (EVL) Which additional assertion types are required before a stable release? — open
- **Q-RPL1** (RPL) What isolation contract is required before any executed replay exists? — routed: future threat model

## How this file is maintained

Generated from `atlas/data.json` by `node ../../skills/system-atlas/assets/build.mjs --input atlas/data.json --output-root .`. Generator `1.0.0-ozlabs.1`; schema `1.0`; source SHA-256 `34e80f5c12a54a2c188211e17cc12e4d87351d5d36f7a57054c9198d86677a8f`. Edit the declarative JSON input, rebuild into an explicitly approved output root, and never hand-edit generated files.
