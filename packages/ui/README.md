# `@j3w1/ui`

Vue 3.5 + TypeScript component library for the j3w1 theme.

<!-- short-start:start -->
**I use the theme** · [Choose a release](https://github.com/j3w1/theme/releases) · [Consumer guide for 5.8.1](https://github.com/j3w1/theme/blob/v5.8.1/agents/consume.md)
New app or fresh redesign? Choose the current stable release first. Old locks describe the existing app. Small change? Keep its compatible pin. Read the guide at the chosen commit.
Start with the person's task. Black page and navigation, rose text, compact controls. Reserve tint for its named role.
Menu and navigation links use `J3Link` with `variant="navigation"` (no underline; `aria-current="page"` for the current page).
[Principles](https://github.com/j3w1/theme/blob/v5.8.1/spec/rules/principles.md) · [Page patterns](https://github.com/j3w1/theme/blob/v5.8.1/spec/rules/patterns.md) · [Chat](https://github.com/j3w1/theme/blob/v5.8.1/spec/rules/messaging.md) · [Components](https://github.com/j3w1/theme/blob/v5.8.1/exports/llms.txt)
Choose the screen pattern, then read the chosen briefs and contracts. Use the shipped kit. The guide covers Vue, one HTML file and host limits.
Before showing it, report the pin, check scope, pictures, keyboard path, recovery and deviations.
**I change the theme** · [Contributor instructions](https://github.com/j3w1/theme/blob/v5.8.1/AGENTS.md) · [Approved rules](https://github.com/j3w1/theme/blob/v5.8.1/spec/rules/README.md)
<!-- short-start:end -->

## Entry points

- `@j3w1/ui` — Peer dependency — `vue` (required).
- `@j3w1/ui/code` — Peer dependency — `shiki` (optional).
- `@j3w1/ui/documents` — Peer dependency — `pdfjs-dist` (optional).
- `@j3w1/ui/docs`
- `@j3w1/ui/docs/vitepress` — Peer dependency — `vitepress` (optional).
- `@j3w1/ui/docs/vitepress-config` — Peer dependency — `vitepress` (optional).
- `@j3w1/ui/docs/vitepress.css`
- `@j3w1/ui/styles.css`
- `@j3w1/ui/tokens.css`

## Import descriptions

- `@j3w1/ui` — core Vue 3.5 components, `J3Provider`, `useJ3Config` and the `J3w1UI` plugin (zero runtime dependencies, 60 KB gzip JS budget).
- `@j3w1/ui/styles.css` — layered token, base, and component styles.
- `@j3w1/ui/tokens.css` — design token custom properties only.
- `@j3w1/ui/code` — syntax highlighting with a plain-text fallback for `text`, unknown languages or installs without Shiki.
- `@j3w1/ui/documents` — `readPdfPages(source, { workerSrc })` reads a PDF's text with PDF.js into the pages `J3DocumentViewer` draws. The viewer itself is in `@j3w1/ui` and needs no PDF.js.
- `@j3w1/ui/docs` — the parts of a docs page, such as the example frame, API table, outline and search. It needs no VitePress.
- `@j3w1/ui/docs/vitepress` — the page frame of the theme's own docs site as a VitePress theme. It draws an app's Markdown pages from `themeConfig`: name, tabs, sidebar, search items, versions, edit link and repository. For pages of its own an app extends it, wraps its exported `Layout` and sets the `page` prop. Route hooks of the app belong in `enhanceApp`.
- `@j3w1/ui/docs/vitepress-config` — `defineDocsConfig(config)` for `.vitepress/config.mts`. Code blocks and notes become kit components, and the build writes each page's Markdown beside it and an `llms.txt`. Code is coloured only when the theme file also imports `@j3w1/ui/code`, which needs `shiki`.
- `@j3w1/ui/docs/vitepress.css` — the frame's styles. The theme imports them itself.

## Usage

```ts
import { createApp } from "vue";
import J3w1UI from "@j3w1/ui";
import "@j3w1/ui/styles.css";
import App from "./App.vue";

createApp(App).use(J3w1UI).mount("#app");
```

The plugin accepts a second argument for app-wide settings. A nested
`J3Provider` inherits settings it does not override. Icon names map to Vue
components. Pass an explicit time zone when server and client hosts differ.

```ts
app.use(J3w1UI, {
  locale: "es-PE",
  timeZone: "America/Lima",
  motion: "reduce",
  icons: { save: SaveIcon },
});
```

## Vue helpers

Call these in `setup`. Each one uses the behaviour the components already have.

| Helper | What it gives |
| --- | --- |
| `useToast()` | `ok`, `busy` and `error` add to `items`, which the app draws with `J3Toast`; each call returns its close function |
| `useConfirm()` | `await confirm({ title, danger })` resolves true or false through the one `J3ConfirmDialog` bound to `dialog` |
| `useClipboard({ fallback })` | `copy(text)` resolves whether it worked, announces the result and holds it in `state`; a failure selects the `fallback` text |
| `useHotkeys(list)` | registers `{ keys, label, run }` while mounted; `items` and `open` feed `J3ShortcutsDialog`, which "?" opens |
| `useScrollArea(target, { horizontal })` | `offset`, `size`, `total`, `atStart`, `atEnd`, `toTop` and `measure` for an element |
| `useBreakpoint(query)` | a ref that follows a media query |
| `useTokens()` | `token("color.v5.active")` reads the value from the loaded stylesheet; after mount in a server-rendered page |

`v-j3-tooltip="'Save'"` shows a `J3Tooltip` hint on an element without a wrapper. It also takes `{ text, shortcut, open }`.

```vue
<script setup lang="ts">
import { J3Button, J3ConfirmDialog, J3ShortcutsDialog, J3Toast, useConfirm, useHotkeys, useToast, vJ3Tooltip } from "@j3w1/ui";

const { items: toasts, ok } = useToast();
const { confirm, dialog } = useConfirm();
const { items: shortcuts, open } = useHotkeys([{ keys: "Ctrl+S", label: "Save", run: () => ok("Saved.") }]);

async function remove() {
  if (await confirm({ title: "Delete the draft?", confirm: "Delete draft", danger: true })) ok("Draft deleted.");
}
</script>

<template>
  <J3Button v-j3-tooltip="'Cannot be undone'" @click="remove">Delete</J3Button>
  <J3Toast v-for="toast in toasts" :key="toast.id" v-bind="toast.props" />
  <J3ConfirmDialog v-bind="dialog" />
  <J3ShortcutsDialog v-model:open="open" :items="shortcuts" />
</template>
```

## A docs site

Install VitePress 2 beside the kit, and Shiki for coloured code: `pnpm add -D vitepress@^2.0.0-alpha.21 shiki`. Two files give an app's Markdown pages the look of the theme's own docs:

```ts
// docs/.vitepress/config.mts
import { defineDocsConfig } from "@j3w1/ui/docs/vitepress-config";

export default defineDocsConfig({
  title: "Acme",
  lastUpdated: true,
  themeConfig: {
    brand: { name: "Acme / docs" },
    tabs: [{ id: "docs", label: "Docs", path: "/" }],
    sidebarGroups: [{ id: "guide", label: "Guide", items: [{ id: "start", label: "Start", href: "/guide/start.html" }] }],
    editLink: { pattern: "https://github.com/acme/ui/edit/main/docs/:path" },
  },
});
```

```ts
// docs/.vitepress/theme/index.ts
import "@j3w1/ui/code"; // Colours the code; needs shiki.
export { default } from "@j3w1/ui/docs/vitepress";
```

Previous and Next, the breadcrumbs and `llms.txt` follow the sidebar. Its links include the site's `base`. The outline
lists the page's `##` headings, and the sentence under the title is the page's `description`. The files of a code group
are drawn below each other, and `[!code ++]` marks in a code block are shown as written.

## Privacy mode storage

`usePrivacyMode()` keeps privacy state in memory by default and does not read or
write `sessionStorage` or `localStorage`, so apps that forbid browser storage
can import `J3Money`, `J3Table`, and other finance components without pulling in
storage access.

Existing apps upgrading from `@j3w1/ui` 5.8.1 — and any app that wants privacy
mode to persist across reloads under the `j3-privacy` key — must opt in once at
startup by supplying a storage backend with `setPrivacyStorage`:

```ts
import { setPrivacyStorage } from "@j3w1/ui";

setPrivacyStorage(() => window.sessionStorage);
```

Passing a getter (`() => window.sessionStorage`) is safe during SSR and in
restricted frames where reading `window.sessionStorage` throws `SecurityError`.
A direct `Storage`-compatible object (`{ getItem, setItem }`) is also accepted;
call `setPrivacyStorage(null)` to disable persistence and return to in-memory
state.

## Session privacy before hydration

When browser session privacy is active, set `data-j3-privacy="1"` on the
document element before first paint. Mark sensitive text and the elements that
own sensitive ARIA labels with `j3-private-until-hydrated`. The shared
stylesheet hides marked elements from display and the accessibility tree while
reserving their space. Set `data-j3-hydrated="1"` on each marked element when
the owning component has applied its resolved privacy state.

The CSS guard only affects display and accessibility. To mask `J3Money`
amounts in server-rendered markup, provide `J3_PRIVACY_KEY` with a
request-scoped `ref(true)` and use the same value for client hydration.
Sensitive fields outside `J3Money` amounts need their own masking, including
record details such as titles and references in `J3Reconcile`.
For generic fields, omit or replace sensitive text and ARIA labels during
server rendering and the initial client render using the same privacy state.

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

## Component documentation

`src/metadata/navigation.json` lists shipped components in sidebar order, the
most used first in each subgroup, with at most eight in a subgroup. The sidebar,
Previous and Next, search, `llms.txt` and the Markdown twins all follow it. Each
entry has a lowercase component ID including `j3`, a group and a route under
the site base. Register the typed API and keyboard and accessibility notes in
`scripts/lib/ui-metadata.mjs`. Add a complete Vue example in
`packages/ui/examples/<Name>.vue`. Generation rejects missing, duplicate or
unregistered navigation entries.

Shared lists have one block per batch so batches built in parallel never edit
the same lines. In `src/index.ts`, `src/styles/index.css`,
`src/metadata/focus.ts`, `scripts/lib/ui-metadata.mjs`,
`scripts/verify-clean-install.mjs`, the focus fixture and the component lists in
`tests/ui-docs.test.js` and `tests/ui-api.test.js`, C1 components go after the
`C1 components` comment and C2 components after the `C2 components` comment
(`C1 selectable roots` and `C2 selectable roots` for the selectable rules in
`index.css`). The focus fixture (`tests/browser/focus.ts`) has a block for its
imports and one for its boxes; the clean-install consumer in
`scripts/verify-clean-install.mjs` has a block in the global usage template,
one for its `import type` statements and one for its props checks.
`src/metadata/navigation.json` holds no comments and no blocks: put a new entry
at its place in its subgroup.

The catalogue lists public CSS variables referenced by the component's rules
in `src/styles/index.css`, including fallbacks. It gives the documentation URL
and the same route with its trailing slash replaced by `.md`. The corresponding
Markdown file lives in `exports/ui/components/<id>.md`. The portal serves these
routes when the component pages are built.

`exports/llms.txt` links to the Markdown files at the pinned theme tag.
`exports/llms-full.txt` joins them in navigation order. Run `pnpm run generate`
and `pnpm run check` from the repository root. The root test suite runs
`vue-tsc` on the published Vue examples against the package source.

For a shorter handoff, use `exports/ui/briefs/<id>.md`. Its matching
`exports/ui/contracts/<id>.json` contains one catalogue record and the package
and theme versions. Generation validates each record against
`schemas/ui-contract.mjs` and publishes `schemas/json/ui-contract.schema.json`.
Edit the shared reuse rules in `scripts/lib/ui-rules.mjs` and regenerate to
update both agent guides, the compact reference and the llms index.
Avoid editing `AGENTS.md` or `agents/consume.md` during generation because an edit between the final hash check and rename can be overwritten.
On platforms without `O_NOFOLLOW`, the generator checks the path with `lstat` before and after reading through a regular-file handle.

## Agent skill

The package includes `skills/j3w1-ui/SKILL.md`. Its copy matches the file at
the same path in the repository root. Run `pnpm run generate` to update both
copies from the shared UI rules and navigation. The pack and clean-install
checks verify the packaged skill against the repository copy.

## Third-party artwork attribution

The Android robot mark shipped in `J3PlatformMark` is adapted from work created
and shared by Google and used according to terms described in the
[Creative Commons Attribution 3.0 licence](https://creativecommons.org/licenses/by/3.0/)
(Google, CC BY 3.0, adapted). Preserve this credit when redistributing the
artwork.
