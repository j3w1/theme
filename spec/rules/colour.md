# Colour

## colour.hues

**Rule:** The 5.0 roles use only the j3w1 hues: black/wine, red, rose, and the status hues green, gold, violet,
sky and the D-107 attention orange (`color.v5.status-attention` `#f75b00`, `color.v5.orange-solid` `#3b1500`, for
`J3Status` `needs-you` / `waiting` only). "More tones" means more steps of these hues; a new step stays within 8° of its hue. Black, red and
rose are anchored at #000, #e53935, #c81a1a, #e99499 and #f4eeee. A role usually takes a ramp step where one
fits; a role with a value of its own is recorded in `spec/decisions.md`. Token names stay stable. Brand marks,
graph identities and the terminal's ANSI slots have their own rules (`colour.identity-exceptions`,
`platform.terminals`).

**Why:** a small palette is the theme's identity.

**Do / Don't:** Do add a ramp step when a new tone is needed. Don't add a hue.

**Check:** review; `tests/css-prefix.test.js` keeps literal colours out of component styles.

## colour.no-orange

**Rule:** No text, link, label, underline or interface glyph is ever orange, peach, coral or salmon (hue
5°–50°), in any state; the j3w1 golds and the D-107 attention status roles (`color.v5.status-attention` `#f75b00`
and `color.v5.orange-solid` `#3b1500`, for `J3Status` `needs-you` and `waiting` only) are the only exceptions. Red-family text is true red or rose only (hue ≥
340°, or about 4° at most). #ff6f61 is never text. Gold (#f2c672, #e5c07b) marks working, warnings and
in-between states, code constants and one chart series; it is not a general text colour. An orange brand
colour appears only on that brand's own mark.

**Why:** orange text broke the theme's look every time it appeared.

**Do / Don't:** Do use #f07178 for danger text. Don't use #ff6f61 or any coral for words or glyphs.

**Check:** review; `tests/css-prefix.test.js` keeps literal colours out of component styles.

## colour.charts-no-blue

**Rule:** Charts and data visualisation use no blue (hue 190°–250°); series use the kit's red, gold, green,
violet and rose (`CHART_SERIES_PALETTE`), with series-1 red (`#f73f35`, `color.v5.accent`) first (D-104).
Every bar, graph, meter, sparkline, progress bar and chart type defaults to series-1 red; rose is never the
only colour of a graph and may appear only as a further series beside another colour. Heatmap and Gantt
scales run from dark (`color.v5.track`) to red (`color.v5.accent`). Charts or series that carry a named
meaning (such as money in/out or status) keep their meaning colours; only the unnamed default series order
is red-first. Light blue stays for information and work in progress, never for a series.

**Why:** red-first series keep the theme's identity; all-rose graphs wash out and blue pulls the eye away.

**Do / Don't:** Do default single-series charts to series-1 red and take multi-series colours from the kit's
palette in order, red first. Don't paint a graph in rose alone or add a blue series.

**Check:** `ui/charts.test.ts`, `ui/operations-charts.test.ts`, review.

## colour.identity-exceptions

**Rule:** Three named exceptions keep their own colours: money colours (`--money-in`, `--money-out` and the
finance roles); brand and provider marks (their identity colours, only on the mark); graph identities on
J3Graph and J3NodeChip (distinct identity hues allowed, never 5°–50° or 190°–250°, "working" light blue beside
its glyph, gold only for warnings and questions).

**Why:** these colours carry meaning the palette cannot.

**Do / Don't:** Do keep a brand colour on its mark. Don't use an identity colour for text or chrome.

**Check:** `browser/marks.spec.mjs`, `browser/graph.spec.mjs`, `ui/graph.test.ts`, review.

## colour.surfaces

**Rule:** Canvas, containers, bars, layouts, `color.v5.raised`, `color.v5.code-surface`, `color.v5.inline-tint` and `color.v5.document-page` are true black `#000` (D-103); separate resting areas with space and a thin 1 px line where a fill would otherwise be the only separation. Wine tints appear only when they mean something: `#070303` (`color.v5.message-other`) for other people's chat bubbles; `#0d0707` for hover/press and current/active row lifts (plus zebra rows); `#140808` for keyboard-focused options in selects and menus, the selected chat row and highlighted code lines; `#420f0c` for selected segments and most toggles that are on; `#7d1310` for checked boxes and switches; `#1a0908` for own chat bubbles; `#241414` for progress and meter tracks. Other selected rows use a dark fill, most of them with light bold text. Behind overlays: black at 65 % for every modal layer, black at 55 % on the "+N" media tile, black at 78 % under the message on a remote screen. A colour role names a meaning, so two roles may share a value.

Rose tint rules (D-103):
- **Allowed:** hover/press, selected or current item, drop target; and small, rare resting distinctions when meaningful (a code block or inline name, chat bubble own vs other, a search box or field).
- **Never:** page, sidebar, rail, top bar, panel, card, tile, list row or table at rest; tint inside tint; tint only to group or separate (use space and a thin line).
- **Test:** if removing a tint loses nothing, remove it; keep no more than one or two tinted things at rest on a screen.
- **Status callouts** keep their status-colour tint.

**Why:** true-black chrome and containers keep content in front and OLED surfaces clean; wine tint keeps its meaning only when it signals state or a rare semantic distinction.

**Do / Don't:** Do separate resting areas with space and a thin line. Don't tint a page, sidebar, rail, top bar, panel, card, tile, list row or table at rest, or nest tint inside tint.

**Check:** `browser/surface.spec.mjs`, `tests/v5-token-projection.test.js`.

## colour.text-roles

**Rule:** Text roles: page and section headings, current, selected, hovered or pressed items, and contrast exceptions on filled
surfaces #f4eeee; item titles (the name in a list row, card, job, product, supplier — the first bold line naming an item) bold rose #e99499 via `color.v5.item-title` (D-102); default for all body text, labels and navigation rose #e99499 (D-102); bold inherits its colour at 700;
italic in J3Prose #ffa2a7; secondary on filled surfaces #bd787d (`color.v5.muted`); second lines, small labels, list markers, captions, meta and hints #a66a6e (`color.v5.subtle` / `color.v5.hint`); code line numbers #a66a6e (`color.v5.hint`); links #f73f35 underlined (terminal output, code and hover cards have
their own link colour); danger #f07178 with its ✕ glyph or a label (J3Status and J3AmountField use their
own red). Near-white is a signal, not a text colour: item titles and row names use bold rose #e99499
(`color.v5.item-title`), typed input text, key numbers, parent folders in a path, table cells and body text
use rose #e99499, second lines and metadata use darker rose #a66a6e (or #bd787d on filled surfaces), and most button labels stay bright rose
#ffa2a7, or rose #e99499 on toggles and in a row of controls (danger #f07178, light on a filled split or confirm
button). Icons at rest inherit their holding text or button label; top-level group icons in
the sidebar and folder icons in the file browser are red.

**Why:** one default rose text ladder with visibly darker rose second lines and a clear near-white signal keeps pages calm and scannable without glaring white.

**Do / Don't:** Do keep body text, labels, inputs, table cells and numbers rose (#e99499), item titles bold rose (#e99499), and second lines, metadata and captions darker rose (#a66a6e, or #bd787d on filled surfaces). Don't use near-white at rest outside titles, current/selected items or contrast exceptions.

For labels that readers need to find beside text, follow [Labels beside text](../../agents/consume.md#labels-beside-text) (D-098).

**Check:** `browser/text.spec.mjs`, `browser/prose.spec.mjs`, `tests/contrast.test.js`, `tests/heading-usage.test.js`.

## colour.white-mass

**Rule:** Near-white is a signal, never a block or default text colour. Measured on every docs route at 1440, 1024, 412 and 360 px
(touch at the two narrow widths), at rest with reduced motion, plus the phone nav drawer and the list-like
pop-ups opened once:
- **Rows:** at most 3 consecutive light rows. A row is one line of one row element (table row, list item,
  option, menu item, link, button, paragraph line); it is light when at least 60 % of its visible characters
  are light (#f4eeee family). Rows follow each other when they overlap horizontally by at least 50 % and the
  gap is no taller than the line.
- **Windows:** light text is at most 35 % of the visible characters in any 240 × 240 px window, stepped on a
  40 px grid, counting only windows with at least 40 characters. Measurement exclusions (headings h1–h6 and
  the title a component or shown document draws for itself, example captions, focused, hovered or selected
  demo items, and type specimens) count in a window's total but not in its light share; the row rule still
  counts them. A measurement exclusion is not permission to use near-white: at rest, near-white is allowed
  only for the four exceptions (titles, current/selected/active items, hovered/pressed items, and contrast
  exceptions on filled surfaces).
- In lists, cards and boards, item titles rest in bold rose (#e99499 via `color.v5.item-title`; D-102), while menus, nav, tables, forms, stats, body text and values rest in rose (#e99499) with darker rose second lines (#a66a6e / #bd787d; D-102). Repeated controls side by side
  rest in rose with quiet frames; at most one light item per group at rest. Page-head chips have no exemption.
  Pure white appears only where a brand, a print or a device needs it: brand marks, the barcode label and the
  colour field's own picker.

**Why:** large white areas glare on black.

**Do / Don't:** Do light only the current item. Don't light every sidebar entry.

**Check:** site quality run.

## colour.red-jobs

**Rule:** Outside links, charts and money, red has three jobs: action and state (primary buttons, focus,
checked marks, errors, busy, progress, the open chevron, a pane divider only while dragged); thin structural lines (the 1 px frame on
overlays and cards, title and header lines, grouped-button frames and dividers, the thin separators between rail buttons, the inline-code frame, the
bottom line at the active tab); and soft wine fills for
selected states. On buttons and badges a bright red fill marks a key action or count only: the primary split
button, a pressed danger toggle, an unread count. No coloured line on one side of an item is ever allowed as a mark for selected, state or quote (D-106: no side bars on rail buttons, phone bars, lists, cards, quotes, callouts, banners, notices, or outlines; no second frame).

**Why:** red keeps its meaning only if it is rare, and one-sided coloured bars clutter lists, navigation and documents.

**Do / Don't:** Do frame a card or an open popup with the one thin red line, and mark selection with a soft tint and white heading text. Don't draw a coloured line on one side of an item for selected, state or quote.

**Check:** `j3w1-ui check --strict` (`side-line`), `tests/ui-cli-check.test.js`, review.

## colour.selection

**Rule:** Text selection never uses browser colours: inside J3Provider it is wine #5a1512 with #f4eeee text
(inputs, Inter, CJK), and #420f0c when the app marks its window inactive with `data-window-inactive`. Selected
code in J3Code keeps its syntax colours on the wine fill, except comments and brackets, which turn #f4eeee because
they would fall below 4.5:1; the input of J3CodeEditor selects in #420f0c.

**Why:** native blue selection is the most visible foreign colour on a black page.

**Do / Don't:** Do rely on the kit's own `::selection` rules. Don't invent a selection colour in an app.

**Check:** `browser/provider-icon.spec.mjs`, `browser/code.spec.mjs`, `tests/contrast.test.js`,
`tests/css-prefix.test.js`, review.

## colour.contrast

**Rule:** Body text ≥ 7:1, all other text ≥ 4.5:1, each measured on the surface its role is made for.
Boundaries that convey a control's state (field focus and invalid borders, checkbox, radio and switch edges,
the focus ring) reach ≥ 3:1 against their neighbour surface. Decorative and structural lines (quiet frames
such as #482b2b and #6a1c1a, row hairlines, title lines) are exempt. A state boundary below 3:1 is a defect.
Three approved exceptions: the scrollbar's hover and press colour #9e231f, only while the pointer is on it;
disabled controls at 38 % opacity, a settings row that is off at 48 % and the composer's disabled send button
at 45 %; and the barcode label's white quiet zone. Inside a settings row that is off, the control keeps its
own 38 % as well, about 18 % together. The measured pairs, and the reason for each decorative waiver, are in
`exports/contrast.md`.

**Why:** dark themes fail contrast quietly.

**Do / Don't:** Do measure state boundaries on their real neighbour surface. Don't add a fourth exception
without the owner.

**Check:** `tests/contrast.test.js`; boundaries by review.

## colour.tone-separation

**Rule:** Roles with different meanings stay apart: within each semantic group (link, danger, green, gold,
violet, sky; and the status tones) two roles differ by ΔE2000 ≥ 10, or, when they share a hue (within 8°),
each carries its own cue (underline, ✕, ✓, ▲, agent or info glyph). A role and its J3Status tone count as one
meaning.

**Why:** two meanings in one colour read as one.

**Do / Don't:** Do give same-hue roles different glyphs. Don't rely on a slight shade difference.

**Check:** review.
