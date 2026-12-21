# @j3w1/ui 5.0.0-alpha.0 — J3DocsSearch brief

Theme 5.0.0-alpha.0 · Docs kit > Navigation

Import `J3DocsSearch` from `@j3w1/ui/docs`.

Tab reaches the Search trigger button. Enter or Space opens J3CommandPalette and focuses its search combobox; ArrowUp, ArrowDown, Home, End and Enter choose a result, and Escape closes the palette and restores focus to the trigger. The trigger draws J3Button's 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only.

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Pairs a display: contents wrapper holding a 32 px secondary J3Button trigger (width min(220 px, 100 %), leading search icon, "Search" label and trailing quiet J3Kbd "Ctrl K" cap) with J3CommandPalette for searchable documentation entries. The trigger carries aria-label set to title (default "Search docs"), matching the palette dialog heading. open supports controlled v-model:open or uncontrolled internal state; select forwards the chosen entry while keeping the current page open until the caller navigates. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3docssearch.md) · [JSON contract](../contracts/j3docssearch.json) · [Documentation](https://j3w1.github.io/theme/components/j3docssearch/)
