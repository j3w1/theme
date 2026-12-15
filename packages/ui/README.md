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
