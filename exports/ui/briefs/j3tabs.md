# @j3w1/ui 5.0.0-alpha.0 — J3Tabs brief

Theme 5.0.0-alpha.0 · Navigation > In the page

Import `J3Tabs` from `@j3w1/ui`.

The tablist is one tab stop: the active tab, else the first enabled one. Left, Right, Up and Down arrows move selection and focus together to the next or previous enabled tab, wrapping at either end; Home and End choose the first and last enabled tab. Disabled tabs are skipped; a disabled strip has no tab stop. Tab leaves the tablist. Focus follows the tab key through reordering and falls back cleanly when the focused tab disappears or becomes disabled.

A horizontal single-row tablist inside an embedded J3ScrollArea (named by label, else "Tabs"; its viewport adds no extra tab stop). Each tab is a native button with role tab and aria-selected true or false, emitting update:modelValue with the key and select with the raw item. Items accept strings, numbers or objects with label, value, disabled, icon (14 px J3Icon), platform (resolved from registered J3PlatformMark or brand-registered J3Icon) and count (written as 1,200 in every locale, in tabular 11 / 18 px v5 caption); the item slot replaces the icon and label while keeping live counts visible. Inactive tabs draw 12 / 18 px (rem sizes) in v5 muted on transparent; the active tab draws bold v5 heading on v5 canvas with a 2 px sliding v5 accent underline (140 ms ease-out, instant on first paint, resize and under reduced motion; SSR draws a static 2 px accent fallback before hydration). Hover lifts idle tabs to v5 text on v5 ghost-hover and active tabs to v5 hover (hover pointers only). Disabled tabs fade to 38 % with a 1 px v5 disabled border and not-allowed cursor. Keyboard focus draws the 1 px solid v5 focus ring 3 px inside the tab, never after a mouse press. Tabs never wrap: overflowing strips scroll sideways, keep the active tab in view with 24 px edge-fade clearance, and on coarse pointers span full width with a visible horizontal indicator and a static canvas edge fade. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3tabs.md) · [JSON contract](../contracts/j3tabs.json) · [Documentation](https://j3w1.github.io/theme/components/j3tabs/)
