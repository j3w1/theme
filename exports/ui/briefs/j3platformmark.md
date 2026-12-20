# @j3w1/ui 5.0.0-alpha.0 — J3PlatformMark brief

Theme 4.0.0 · Text and content > Icons and marks

Import `J3PlatformMark` from `@j3w1/ui`.

The platform mark adds no tab stop.

Identifies a source platform or payment brand while preserving its approved brand colour. Pair the mark with a visible text name when several platforms share one list. Renders a 16 px square inline-grid (customisable via size) with isolation isolate, role img, and aria-label set to the platform or name prop (or aria-hidden true when unnamed and no caller aria-label or aria-labelledby is supplied). App-registered marks added via registerMarks({ name: { svg, color } }) validate complete SVG markup, inject the SVG namespace when absent, and render as centred contain CSS masks isolated from surrounding text tone; aliwangwang is pre-registered in its brand blue. Built-in brand marks render inline SVG with SSR-safe scoped gradient and mask IDs from useId(). With brand true (default), built-in and registered marks render in their real brand colours; with brand false, marks switch to currentColor (monochrome variants where provided) while black-and-white marks (tiktok, apple, x, github, ios, apple-pay) stay white and j3w1 retains its active-red dots. Unknown or missing marks fall back to J3Icon grid. Artwork provenance, versions, licences and the Android CC BY 3.0 attribution are recorded in docs/brand-sources.md. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3platformmark.md) · [JSON contract](../contracts/j3platformmark.json) · [Documentation](https://j3w1.github.io/theme/components/j3platformmark/)
