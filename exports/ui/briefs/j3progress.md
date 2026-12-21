# @j3w1/ui 5.0.0-alpha.0 — J3Progress brief

Theme 5.0.0-alpha.0 · Feedback > Progress

Import `J3Progress` from `@j3w1/ui`.

The progress bar adds no tab stop. When items includes a failed entry, its Retry J3Button is one tab stop and activates with Enter or Space.

Renders a native progressbar role with aria-label (label, else caption, else "Progress"), aria-valuemin 0 and aria-valuemax (normalized positive max defaulting to 100, or item count when items are given). When a finite value or items array (including an empty array as 0/0) is provided, aria-valuenow reports the clamped value and the 3 px pill fill in color.v5.accent on color.v5.track clamps to 0–100 % with tabular readout text; without value or items, it runs an indeterminate 30 % bar sliding over v5.motion-progress-slide (1.1 s) and exposes loadingText (default "Loading") via aria-valuetext and the visible readout. Under prefers-reduced-motion or a provider with motion reduce, the indeterminate bar stops centred and determinate transitions stop. caption switches to a 416 px grid with a 12 / 18 px heading row and 12 / 16 px tabular readout (aria-hidden so screen readers read the progressbar values once). Passing items renders per-item status rows with a Retry J3Button on failed items that emits retry(item), or the #item slot. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3progress.md) · [JSON contract](../contracts/j3progress.json) · [Documentation](https://j3w1.github.io/theme/components/j3progress/)
