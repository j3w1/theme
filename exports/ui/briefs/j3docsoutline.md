# @j3w1/ui 5.0.0-alpha.0 — J3DocsOutline brief

Theme 5.0.0-alpha.0 · Docs kit > Navigation

Import `J3DocsOutline` from `@j3w1/ui/docs`.

Tab moves across the section links in document order. Enter follows the section anchor and emits navigate with the section id. Each link draws a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only.

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Wraps a named <nav aria-label="On this page"> inside J3ScrollArea (label "Section navigation") with an "On this page" heading (11 px caption in v5 rose), a left-bordered section list (1 px v5 line), an optional finite-geometry active-section marker bar (2 px v5 active red, still under reduced motion), and an optional extra slot separated by a 1 px v5 line. Section links are plain v5 rose text that fills the 24 px row, never underlined, and turn v5 heading white when active, hovered or pressed. The active link carries data-active="true" and aria-current="location"; under forced colours it has no colour of its own, so pass marker to show the active section there too. Every id links to a "#" anchor on the page; an id that is empty or holds a control character, or a javascript:, data: or vbscript: prefix, renders without a link. Under forced colours the marker uses Highlight. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3docsoutline.md) · [JSON contract](../contracts/j3docsoutline.json) · [Documentation](https://j3w1.github.io/theme/components/j3docsoutline/)
