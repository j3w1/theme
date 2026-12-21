# @j3w1/ui 5.0.0-alpha.0 — J3RouteProgress brief

Theme 5.0.0-alpha.0 · Feedback > Progress

Import `J3RouteProgress` from `@j3w1/ui`.

The progress bar adds no tab stop and takes no pointer events.

Draws a 2 px line in color.v5.accent pinned at top 40 px under the app bar (or inline at bottom 0 of a positioned host) with zero layout shift. The inner bar exposes role progressbar with aria-label (default "Page loading"), aria-valuemin 0 and aria-valuemax 100, setting aria-hidden true on the bar alone and omitting aria-valuenow while idle; a sibling role status polite live region stays outside the progressbar and remains exposed to assistive technology in every phase. Starting via loading, state "loading" or positive progress trickles from 14 % to 90 % every 180 ms (or holds explicit progress) and acquires reference-counted aria-busy true on the containing main or main[data-page] when not inline only if the host has not already set aria-busy, releasing only its own mark. Finishing fills to 100 %, releases aria-busy, announces "Loaded" in the live region, and fades in place over 200 ms; state "error" turns the fill color.v5.danger through the fade, releases aria-busy, and announces "Navigation failed". Under prefers-reduced-motion or a provider with motion reduce (including mid-route changes), trickle stops at a static 48 % and transitions disable. All timers, media listeners and aria-busy clean up on unmount and no timers start on the server. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3routeprogress.md) · [JSON contract](../contracts/j3routeprogress.json) · [Documentation](https://j3w1.github.io/theme/components/j3routeprogress/)
