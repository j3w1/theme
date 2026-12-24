# Motion and phones

## motion.tokens

**Rule:** Every shared duration comes from a token. `--motion-fast` 100 ms: hover, colour, fades, popups, copy
popup, key press. `--motion-regular` 140 ms: menus, popovers, dialogs, drawers, toasts, thumbs, accordions,
switch, segmented slide, footer and divider fades. `--motion-slow` 240 ms: scrollbar fade-out, page
transitions. Ease `cubic-bezier(.2,0,0,1)`; fade, short slide (≤ 8 px) or grow; never bounce. Loops:
indeterminate progress 1.1 s (`--progress-slide`, also live dots and typing), skeleton cycle 2 s (a 1.6 s
sweep, then 0.4 s still), spinner 0.65 s (`--busy-turn`); scrollbar expand 80 ms, collapse 200 ms. Waits are
not motion and stay: copy popup hold 1.2 s (`--copy-hold`), money change flash 600 ms, hover-card delay 300
ms, scrollbar idle 1 s, toast timeouts. Everything has a still state under `prefers-reduced-motion`.

**Why:** short, shared timings feel quick and consistent.

**Do / Don't:** Do use a token. Don't hard-code a duration.

**Check:** `browser/progress.spec.mjs`, `ui/progress.test.ts`; `j3w1-ui check` finds hard-coded durations in
apps.

## mobile.one-rendering

**Rule:** Components render identically on every screen. Component sizes never change on phones or touch:
every visual box (height, padding, font size, icon size, inner gaps) equals its desktop size. Phone rules may
change layout containers only (page shell, grids, clusters, toolbars, table frames, overlays): order,
wrapping, spacing between components and distribution of space. Selected fills cover the whole control. Row
neighbours keep their desktop alignment unless the row wraps.

**Why:** the compact look is the theme; phones only rearrange it.

**Do / Don't:** Do wrap a toolbar. Don't enlarge a button for touch.

**Check:** each component's browser test; review.

## mobile.reach

**Rule:** Touch reach follows WCAG 2.2 target size: 24 × 24 px minimum, or the 24 px spacing alternative
(`--touch-size` 24 px). An invisible extension beyond that is used only where it fits without enlarging gaps;
it never changes box, baseline, alignment, fill or paint. Compact rows never spread apart to make room for
reach areas. The scrollbar thumb is the one larger target (see `scroll.bar`).

**Why:** reach without bigger controls.

**Do / Don't:** Do absolutely position hit layers. Don't pad a row for a finger.

**Check:** `browser/labels.spec.mjs`, `browser/choices.spec.mjs`, review.

## mobile.layout

**Rule:** Check every page and component at 360, 390, 412 and 768 px portrait and 844 × 390 landscape with
touch emulation; content reflows at 320 CSS px and 200 % text with no sideways page scroll. Hover styles only
under `(hover: hover)`. Inputs keep their compact size with the right `inputmode` and `enterkeyhint`; pinch
zoom is never disabled. Composer and bottom bars stay above the keyboard and respect safe-area insets. Use
dvh, not vh; dialogs fit the visible viewport; form dialogs and the command palette go full screen on phones;
other bottom sheets are at most 494 px wide at the default text size. No layout shift.

**Why:** a phone pass that keeps desktop sizes still has to fit.

**Do / Don't:** Do test 320 px and 200 % text. Don't lock zoom.

**Check:** site quality run (overflow), `browser/dialog-drawer.spec.mjs`.

## mobile.text-scaling

**Rule:** Text sizes scale with the reader's setting (see `type.sizes`). Marks, coins, icons and avatars
beside text centre on their text block; where a measurement shows drift at equal text settings, that part is
sized relative to its text. Borders, hairlines, focus rings and sprites stay fixed. Glyphs in boxes are SVG
and centred. At text size 2 labels wrap and rows grow; a number never splits. Checked at text sizes 0.8, 1,
1.15, 1.3 and 2.

**Why:** marks must stay with their text when users zoom text.

**Do / Don't:** Do measure before converting a size. Don't convert every size to em.

**Check:** `tests/v5-token-projection.test.js`, `browser/money.spec.mjs`, `browser/choices.spec.mjs` and the
other browser tests that set the text size.

## mobile.alignment

**Rule:** Controls sharing a line align their painted centres within 0.5 px; labels get their own space and
never shift the row. Equal height is required only among peers meant to match. Wrapped rows use the same gap
as columns, or regroup (secondary actions into a "⋯" menu, or a balanced 2 × 2 grid).

**Why:** misaligned controls are the most visible phone fault.

**Do / Don't:** Do regroup page actions. Don't leave a lone wrapped button.

**Check:** `browser/pagination-toolbar.spec.mjs`, review.
