# @j3w1/ui 5.7.0 — J3ApiTable brief

Theme 5.7.0 · Docs kit > Page content

Import `J3ApiTable` from `@j3w1/ui/docs`.

When rows overflow horizontally, the enclosing J3ScrollArea viewport is one tab stop (1 px solid v5 focus ring 3 px inside its edge) with arrow-key horizontal scrolling. Each row's name is a copyable inline J3Code chip (1 px solid v5 focus ring 2 px outside its edge; Enter or Space copies the name and announces "Copied" or "Copy failed"). Descriptions are plain text, so they add no other tab stop.

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Wraps an ARIA role="table" (named "<name> API" or "<name>" when contract is true) inside a horizontal J3ScrollArea. Desktop layouts use a 3-column subgrid (the name and type columns fit their content, the description takes the rest and at least 24ch) with one-device-pixel v5 header-separator column rules, zebra striping (v5 zebra on even rows), sticky copyable inline J3Code name chips (on canvas for odd rows and zebra for even rows), a v5 muted type/default column, and plain-text J3Prose descriptions in v5 rose; below 600 px the column header hides and each row stacks into a wrapping flex card with zero horizontal overflow. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3apitable.md) · [JSON contract](../contracts/j3apitable.json) · [Documentation](https://j3w1.github.io/theme/components/j3apitable/)
