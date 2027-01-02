# Forms

## field.look

**Rule:** Fields are black with a quiet #986f72 border (≥ 3:1); the time picker's filter (on #000000, D-103) and the
file drop card use the quieter #482b2b. Red means hover, focus, open, active or invalid; hover changes the
border of most fields (J3TimePicker's trigger also lifts to #0d0707; J3Textarea, J3TagInput and the amount
fields don't change). Single-line fields — plain, clearable, search, amount, colour, FX, month picker,
command-palette search, and select/table filters — are 24 px high with their inner buttons and icons fitting
inside, growing when larger text settings need more room. Single-line text is vertically centred; textareas show exactly `rows` lines, wrap, and scroll
only beyond them. Invalid = border colour (a ghost select has no border to colour) plus the message below,
never a fill or stripe. Search field: lens inside left, optional count at the right, then a clear ✕ when there
is text, no "/" hint. Trailing buttons (copy, clear, chevron, stepper, remove) sit flush at the inner edge.

**Why:** quiet fields, loud only when they need attention.

**Do / Don't:** Do show the error under the field. Don't tint an invalid field red.

**Check:** `browser/text-field.spec.mjs`, `browser/search-field.spec.mjs`, `browser/field.spec.mjs`.

## field.pickers

**Rule:** Chevrons inside a field (no end box): 8 × 5 px, 1.5 px stroke, rose #e99499 at rest, brighter on
hover (not in J3TimePicker), red and turned 180° only while open. With a mouse, lists attach to their field
with 0 px gap, at least its width and left-aligned, flipping only to stay on screen; on touch they open as
bottom sheets. J3Select and J3Multiselect lists are as wide as their content up to 360 px, or the trigger's
width if that is larger. Rows are 24 px, text 11.5 px. Single-choice pickers (`J3Select`, `J3TimePicker`, `J3FollowUpPicker`, `J3MonthPicker`,
`J3TagInput`, `J3CommandPalette`) never add a check mark, tick or empty reserved check slot to show selection so
labels stay centred and unmoved (D-104); selection uses fill, bold weight (700) and `#f4eeee` text, and `Highlight` /
`HighlightText` under `forced-colors: active`. `J3Select` and `J3CommandPalette` reserve a 16 px leading icon slot
only when an option carries an icon; `J3Multiselect` keeps its checkboxes. While open, the trigger's border takes the
popup's #c81a1a so both read as one shape; J3Multiselect, J3TagInput and J3DatePicker keep the #e53935 border.
An option longer than the list ends in "…". Options have no dividers, only the group lines the data asks for;
typing jumps to the matching option; focus is the 1 px ring, never an underline. Popups from a frameless
trigger (text or icon button, breadcrumb, link) keep a full four-sided frame, 2 px below and left-aligned. A
menu reserves an icon or check slot only when one of its rows uses an icon or an independent checkbox (`checked`),
so toggling never moves text.

**Why:** an attached list reads as part of its field.

**Do / Don't:** Do join a select's list to the field. Don't float it away from its trigger.

**Check:** `browser/select.spec.mjs`, `browser/multiselect.spec.mjs`, `browser/menu.spec.mjs`,
`ui/menu.test.ts`.

## field.number

**Rule:** J3NumberField is one 24 px row [ − ][ value ][ + ], buttons sharing the field border, value centred
in tabular figures, the field as wide as the longest allowed value. ↑/↓ one step, PageUp/PageDown ten, Home to
the lowest value and End to the last step within the limit; the buttons are named, outside the tab order, and
use the disabled look at a limit; holding a button repeats after 400 ms every 80 ms; the wheel changes the
value only while focused. Out-of-range typing keeps the text and shows the error, never silently clamps. Every
number stepper in a form is the real J3NumberField.

**Why:** a number field should never surprise the user.

**Do / Don't:** Do show the range error. Don't clamp silently.

**Check:** `browser/number-field.spec.mjs`, `ui/number-field.test.ts`.

## field.choices

**Rule:** Checkbox: filled red box with a ✓ drawn as a shape (no generated text); invalid = bright red border
with a soft halo, dark red tint, danger label and a "× …" line, no size change. Radio: round, with an 8 px
dot. Switch: a pill, no On/Off text beside it. Each option is a 24 px flex row that grows when its label
wraps; the focus outline goes around the whole row. A radio group used alone is a `fieldset` with a `legend`;
inside J3Field the field gives the name. For 2–5 short switch-like choices use J3Segmented.

**Why:** classic shapes people already know, in compact rows.

**Do / Don't:** Do outline the whole row on focus. Don't put the ring inside the box.

**Check:** `browser/checkbox.spec.mjs`, `browser/radio-group.spec.mjs`, `browser/switch.spec.mjs`.

## field.range

**Rule:** J3Range and J3RangeSlider: handles centred on the track; two handles may meet at the same value but
never cross; the fill spans from–to; the readout updates while dragging; a press on the track moves the nearer
handle; ←/→ one step, PageUp/PageDown ten, Home/End to the ends (each handle stops at the other's value); each
handle is named with `aria-valuetext`; the last moved handle is on top. Escape during a drag restores the
value from before it.

**Why:** range input must be precise by keyboard and pointer.

**Do / Don't:** Do let handles meet. Don't let them swap.

**Check:** `browser/range.spec.mjs`, `browser/range-slider.spec.mjs`.

## field.time-date

**Rule:** J3TimePicker's trigger is a select showing the value with a rose chevron. Its list opens scrolled to
the selected time, with a type-to-filter field on top ("10p", "22" jump), 30-minute steps by default (a prop),
the selected row on #140808 in bold #f4eeee (no ✓ tick, `Highlight` / `HighlightText` in forced colours, D-104), and a soft fade at the top and bottom edges. 24-hour by
default, 12-hour with `:use24h="false"`. Ranges read "from [start] to [end]" with a "next day" caption when
the end is not later than the start. Day chips are seven 32 px circles on #0d0707; selected = #7d1310 fill
with a near-white letter; multi-select; each named in full for screen readers. A duration select uses the same
popup. J3DatePicker's time part uses the same field and list.

**Why:** fast typing and a short list beat a clock face or segments.

**Do / Don't:** Do open on the current value. Don't use a native time input.

**Check:** `browser/time-picker.spec.mjs`, `browser/date-picker.spec.mjs`.

## field.colour-file-tag

**Rule:** J3ColorField: 16 px preview chip + hex text; solid 24 px swatch tiles with 8 px gaps, a 1 px #482b2b
ring on dark swatches, selected = check + 2 px #f4eeee ring; a popover picker with hue and opacity unless
`swatchesOnly`; every colour or tone picker uses the same tiles. J3FileInput: a compact drop card (icon, "Drop
files or browse", or "Drop a file or browse" for one file, types and limit), a soft red frame and a red icon
on drag-over, file rows with a file icon, name, size, per-file progress, remove ✕ and an error line; paste
supported; a one-row compact variant ("Choose file"). Browse and Choose file open the kit's hidden file bridge
(see `component.basics`) and are reachable by keyboard. The accepted types, the maximum count and the maximum
size are enforced, not only shown: a rejected file gets its own error line naming the reason, and a
single-file field takes one file and says so when more are dropped. Resetting the form empties the file list.
J3TagInput: chips typed into a field; Enter or comma adds, Backspace removes. J3InlineEdit: one field with one
focus ring; Enter saves, Escape cancels; Save primary + Cancel secondary, 24 px, 8 px apart.

**Why:** these pickers replace native inputs one to one.

**Do / Don't:** Do accept paste and enforce the limits. Don't open the OS colour picker.

**Check:** `browser/color-field.spec.mjs`, `browser/file-input.spec.mjs`, `browser/tag-input.spec.mjs`,
`browser/inline-edit.spec.mjs`.

## chip.remove

**Rule:** The remove ✕ on chips and tags is a 7 CSS px square glyph of two straight 1 px diagonals on the
pixel grid, darker red (about #c8322b) at rest, theme red on a faint wine square on hover and focus, with a 24
px hit area and the reference screen's spacing to the label; still smaller than the letters. It is not used
for file rows, dialogs or toasts.

**Why:** a small, clear ✕ that never blobs into a dot.

**Do / Don't:** Do keep the arms straight. Don't scale the ✕ with the chip text.

**Check:** `browser/labels.spec.mjs`, `browser/tag-input.spec.mjs`.
