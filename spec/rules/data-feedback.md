# Tables, status, feedback and charts

## table.lines

**Rule:** Applies to J3Table, J3DataTable, API and token tables, the sheet viewer and every Markdown table.
Header cells use the caption tone (#a66a6e) at 11 px, 12 px in J3DataTable; sheet headings are bold rose (#e99499). One
even soft-red line (#6a1c1a, 1 px, no gradient) runs under the header with the same start and end as the body
rows (the table's full width, including any scrolled part). Header separators are hairlines one device pixel
wide, #3a1110, centred in the gutter, starting a quarter of the header height from the top and meeting the
header line in a clean ┴; none at the outer edges or in the body; sortable headers brighten theirs to #6a1c1a
on hover. Tables with fewer than 6 body rows separate rows with a near-invisible #1a1010 hairline, none after
the last row; tables with 6 or more body rows use zebra rows (#0d0707 on even rows) instead; API tables always
use zebra rows. A loaded table has no outer frame and no vertical lines in its body; the sheet viewer sits in
its card and separates its sticky row-number column with a 1 px hairline (D-103).

**Why:** structure from the header alone keeps tables light.

**Do / Don't:** Do end the header line where the rows end. Don't box the table.

**Check:** `browser/tables.spec.mjs`, `browser/docs-kit.spec.mjs`, `browser/prose.spec.mjs`.

## table.columns

**Rule:** Name and short value columns are as wide as their longest content plus padding (on touch the first
column has a limit and wraps); one designated column (description or the last text column) takes the rest.
Tables shown as alternatives (tabs, switches, filters) or as a set share one column template, so switching
never moves a column. Header and body cells share one inset and alignment (same x for text, checkboxes and
chips; same right edge for numbers, in tabular figures); dividers take no inset; a sort arrow sits on the side
away from the alignment edge. Narrow screens: sideways scroll in the frame with a cue and a sticky first
column, or label/value rows on touch with `stack`; never one-word squeeze. API rows on phones stack: name and
type on one line when they fit, description below, no leftover insets.

**Why:** columns that jump between views look broken.

**Do / Don't:** Do share a template across tabs. Don't let a description squeeze the name.

**Check:** `browser/tables.spec.mjs`.

## status.chip

**Rule:** J3Status default: glyph + word at 11.5 px on a 12 % tint of its status tone, no frame, 2 px corners,
16 px tall (14 px and caption size at `sm`), equal lightness across the six core status tones. Operational states
follow Orca's cues (D-109): `working` uses `color.v5.gold` (`#f2c672`) with a 2 × 4 upright moving dot spinner on one shared document clock that stands
still on a single frame under reduced motion; `needs-you` and `waiting` use `color.v5.status-attention` (`#f75b00`, solid
`color.v5.orange-solid` `#3b1500`); `merged` uses `color.v5.status-merged` (`#a371f7`, solid `color.v5.merged-solid` `#241242`) with a merge mark; `review` uses `color.v5.heading` (`#f4eeee`); `queued` uses darker secondary
rose `color.v5.muted` (`#bd787d`) with an empty ring (`status-quiet` stays for `idle`, `unknown`, `absent` and
`offline`); done (`ok`, `success`) and error (`failed`, `error`, `blocked`, `down`) keep `status-ok` and
`status-danger`. Variants: plain (inside
sentences and logs), tinted (default), boxed (1 px frame, card headlines), solid (counts and must-act states);
an optional count sits in the chip. One glyph per status, never a dot and a glyph together; ✓ only for
done/success. Presence (online, away, busy, offline) uses an 8 px presence dot as its only glyph, told apart
by shape (filled, half, bar, hollow ring). `live` animates the one dot or glyph with `--progress-slide`; it
never adds a second. The word is never cut off; it wraps only where a narrow card or a state title needs it.
Colour is never the only signal.

**Why:** compact, highlighted status that reads without colour.

**Do / Don't:** Do pair every colour with a glyph. Don't show ✓ and a dot for "online".

**Check:** `browser/display.spec.mjs`, review.

## feedback.progress

**Rule:** J3Progress: a 3 px bar with round ends, solid #f73f35 on a #241414 track, no glow; indeterminate = a
30 % segment sliding over 1.1 s. Spinner arcs turn in 0.65 s. J3Skeleton: 10 px pill lines (#160b0b) and round
avatars under one shared soft band that sweeps every line of the block at the same x (to #241414 at its peak,
40 % wide), a 2 s cycle: a 1.6 s linear sweep, then 0.4 s still; no blinking; static under reduced motion.

**Why:** loading should feel steady, not flashing.

**Do / Don't:** Do sweep all skeleton lines together. Don't blink them on and off.

**Check:** `browser/progress.spec.mjs`.

## feedback.loading-latch

**Rule:** Show skeletons only before a section's first data arrives (`useLoadingLatch`, `J3Skeleton` with `loading` and `latch`). Once loaded, keep visible data during background refreshes and reconnects, using a quiet status or freshness line instead. Wait about 200 ms before showing a spinner on short actions (`J3Button` `loadingDelay`), and never claim a result before it finishes.

**Why:** Flashing skeletons or spinners on every refresh feels broken and hides data people are reading.

**Do / Don't:** Do keep loaded rows visible while refreshing. Don't replace loaded content with skeletons on a reconnect.

**Check:** `ui/composables.test.ts`, `ui/progress.test.ts`, `ui/button.test.ts`, `browser/progress.spec.mjs`.

## feedback.error

**Rule:** J3ErrorState: a bare 16 px stroke warning triangle in danger red with a soft glow, the title, one
message sentence, a Retry button, all centred and at most 32 characters wide, and details in their own black
monospace block, never inside the message. An inline variant (warning triangle, title · Retry, wrapping when
narrow) serves table cells and panels. Show at most one J3Banner per active condition; never stack duplicate banners
for the same condition (D-105).

**Why:** errors must say what happened and offer one way forward.

**Do / Don't:** Do keep raw details in their own block. Don't put a stack trace in the message.

**Check:** `browser/states.spec.mjs`.

## chart.style

**Rule:** Core J3Chart types have a quiet 1 px #241414 frame and finance charts the 1 px #c81a1a card frame;
compact charts, operations charts and the treemap have none. Every bar, graph, meter, sparkline, progress bar
and chart type defaults to series-1 red (`#f73f35`, `color.v5.accent`), never rose alone; rose may appear
only as a further series beside another colour, multi-series charts keep distinct series colours with red
first, and heatmap and Gantt scales run from dark (`#241414`) to red (`#f73f35`) (D-104). Charts or series
that mean money in/out or another named meaning keep their meaning colours; only the unnamed default order
changes. A hatched bar or a
dashed series line means forecast (the crosshair and reference lines are not data and may be dashed); series
differ by colour, order and reading, and get patterns only in forced-colours mode. Gridlines are faint, bars
are rounded by up to 3 px (histograms square), areas fade softly to black, and axis charts have a hover
crosshair; series are never blue (`colour.charts-no-blue`). Types that share axes are J3Chart types and share axes, gridlines, tooltip,
crosshair, legend, number format and the empty, loading and error states; new components only for distinct
structures. Full-size charts offer "View as table" and step through their points with the arrow keys (treemap
tiles with Tab), announcing each value. J3Gauge (usage meter): label and caption left, 6 px bar in the middle
(on its own row when narrow), tabular value right; a 2 × 12 px #f4eeee marker with a 1 px black edge for a
limit, target or "now" pace, caption under it, which wraps without touching the bar; an empty meter shows its
#241414 track; ahead of pace = one ⚠ gold line above; at 100 % danger red bar with caption and ✕ value on the dark red state background (`red-solid` / `status-danger`); an optional tone (`ok`, `warn`, `danger`) uses existing status colours (with `danger` sharing the dark red state background on its caption and value) paired with a glyph (`✓`, `⚠`, `✕`) and spoken state while keeping default bars unchanged; stacked meters align their
columns; `role="meter"` with a spoken value.

**Why:** charts read best with little chrome and labels on the data.

**Do / Don't:** Do name every series in words. Don't rely on the colour of a line.

**Check:** `browser/charts.spec.mjs`, `browser/status-charts.spec.mjs`.

## chart.graph

**Rule:** J3Graph and J3NodeChip are generic; app maps are composed in the app. From two children on, a parent
automatically draws one shared trunk that splits into branches with rounded turns (10 to 12 px arcs) and a
small round port where a line leaves its parent: at most two bends, no crossing, and no line behind or around a
card, with line ends on the card edge at every zoom level and width, resting lines clearly visible, the selected
path bright, moving signals following trunk and branch, and folding or opening a parent keeping the other cards in
place while bringing an opened parent and its children into view. Other links keep separate ports, 24 to 48 px apart
where the side has room, keep apart from each other where they can and at least 12 px clear of other nodes and other
groups' frames, cross at right angles, and report an edge they cannot route with `route-failed`. Bends are rounded
(10 to 12 px arcs on shared trunks, 8 px arcs on other links, round joins, 1 px dim resting stroke, 1.5 px while
active or selected); heads are filled 8 px arrows on a straight last segment, tip on the frame; labels sit on a black pill
on the longest free segment; hover and focus brighten the edge and fill the nodes at its ends with #140808. Live
pulses are small comets: a 4 px round head with a 24 px fading tail along the real path at constant speed, one per
live edge (or a one-shot pulse on a handoff); under reduced motion the edge is a steady bright line without a comet.
Node chips have one quiet uniform border (`#482b2b`), a role icon in the node's identity colour (lightened to 3:1 when
weak), status at the top right, one line of current activity, and used context/tokens shown only when real data is
provided. An opened lead sits at the top with nothing above it, its orchestrators stand in a row on a shared trunk, and
each orchestrator's workers list indented below it on one thin left line (at most three, then `+N more`); on phones the
whole hierarchy renders as an indented list.
Arrow keys move through the nodes in the order the app passes them, and J3Graph emits `hover` for the focused node,
so the app can highlight its edges; reduced motion also stills the layout.

**Why:** a graph must read as clean routes, not tangles.

**Do / Don't:** Do share one trunk with short branches for a parent with two or more children, and give other arrivals their own ports. Don't run lines behind or around cards.

**Check:** `browser/graph.spec.mjs`, `ui/graph.test.ts`.
