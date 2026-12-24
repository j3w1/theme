# @j3w1/ui 5.0.0-alpha.0 — J3Provider brief

Theme 5.0.0-alpha.0 · Layout > Page

Import `J3Provider` from `@j3w1/ui`.

The wrapper adds no tab stop. Its children keep their own keyboard behavior.

Set locale to the language of the content. Use reduced motion when needed. Omitted timeZone and icons inherit from the enclosing provider or app. Set the app selection default with `app.use(J3w1UI, { selectable: true })`. Use the provider for a subtree, v-j3-selectable for one element and useSelectable() for custom content. The plugin also registers v-j3-scroll, the J3ScrollArea bar on an element that scrolls itself, and v-j3-tooltip, the J3Tooltip hint on an element without a wrapper. Editable fields remain selectable. In development, Vue skips its hydration attribute check on an element that uses v-j3-selectable, so check that element's server and client attributes yourself.

[Example and API](../components/j3provider.md) · [JSON contract](../contracts/j3provider.json) · [Documentation](https://j3w1.github.io/theme/components/j3provider/)
