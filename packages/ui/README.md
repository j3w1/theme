# `@j3w1/ui`

Vue 3.5 + TypeScript component library for the j3w1 theme.

## Entry points

- `@j3w1/ui` — core Vue 3.5 components, `J3Provider`, `useJ3Config`, and the `J3w1UI` plugin (zero runtime dependencies; 60 KB gzip JS budget).
- `@j3w1/ui/styles.css` — layered token, base, and component styles.
- `@j3w1/ui/tokens.css` — design token custom properties only.
- `@j3w1/ui/code` — optional syntax-highlighting subpath backed by the optional `shiki` peer dependency, with plain-text fallback for `"text"`, unknown languages, or installs without Shiki.

## Usage

```ts
import { createApp } from "vue";
import J3w1UI from "@j3w1/ui";
import "@j3w1/ui/styles.css";
import App from "./App.vue";

createApp(App).use(J3w1UI).mount("#app");
```

## Public API metadata

Add a typed record in `src/metadata/` when adding a public component. Share
its declared Vue API types and use the same defaults in the runtime and
the record. Register the record in
`scripts/lib/ui-metadata.mjs` from the repository root.

Run `pnpm run generate` to refresh the Markdown API tables in
`exports/ui/api.md` and the catalogue in `exports/ui/components.json`. The catalogue gives
documentation generators the component name, package import, props, slots,
events, and exposed methods. Prop defaults are literal values when provided.
An inherited prop carries a fallback for use when there is no enclosing
provider. Payload and method parameter lists follow declaration order.

Both outputs identify the UI package and its version from `packages/ui/package.json`.
In the catalogue, `package.version` identifies the UI release and the top-level
`version` identifies the theme specification.
