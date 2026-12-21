# @j3w1/ui 5.0.0-alpha.0 — J3PriceChart brief

Theme 5.0.0-alpha.0 · Finance > Markets

Import `J3PriceChart` from `@j3w1/ui`.

Tab moves through the View as table / View as chart J3Button toggle (1 px focus ring offset 2 px outward), the interactive price chart slider (role slider; ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End scrub observations with a 1 px focus ring offset 2 px outward; in candlestick mode Enter or Space emits select for the focused candle), and the embedded J3TimeRange radio group in area mode (1 px inset focus ring). Pressing Escape during a pointer drag cancels the scrub and restores the prior index. In the error state, the J3ErrorState Retry button is reachable by Tab.

Framed portfolio and market price chart card on v5 canvas with a 1 px v5 control border, container-type inline-size, and zero blue series tokens (decision 314). Supports area mode (green color.v5.money-in above the dashed color.v5.structure baseline and red color.v5.money-out below it, soft area fade, right-side tabular axis ticks over color.v5.data-rule gridlines, hover and pointer-drag crosshair with live J3Money header and change pill, plus embedded J3TimeRange) and candlestick mode (OHLC range candles with Higher close / Lower close legend, interactive slider, and tooltip). View as table shows a semantic HTML table. Candlestick prices display four decimal places. Respects usePrivacyMode masking across the live J3Money header, change pill, axis ticks, slider aria-valuetext, candlestick canvas, and table values. Uses O(n) range calculation, skips sparse holes and non-finite points, resets transient hover and drag state on series/mode/range/currency changes, renders the centred finance empty state when fewer than two finite points are present, delegates loading to J3Skeleton with aria-busy, and delegates error to J3ErrorState forwarding retry. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3pricechart.md) · [JSON contract](../contracts/j3pricechart.json) · [Documentation](https://j3w1.github.io/theme/components/j3pricechart/)
