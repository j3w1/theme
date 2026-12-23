# @j3w1/ui 5.0.0-alpha.0 — J3QuickActions brief

Theme 5.0.0-alpha.0 · Finance > Amounts

Import `J3QuickActions` from `@j3w1/ui`.

Tab moves through each enabled circular action button in source order; Enter activates on press and Space on release, emitting select with the action item. Disabled buttons (via group disabled or per-item disabled) are skipped. Each enabled button draws J3Button's 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only.

Renders a role group container named by label (default "Quick actions") centred within 440 px with space-evenly wrapping layout and 8 px gaps. Each item renders a tertiary J3Button (52 px minimum width, 4 px padding and gap, display grid with display contents on the inner label wrapper) pairing a decorative 32 px circular 1:1 finance icon (finIcon in v5 money-in, money-out, text or status-warn tone with 1 px 60 % ring and 10 % canvas tint) above a short one-word verb label. Defaults to four finance actions (Add, Send, Convert, Request) and supports custom items with independent disabled states and primary inflow emphasis. Setting stickyMobile pins the row to the bottom on narrow viewports (480 px and below, on v5 canvas with a 1 px v5 line top border and safe-area bottom padding) and coarse-pointer screens. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3quickactions.md) · [JSON contract](../contracts/j3quickactions.json) · [Documentation](https://j3w1.github.io/theme/components/j3quickactions/)
