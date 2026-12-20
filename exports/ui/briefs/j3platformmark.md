# @j3w1/ui 5.0.0-alpha.0 — J3PlatformMark brief

Theme 5.0.0-alpha.0 · Text and content > Icons and marks

Import `J3PlatformMark` from `@j3w1/ui`.

The platform mark adds no tab stop.

Identifies a source platform or payment brand while preserving its approved brand colour. Pair the mark with a visible text name when several platforms share one list. Renders a 16 px square inline-grid (customisable via size) with isolation isolate, role img, and aria-label set to the non-empty caller aria-label or the platform/name prop (or aria-hidden true when unnamed and no caller aria-label or aria-labelledby is supplied). App-registered marks added via registerMarks({ name: { svg, color } }) validate complete well-formed SVG markup, inject the SVG namespace on the root element when absent, and render as centred contain CSS masks isolated from surrounding text tone; aliwangwang is pre-registered in color.v5.aliwangwang. Built-in brand marks render inline SVG with SSR-safe gradient and mask IDs scoped by mark key and useId(); when multiple independent Vue apps render the same mark into one document, configure a distinct app.config.idPrefix per app root. With brand true (default), built-in and registered marks render in their real brand colours; with brand false, marks switch to currentColor (monochrome variants where provided) while black-and-white marks (tiktok, apple, x, github, ios, apple-pay) stay white and j3w1 retains its active-red dots. Unknown or missing marks fall back to J3Icon grid. Artwork provenance, versions, licences and the Android CC BY 3.0 attribution are recorded in docs/brand-sources.md and packages/ui/README.md. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3platformmark.md) · [JSON contract](../contracts/j3platformmark.json) · [Documentation](https://j3w1.github.io/theme/components/j3platformmark/)
