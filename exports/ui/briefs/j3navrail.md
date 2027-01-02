# @j3w1/ui 5.8.1 — J3NavRail brief

Theme 5.8.1 · Navigation > App shell

Import `J3NavRail` from `@j3w1/ui`.

Each enabled destination button or link is a tab stop in source order. Enter and Space activate the focused destination (links follow their href or vue-router destination on plain left click). Disabled destinations are skipped by Tab and ignore activation. On keyboard focus, each button and horizontal scroll cue draws a 1 px solid v5 focus ring 2 px inside its edge, never after a mouse press.

Renders a nav landmark named by label ("Workspace navigation" by default) on true-black v5 canvas with thin red separator lines between buttons and along the outer edge. Each button holds both its J3Icon and word label inside one cell (no boxed tiles). Resizes automatically with viewport width: wide (>= 1280 px, 76 px rail, 22 px icons), tablet (>= 900 px, 68 px rail, 20 px icons), fold (>= 600 px, 60 px rail, 19 px icons), and bottom (< 600 px, 52 px tall horizontal scrollable strip with scroll cues and a 2 px scroll thumb, keeping every destination reachable with no "More" entry). Hover keeps pure black and brightens icon and word to v5 heading with no tint and no side line; the active destination sets aria-current="page", fades in a soft dark red tint, brightens to v5 heading with zero horizontal text shift, scales the icon slightly (off under reduced motion), and draws no coloured side line (D-106). Optional utilityItems pin to the bottom of the rail or trail in the phone strip; positive badges draw a corner attention counter and fold into the button's aria-label. Under forced colours, separators use CanvasText, focus rings use Highlight, and the active item uses Highlight and HighlightText. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3navrail.md) · [JSON contract](../contracts/j3navrail.json) · [Documentation](https://j3w1.github.io/theme/components/j3navrail/)
