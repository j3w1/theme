# @j3w1/ui 5.0.0-alpha.0 — J3Terminal brief

Theme 5.0.0-alpha.0 · Developer tools > Runtime

Import `J3Terminal` from `@j3w1/ui`.

Scrolls inside J3ScrollArea: when lines overflow height (default 240 px), the viewport is one tab stop and arrow keys, Page Up, Page Down, Home, End and Space scroll it natively. Transcript lines add no tab stops of their own.

Renders a read-only command session transcript inside J3ScrollArea on v5 canvas with a 1 px v5 track frame, 10 / 12 px padding, 12 px content end gutter and tabular 12 / 18 px mono lines (D-061 rem products). Supports plain strings, structured shell prompts (user, path, branch, $ sigil and command), inline ANSI and session tones drawn directly from approved v5 colour roles (no Shiki), determinate inline progress bars (120 x 6 px), blank spacer lines, 7 ch severity level columns with an 8 px end margin, and an optional trailing block cursor (hidden from assistive technology). When running is provided, draws a 3 px indeterminate progressbar inside the bottom edge with role progressbar and aria-label set to running; under prefers-reduced-motion or a provider with motion reduce, the bar becomes a static 100 % bar at 60 % opacity. The scrolling region is named by label (default "Terminal"). Selection follows the provider and defaults to on for content.

[Example and API](../components/j3terminal.md) · [JSON contract](../contracts/j3terminal.json) · [Documentation](https://j3w1.github.io/theme/components/j3terminal/)
