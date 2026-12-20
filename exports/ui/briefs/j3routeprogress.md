# @j3w1/ui 5.0.0-alpha.0 — J3RouteProgress brief

Theme 4.0.0 · Feedback > Progress

Import `J3RouteProgress` from `@j3w1/ui`.

The progress bar adds no tab stop and takes no pointer events.

Draws a 2 px line in color.v5.accent pinned at top 40 px under the app bar (or inline at bottom 0 of a positioned host) with zero layout shift, exposed as role progressbar with aria-label (default "Page loading"), aria-valuemin 0 and aria-valuemax 100; while idle it sets aria-hidden true and omits aria-valuenow. Starting via loading or state "loading" trickles from 14 % toward 90 % every 180 ms (or holds explicit progress) and sets aria-busy true on main[data-page] when not inline. Finishing fills to 100 %, clears aria-busy, announces "Loaded" in a polite live region, and fades in place over 200 ms; state "error" turns the fill color.v5.danger, clears aria-busy, announces "Navigation failed", and fades in place. Under prefers-reduced-motion or a provider with motion reduce, trickle stops at a static 48 % and transitions disable. All timers and aria-busy clean up on unmount and no timers start on the server. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3routeprogress.md) · [JSON contract](../contracts/j3routeprogress.json) · [Documentation](https://j3w1.github.io/theme/components/j3routeprogress/)
