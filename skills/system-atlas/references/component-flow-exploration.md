# Component flow exploration

Component focus is the primary way to inspect a non-trivial atlas. It answers “what enters this component, what leaves it, and what evidence grounds each connection?” without removing the broader architecture context.

## State contract

Entering focus mode snapshots:

- chapter and maximum chapter reached;
- selected component and hop;
- global chapter-flow filter;
- active panel tab;
- playback and reduced-motion opt-in state;
- pan, zoom, and scale.

Focus state adds the focused component ID, scope (`inbound`, `outbound`, or `full`), connected-flow filter, selected hop, and packet progress. Reset/Escape clears only focus state and restores the snapshot exactly.

## Graph contract

Build one normalized hop list with stable hop and flow IDs. Index every hop exactly once in:

- outgoing adjacency by `from` node;
- incoming adjacency by `to` node;
- lookup by hop ID.

Traversal uses visited node and hop sets:

- **Inbound:** start at the focus node and follow incoming hops to each `from` node.
- **Outbound:** start at the focus node and follow outgoing hops to each `to` node.
- **Full:** follow both directions until no unseen node/hop remains.

This contract terminates for cycles and deduplicates shared fan-in/fan-out edges. Preserve source flow/hop order for the timeline; do not invent a path through disconnected ordering. A flow filter returns only relevant hops from the selected flow.

## Rendering contract

- Relevant nodes and hops remain fully visible.
- Unrelated topology stays present but visibly dimmed.
- The focused component and selected hop receive stronger non-color-only emphasis.
- Every hop has a fixed local arrow marker; no marker URL comes from data.
- The timeline is a list of semantic buttons with ordered hop numbers.
- Selecting a hop highlights its route and endpoints, pauses playback, and exposes:
  - label and from/to components;
  - synthetic/redacted representative packet;
  - repository-relative source path;
  - symbol/function/endpoint/event/table;
  - positive source range;
  - evidence status (`verified`, `inferred`, or `planned`);
  - optional short note.

All authored values are set through `textContent`. Evidence is descriptive; the generated page does not fetch source files, open URLs, execute snippets, or replay packets.

## Interaction contract

- Index and SVG component activation both enter focus.
- Inbound/outbound/full controls update relevant node/hop sets and announce the result.
- Connected-flow selection resets the selected hop to the first matching hop.
- Step advances through the current timeline and wraps once.
- Play animates only the selected timeline and is opt-in under reduced motion.
- Escape and Reset restore the prior state.
- Native button/select keyboard behavior wins over global shortcuts.

## Acceptance cases

1. A simple chain returns the expected upstream/downstream sets.
2. Fan-in includes every predecessor once.
3. Fan-out includes every successor once.
4. A cycle terminates and includes each hop once.
5. Multiple connected flows can be filtered independently.
6. An unrelated subgraph stays dimmed, not removed.
7. Hop evidence and packet JSON preserve authored display text without creating markup.
8. Reset returns chapter, global flow, selection, tab, playback, pan, and zoom to the pre-focus values.
9. Reduced-motion mode starts paused and remains fully inspectable with Step.
10. Keyboard and touch users can perform every focus, scope, flow, hop, and reset action without hover.
