# Colour

## colour.hues

**Rule:** Only the j3w1 hues exist: black/wine, red, rose, and the status hues green, gold, violet and sky.
"More tones" means more steps of these hues, each within ±8° of its anchor. One ramp per hue with fixed
anchors #000, #e53935, #c81a1a, #e99499, #f4eeee; every role token aliases a ramp step; token names stay
stable.

**Why:** a small palette is the theme's identity.

**Do / Don't:** Do add a ramp step when a new tone is needed. Don't add a hue.

**Check:** `tests/tokens.test.js`, `tests/hex-literals.test.js`.

## colour.no-orange

**Rule:** No text, link, label, underline or interface glyph is ever orange, peach, coral or salmon (hue
5°–50°), in any state. Red-family text is true red or rose only (hue ≥ 340° or ≤ 4°). #ff6f61 is never text.
Gold (#f2c672, #d8aa4d, #e5c07b) is a j3w1 colour used only for warnings, syntax numbers, search highlight and
gold statuses. An orange brand colour appears only on that brand's own mark.

**Why:** orange text broke the theme's look every time it appeared.

**Do / Don't:** Do use #f07178 for danger text. Don't use #ff6f61 or any coral for words or glyphs.

**Check:** review; `tests/hex-literals.test.js` keeps literals out of components.

## colour.charts-no-blue

**Rule:** Charts and data visualisation use no blue (hue 190°–250°); series are warm. The working/info status
keeps light blue #8ac4ff, always beside its glyph.

**Why:** blue series pull the eye away from the red identity.

**Do / Don't:** Do use the series colours in their order: accent, gold, green, rose, violet. Don't add a blue
series.

**Check:** `ui/charts.test.ts`, review.

## colour.identity-exceptions

**Rule:** Three named exceptions keep their own colours: money colours (`--money-in`, `--money-out` and the
finance roles); brand and provider marks (their identity colours, only on the mark); graph identities on
J3Graph and J3NodeChip (distinct identity hues allowed, never 5°–50° or 190°–250°, "working" light blue beside
its glyph, gold only for warnings and questions).

**Why:** these colours carry meaning the palette cannot.

**Do / Don't:** Do keep a brand colour on its mark. Don't use an identity colour for text or chrome.

**Check:** `browser/marks.spec.mjs`, `browser/graph.spec.mjs`, `ui/graph.test.ts`, review.

## colour.surfaces

**Rule:** Canvas is #000. Wine steps: #070303 raised, code surface and other people's chat bubbles; #0d0707
hover, the current row, header strips and zebra rows; #140808 the lift on unselected segments, pressed rows,
the selected chat row and highlighted code lines; #420f0c selected and "on" fills; #1a0908 own chat bubble and
active panel; #241414 progress and meter tracks. Behind overlays: black at 65 % for dialogs, drawers and phone
sheets, black at 55 % over media, black at 78 % over a disconnected remote screen. Each meaning has its own
colour role, also where two roles share a value. Layout chrome (top bars, sidebars, drawers, page and gallery
chrome) is pure black; tints only mark selection, hover, semantic surfaces and card depth. Separation order:
space first, then a surface step, then a line only where structure needs it.

**Why:** black chrome keeps content in front and depth readable.

**Do / Don't:** Do separate with space. Don't tint a whole sidebar or top bar.

**Check:** `browser/surface.spec.mjs`, `tests/v5-token-projection.test.js`.

## colour.text-roles

**Rule:** Text roles: headings, emphasis, selected #f4eeee; body (every paragraph and description) #e99499;
bold in reading text #e99499 at 700; italic #ffa2a7; secondary #d4868b; captions, meta and list markers
#bd787d; hints #b06f73; links #f73f35 underlined; danger #f07178 with its ✕ glyph or a label. In UI, headings,
the one name per row, selected/current/hovered items, primary values and button labels are light; everything
else rests in rose. Icons are light by default, red when active, rose when secondary.

**Why:** one body colour and a clear light/rose split make pages calm.

**Do / Don't:** Do keep every paragraph rose. Don't mix white and rose paragraphs.

**Check:** `browser/text.spec.mjs`, `browser/prose.spec.mjs`, `tests/contrast.test.js`.

## colour.white-mass

**Rule:** White marks emphasis, never a block. Measured on every docs route at 1440, 1024, 412 and 360 px
(touch at the two narrow widths), at rest with reduced motion, plus the phone nav drawer and the list-like
pop-ups opened once:
- **Rows:** at most 3 consecutive light rows. A row is one line of one row element (table row, list item,
  option, menu item, link, button, paragraph line); it is light when at least 60 % of its visible characters
  are light (#f4eeee family). Rows follow each other when they overlap horizontally by at least 50 % and the
  gap is no taller than the line.
- **Windows:** light text is at most 35 % of the visible characters in any 240 × 240 px window, stepped on a
  40 px grid, counting only windows with at least 40 characters. Headings (h1–h6), example captions and named
  emphasis (sidebar group heads, the one name per row, focused, hovered or selected demo items, type
  specimens) count in a window's total but not in its light share; the row rule still counts them. Money
  counts like a name; other value columns rest rose; a single stat or total stays light.
- In lists, menus, nav and tables items rest in rose. Repeated controls side by side rest in rose with quiet
  frames; at most one light item per group at rest. Page-head chips have no exemption. Pure white appears only
  where a print or a device needs it: the barcode label and the colour field's own picker.

**Why:** large white areas glare on black.

**Do / Don't:** Do light only the current item. Don't light every sidebar entry.

**Check:** site quality run.

## colour.red-jobs

**Rule:** Red has three jobs: action and state (primary buttons, focus, checked marks, errors, busy, progress,
scrollbar, the open chevron); thin structural lines (the 1 px #c81a1a frame on overlays, cards and panels,
title and header lines, grouped-button frames and dividers, the inline-code frame); and wine fills for
selected states. Never a bright red fill or a red line as decoration (stripes, edge bars, accents on a single
side).

**Why:** red keeps its meaning only if it is rare.

**Do / Don't:** Do frame a card or an open popup with the one thin red line. Don't add a red side bar or a
second frame.

**Check:** review.

## colour.selection

**Rule:** Text selection never uses browser colours: wine #5a1512 with #f4eeee text everywhere (inputs, Inter,
CJK); #420f0c when the window is inactive. Inside code, selected syntax tokens keep their own colour on the
wine fill when that pair reaches 4.5:1; otherwise they turn #f4eeee.

**Why:** native blue selection is the most visible foreign colour, and selected code must stay readable.

**Do / Don't:** Do set `::selection` once globally. Don't style selection per component.

**Check:** `browser/focus.spec.mjs`, `ui/provider.test.ts`, review.

## colour.contrast

**Rule:** Body text ≥ 7:1, all other text ≥ 4.5:1 on every surface. Boundaries that convey a control's state
(field focus and invalid borders, checkbox and radio edges, selected and "on" fills, the focus ring) reach ≥
3:1 against their neighbour surface. Decorative and structural lines (quiet frames such as #482b2b and
#6a1c1a, row hairlines, title lines) are exempt. A state boundary below 3:1 is a defect. Three approved
exceptions: the scrollbar's hover and press colour #9e231f, only while the pointer is on it; disabled controls
at 38 % opacity; and the barcode label's white quiet zone.

**Why:** dark themes fail contrast quietly.

**Do / Don't:** Do measure state boundaries on their real neighbour surface. Don't add a fourth exception
without the owner.

**Check:** `tests/contrast.test.js`; boundaries by review.

## colour.tone-separation

**Rule:** Roles with different meanings stay apart: within each semantic group (link, danger, green, gold,
violet, sky; and the status tones) two roles differ by ΔE2000 ≥ 10, or, when they share a hue (within 8°),
each carries its own cue (underline, ✕, ✓, ▲, agent or info glyph).

**Why:** two meanings in one colour read as one.

**Do / Don't:** Do give same-hue roles different glyphs. Don't rely on a slight shade difference.

**Check:** review.
