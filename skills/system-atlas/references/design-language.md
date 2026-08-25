# Atlas design language

Keep the upstream identity—light khaki paper, black isometric structures, a component index, a reading panel, and visible packets—but apply it through a safe, accessible component-focus interface.

## Layout

- **Top strip:** atlas title, bounded data-driven stats, chapter/components/open-question counts, and Back, Next, Play/Pause, Step, and Reset controls.
- **Component index:** grouped semantic buttons. Unrevealed components remain discoverable with their chapter number. Focused paths stay strong; unrelated components dim.
- **Canvas:** one SVG isometric map with chapter rail, pan, zoom, fixed local arrow marker, selectable edges, packet marker, and keyboard-activatable components.
- **Details panel:** semantic What / How / Questions tabs. In focus mode it adds inbound/outbound/full scope controls, a connected-flow selector, hop timeline, evidence cards, and a representative packet.
- **Narrow screens:** stack index, canvas, and panel; allow page scrolling; keep required controls visible without hover; keep touch targets at least 44 CSS pixels.
- **Hint/live region:** document keyboard shortcuts and announce chapter, focus, scope, hop, playback, and reset changes without flooding assistive technology.

## Palette and type

Use local system monospace only; generated output must not fetch fonts. Current light tokens are paper `#f4f0dc`, secondary paper `#e8e1be`, face `#fffdf2`, ink `#151711`, muted `#4f513f`, rule `#777861`, focus `#9b2c16`, success `#17633c`, and warning `#815600`.

Primary and secondary normal text must meet WCAG AA. Meaningful control boundaries and focus indicators need at least 3:1 contrast. Planned/ghost state may use dashed geometry and labels, but not low contrast alone. Keep hard borders/shadows and the restrained paper identity; do not add gradients, glass effects, remote icon sets, or decorative animation.

## Isometric grammar

- Project grid coordinates with `P(x,y,z) = [(x-y)·42, (x+y)·22-z]`.
- Sort components by `x+y` before painting.
- Geometry is bounded declarative numeric data; component kinds come from the fixed schema enum.
- Routes are centre-to-centre ground-plane polylines with one `xy` or `yx` bend and the local `#arrow` marker.
- Never accept data-controlled SVG element names, attributes, styles, `href`, marker URLs, IDs, or raw SVG.
- Labels combine the short code and short name through SVG `textContent`.
- Active focus uses the focus color and stronger stroke; unrelated nodes and edges dim but preserve surrounding context.
- The active hop has a packet marker. In reduced-motion mode, it is static until the user explicitly chooses Play; manual Step always remains available.

## Component-focus grammar

Activating a component is stronger than ordinary selection:

1. snapshot the prior atlas state;
2. reveal the complete map as context;
3. compute inbound, outbound, or full reachability with finite visited sets;
4. highlight relevant nodes/hops and dim the rest;
5. show connected flows and an ordered, selectable hop timeline;
6. show source path, symbol, source range, status, and endpoint/event/table evidence for the selected hop;
7. reset to the exact snapshot.

See `component-flow-exploration.md` for traversal and restoration semantics.

## Safe copy rules

All atlas-authored values are plain text. Structure names are nouns; `one` is one sentence; `what` explains behavior to a non-engineer; `how` names implementation surfaces without embedding markup; steps use a name plus description. Chapter ledes are one sentence and stories are arrays of short paragraphs.

Do not put HTML, Markdown links, style strings, URLs, source excerpts, or event-handler-like content into fields. Code paths and symbols render in text-only `code`/`pre` elements. Representative payloads are synthetic/redacted JSON and are never presented as measured production traffic.

## Progressive disclosure

- Start with the smallest meaningful interaction, usually two components and one flow.
- Reveal no more than three components per chapter.
- A chapter can reference only flows whose endpoints have already been revealed.
- Add a chapter for each major architecture capability or review question, not each file.
- The final chapter has an empty `reveal` array and references every flow.
- For large systems, keep chapters sparse and rely on component focus plus flow filtering instead of rendering all labels as an undifferentiated overview.

## Interaction and accessibility

- Component index buttons are the keyboard-equivalent route to SVG activation.
- SVG components and hit paths expose role, name, `tabindex`, Enter, and Space activation.
- Tabs use `tablist`, `tab`, `tabpanel`, `aria-selected`, and roving tab focus.
- Global shortcuts never override buttons, selects, inputs, textareas, links, or editable content.
- Respect `prefers-reduced-motion`; no continuous motion starts automatically when reduction is requested.
- Pause animation when the page is hidden.
- Preserve visible focus, semantic labels, and all actions at 320px and larger.
