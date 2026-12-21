# @j3w1/ui 5.0.0-alpha.0 — J3FilterBar brief

Theme 5.0.0-alpha.0 · Data display > Tables

Import `J3FilterBar` from `@j3w1/ui`.

Tab moves from the J3SearchField input (and its clear × when a query is present) to the active J3Tabs quick-filter tab (arrow keys, Home and End move between enabled tabs), any controls in the default and actions slots, and the tertiary Clear button. Activating Clear resets the query to an empty string, resets active to the first filter key, and emits clear.

Combines a J3SearchField (labelled by label, default "Search", with optional result count), an optional J3Tabs quick-filter strip named "Quick filters" when filters is non-empty, default and actions slots for caller controls, and a tertiary Clear J3Button in a wrapping flex row with v5 gap spacing. Query and active filter models stay independent so filtering by text and choosing a quick filter work together without resetting each other until Clear is activated. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3filterbar.md) · [JSON contract](../contracts/j3filterbar.json) · [Documentation](https://j3w1.github.io/theme/components/j3filterbar/)
