# @j3w1/ui 5.0.0-alpha.0 — J3LogViewer brief

Theme 5.0.0-alpha.0 · Developer tools > Runtime

Import `J3LogViewer` from `@j3w1/ui`.

Tab moves from the filter J3SearchField (and its clear × while a query is present) to the Follow tail J3Switch, then to the virtualized J3VirtualList viewport when rows overflow height (default 240 px). Inside the viewport, arrow keys, Page Up, Page Down, Home, End and Space scroll natively.

Combines a J3SearchField filter bar and a Follow tail J3Switch above a virtualized J3VirtualList window named "Log" on v5 canvas in a 1 px v5 line frame. Each 26 px tabular-nums line renders its 1-based index in v5 muted, its 5 ch bold severity badge (WARN, ERR, OK, INFO) in approved v5 semantic roles, and message text with J3Match highlighting (or custom #line slot content). Turning Follow tail off or scrolling upward pauses tailing and preserves the current reading position without snapping back. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3logviewer.md) · [JSON contract](../contracts/j3logviewer.json) · [Documentation](https://j3w1.github.io/theme/components/j3logviewer/)
