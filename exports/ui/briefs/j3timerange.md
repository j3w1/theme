# @j3w1/ui 5.0.0-alpha.0 — J3TimeRange brief

Theme 5.0.0-alpha.0 · Finance > Markets

Import `J3TimeRange` from `@j3w1/ui`.

The group is one tab stop: the chosen period, else the first enabled period. ArrowLeft, ArrowRight, ArrowUp and ArrowDown move selection and focus together, wrapping at either end; Home and End choose the first and last enabled period. Disabled periods and disabled groups are skipped. Keyboard focus draws a 1 px solid v5 focus ring 1 px inside the period segment, never after a mouse press.

Compact segmented time-period radio group delegating to J3Segmented with standard finance defaults (1D, 7D, 1M, 3M, 6M, YTD, 1Y, All, Custom) or custom string, number, and option objects (supporting per-option disabled state, skipping sparse holes, and deduplicating options by value using the first-occurrence rule). Choosing Custom emits both update:modelValue and custom. Chosen period hover uses color.v5.on-hover and chosen press uses color.v5.on-press on both the sliding thumb and pre-thumb fallback; under forced-colors: active, enabled chosen periods force Highlight/HighlightText over hover, active, and selected states while disabled chosen periods render at full opacity in GrayText on Canvas with a 1 px GrayText border so disabled selection stays legible. Wraps into balanced rows on narrow widths and scrolls sideways on coarse pointers. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3timerange.md) · [JSON contract](../contracts/j3timerange.json) · [Documentation](https://j3w1.github.io/theme/components/j3timerange/)
