# Consuming j3w1/theme (for agents and integrators)

For people and agents who apply the theme to another project; contributors
to this repository read `AGENTS.md`. You are consuming **design data and
optional official implementations**. The consumer project's own instructions
(its `AGENTS.md`, `CLAUDE.md`, security, architecture and operational rules)
always win over anything in this repository.

<!-- ui-rules:start -->
## @j3w1/ui 5.8.1 reuse rules

**I use the theme** · [Choose a release](https://github.com/j3w1/theme/releases) · [Consumer guide for 5.8.1](https://github.com/j3w1/theme/blob/v5.8.1/agents/consume.md)
New app or fresh redesign? Choose the current stable release first. Old locks describe the existing app. Small change? Keep its compatible pin. Read the guide at the chosen commit.
Start with the person's task. Black page and navigation, rose text, compact controls. Reserve tint for its named role.
Menu and navigation links use `J3Link` with `variant="navigation"` (no underline; `aria-current="page"` for the current page).
[Principles](https://github.com/j3w1/theme/blob/v5.8.1/spec/rules/principles.md) · [Page patterns](https://github.com/j3w1/theme/blob/v5.8.1/spec/rules/patterns.md) · [Chat](https://github.com/j3w1/theme/blob/v5.8.1/spec/rules/messaging.md) · [Components](https://github.com/j3w1/theme/blob/v5.8.1/exports/llms.txt)
Choose the screen pattern, then read the chosen briefs and contracts. Use the shipped kit. The guide covers Vue, one HTML file and host limits.
Before showing it, report the pin, check scope, pictures, keyboard path, recovery and deviations.
**I change the theme** · [Contributor instructions](https://github.com/j3w1/theme/blob/v5.8.1/AGENTS.md) · [Approved rules](https://github.com/j3w1/theme/blob/v5.8.1/spec/rules/README.md)

Reuse shipped components, layouts, sidebars and tokens as they are. Extend only through props, slots, tokens and scoped styles. Do not restyle a core component. Fonts live in `fonts/`. Run `j3w1-ui check` before finishing consumer work.

Read the shipped component briefs in `exports/ui/briefs/` ([pinned release](https://github.com/j3w1/theme/tree/v5.8.1/exports/ui/briefs)) and their matching JSON contracts in `exports/ui/contracts/` ([pinned release](https://github.com/j3w1/theme/tree/v5.8.1/exports/ui/contracts)).
<!-- ui-rules:end -->

## 0. Choose and resolve the release first

Choose the release before reading rules, picking components or installing packages:

1. **Classify the job first.** Honour explicit required versions and project constraints. If a project requires an old implementation while the request asks for current work, raise the conflict with the coordinator before coding. A deployed `theme.lock.json` describes the *existing* app; by itself it is not a mandate to keep an old major for a fresh redesign.
2. **New work and fresh redesigns:** open [published GitHub releases](https://github.com/j3w1/theme/releases) and select the highest published stable semantic version (excluding drafts and prereleases). Resolve its tag (`vX.Y.Z`) to the full 40-character commit SHA, following any annotated tag to its commit:

   ```sh
   GET https://api.github.com/repos/j3w1/theme/git/ref/tags/<tag>   # follow tag object to commit SHA
   git ls-remote --tags https://github.com/j3w1/theme "refs/tags/<tag>" "refs/tags/<tag>^{}"
   ```

   Use that resolved commit SHA as `<rev>` for every file you fetch (`theme.json`, `agents/consume.md`, `spec/rules/`, `exports/`, and `exports/digests.json`). **Never use `release.commit` inside a tagged `theme.json`** — a file cannot name the commit that contains it, so at a release tag `release.commit` names the *previous* release. Cross-check `theme.json.version`, the `@j3w1/ui` package version, and the release asset digest in `release.json`. If a publication is incomplete or mismatched, report it; never silently fall back.
3. **Small change in an existing app:** keep its compatible exact pin. Verify the existing lock/package pin and note any newer release separately; do not perform an unrequested major upgrade. For an old app (such as v3/v4) under maintenance, bound the change and surface the migration need (see `docs/release-notes/v5.0.0.md` and `CHANGELOG.md`).
4. **Offline:** use only a locally evidenced pin and state **"currency unconfirmed"**. If current-release proof is required, withhold that claim until access is restored. (A stale checkout's Git object store can still hold a newer tag even when its checked-out branch is old.)

`<rev>` is always a release tag resolved to its full 40-character commit SHA — never `main`, a branch name or `"latest"`. Mixing revisions breaks the contract.

## Text colour rule

Rose is the default text colour. Near-white is a signal, not a text colour. All text and icons MUST use a rose role unless listed here.
`color.v5.heading` (#f4eeee) is allowed only for:

1. page, section and dialog titles
2. the current, selected or active item
3. an item while it is hovered or pressed
4. text on a filled surface where no rose role reaches 4.5:1 contrast

It MUST NOT be used for body text, labels, links, inactive navigation or tabs, parent folders in a path, table cells, metadata, or icons at rest. If unsure, use `color.v5.text`.
Check before finishing: look at the screen with nothing hovered. Every near-white element must be a title, a current or selected item, or a contrast exception. Change everything else to rose.

Other colour roles defined by [`colour.text-roles`](../spec/rules/colour.md) and [`spec/foundations.md`](../spec/foundations.md) apply to their named jobs: links (`color.v5.link`), labels beside text (`color.v5.violet`, `color.v5.sky`, `color.v5.link`), status (`color.v5.status-*`), and code syntax tokens. Keep body text at >=7:1 contrast, other text at >=4.5:1, and state boundaries at >=3:1 (`colour.contrast` in [`spec/rules/colour.md`](../spec/rules/colour.md)); report any spec contradiction instead of improvising.

### Labels beside text

A label that readers must find beside text is bold and at least 40 away from
that text in CIE76 colour distance (ΔE in Lab). With `color.v5.text`, use
`color.v5.violet`, `color.v5.sky` or `color.v5.link`. A separate heading is
another way to make the label easy to find. Reserve white for headings and
keep rose tones for quiet details such as times and file sizes. Inline
labels also need 4.5:1 contrast on their actual background.

## UX patterns and no-build route

Choose the screen pattern for the person's primary task before browsing the 153-component catalogue. Keep the existing rule files under `spec/rules/` authoritative:

- **Principles, shell and screen patterns:** [Principles](../spec/rules/principles.md) (`intro.principles`, `intro.reference-screen` J3Multiselect benchmark, `intro.extend-dont-modify`), [Page patterns](../spec/rules/patterns.md) (`pattern.states`, `pattern.page-integrity`, `pattern.settings`, `pattern.phone`, `pattern.dashboards`), [Shell and navigation](../spec/rules/shell-navigation.md) (`J3Provider`, `J3Page`, `J3AppBar`, `J3SidebarNav`, `J3Splitter`), [Colour](../spec/rules/colour.md) (black canvas/bars/sidebars; reserve wine tint for its named role), [Lines, density and focus](../spec/rules/lines-density-focus.md) (24 px usual controls, >=8 px between separate actions), and [Motion and phones](../spec/rules/motion-mobile.md) (412 px cover and 768 px open Fold widths).
- **Chat and messaging:** read [Messaging](../spec/rules/messaging.md) (`msg.structure`, `msg.bubble`, `msg.composer`) and the [chat example](../site/.vitepress/theme/pages/chat.vue) (rendered at `/chat/`). Assemble conversations from `J3ChatRow`, `J3MessageList`, `J3MessageBubble` and `J3Composer` (grouped bubbles, Inter for messages, Hack for chrome/code, per-chat draft, unread and IME handling). Do not substitute generic record cards or stack persistent `J3Alert` warnings above the conversation (see [J3Alert](../exports/ui/components/j3alert.md)).
- **Forms, actions and recovery:** [Forms](../spec/rules/forms.md), [Actions](../spec/rules/actions.md) (concrete verbs, one primary per group, busy width), [J3ConfirmDialog brief](../exports/ui/briefs/j3confirmdialog.md) (safe action first, name consequence), and the [forms example](../site/.vitepress/theme/pages/forms.vue) (`/forms/`). Retain entered values on error: focus the invalid field on validation failure, and focus Retry after a failed request.
- **Tables and filters:** [Tables and feedback](../spec/rules/data-feedback.md) (`table.lines`, `table.columns`), `J3Table`, `J3DataTable`, `J3SearchField`, `J3FilterBar`, and the [tables and filters example](../site/.vitepress/theme/pages/tables-and-filters.vue) (`/tables-and-filters/`). Distinguish empty data from zero filter matches and keep a visible clear path.
- **Dashboards and main pages:** read `pattern.dashboards` in [Page patterns](../spec/rules/patterns.md) and start from the copyable [dashboard example](../site/.vitepress/theme/components/DashboardExample.vue) (rendered at `/dashboards/`). Compose from `J3Page`, `J3PageHeader`, `J3Grid`, `J3Stat`, `J3Sparkline`, `J3Card`, `J3Toolbar`, `J3FilterBar`, `J3Chart` and `J3Table`: state one job and order by it; never repeat a number or control across headers; keep at most one search; align headings, cards, tables and filters on a shared `J3Grid`; use `J3Sparkline` only from real history and keep one anatomy per item kind; put section title, views and filter on one row with extra filters on demand; use one icon size and show counts only where action is needed; reserve colour for meaning with no decorative icon boxes, gradients or extra borders; state measure, unit and period on every chart; and adapt (not shrink) for desktop, tablet, 768 px (Fold 7 open) and 412 px (Fold 7 closed) with zero horizontal overflow.
- **Maps, graphs and charts:** [Charts and graphs](../spec/rules/data-feedback.md) (`chart.style`, `chart.graph`), `J3Graph` (directed relationships, selected entity, inspectable list alternative), `J3Chart` (values and table alternative), and the [dashboards examples](../site/.vitepress/theme/pages/dashboards.vue) (`/dashboards/`).
- **Single HTML file (no build step):** copy mode was removed in 5.0; use pinned ES modules with an import map and a render function (exact versions generated from the current release):

<!-- no-build:start -->
```html
<link rel="stylesheet" href="https://unpkg.com/@j3w1/ui@5.8.1/dist/styles.css">
<script type="importmap">
{ "imports": { "vue": "https://unpkg.com/vue@3.5.48/dist/vue.esm-browser.prod.js" } }
</script>
<div id="app"></div>
<script type="module">
import { createApp, ref, h } from 'vue'
import J3w1UI, { J3Button } from 'https://unpkg.com/@j3w1/ui@5.8.1/dist/index.js'

createApp({
  setup() {
    const saved = ref(false)
    return () => h(J3Button, { variant: 'primary', onClick: () => saved.value = true },
      () => saved.value ? 'Saved' : 'Save changes')
  }
}).use(J3w1UI).mount('#app')
</script>
```
<!-- no-build:end -->

  If the target host blocks remote ES modules, use an approved self-contained export of the pinned kit where supported, or report the host boundary explicitly (never claim Vue behaviour from a static HTML imitation).

## Official web implementations

For compatible Vue 3.5 web apps, use `@j3w1/ui` at an exact pinned version
(copy mode was removed in 5.0):

1. At your pinned revision, read `exports/ui/components.json` and the briefs in
   `exports/ui/briefs/`.
2. Install and wire `@j3w1/ui` at an exact pinned version and commit the lockfile:
   - **From npm (starting with `5.0.0`):** install the exact pinned package (each GitHub release also
     carries the same `.tgz` and its digest in `release.json`), then preview and
     apply Vite or Nuxt wiring (`package.json` exact npm pin, `@j3w1/ui/styles.css` import,
     and the `AGENTS.md` reuse-rules marker block):

     ```sh
     pnpm add --save-exact @j3w1/ui@<version>
     pnpm exec j3w1-ui init          # dry run (no files written)
     pnpm exec j3w1-ui init --apply  # write changes idempotently
     ```

   - **While npm does not have the version yet:** take the `.tgz` from its GitHub
     release, or build and pack `@j3w1/ui` locally
     (`pnpm --filter @j3w1/ui build && pnpm run ui:pack`), then either:
     - serve the `.tgz` from a local npm registry (`@j3w1:registry=...`),
       install the exact version, and run `init`:

       ```sh
       pnpm add --save-exact @j3w1/ui@<version>
       pnpm exec j3w1-ui init          # dry run (no files written)
       pnpm exec j3w1-ui init --apply  # write changes idempotently
       ```

     - or install the `.tgz` directly (`pnpm add file:.../j3w1-ui-<version>.tgz`)
       and import `@j3w1/ui/styles.css` once in your app entry (do not run
       `pnpm exec j3w1-ui init --apply` against a `file:` dependency, because
       `init` always pins the exact npm registry version).
3. Check consumer code for native controls, off-palette colours, core style
   copies and hard-coded durations before finishing:

   ```sh
   pnpm exec j3w1-ui check
   ```

Web fonts and user-level font installers stay separate (`fonts/`). Native hosts
keep the mapping, lock and deviation workflow below.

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

- `@j3w1/ui` — core components and plugin for Vue 3.5.
- `@j3w1/ui/code` — syntax highlighting with a plain-text fallback for `text`, unknown languages or installs without Shiki.
- `@j3w1/ui/documents` — `readPdfPages(source, { workerSrc })` reads a PDF's text with PDF.js into the pages `J3DocumentViewer` draws. The viewer itself is in `@j3w1/ui` and needs no PDF.js.
- `@j3w1/ui/docs` — the parts of a docs page, such as the example frame, API table, outline and search. It needs no VitePress.
- `@j3w1/ui/docs/vitepress` — the page frame of the theme's own docs site as a VitePress theme. It draws an app's Markdown pages from `themeConfig`: name, tabs, sidebar, search items, versions, edit link and repository. For pages of its own an app extends it, wraps its exported `Layout` and sets the `page` prop. Route hooks of the app belong in `enhanceApp`.
- `@j3w1/ui/docs/vitepress-config` — `defineDocsConfig(config)` for `.vitepress/config.mts`. Code blocks and notes become kit components, and the build writes each page's Markdown beside it and an `llms.txt`. Code is coloured only when the theme file also imports `@j3w1/ui/code`, which needs `shiki`.
- `@j3w1/ui/docs/vitepress.css` — the frame's styles. The theme imports them itself.
- `@j3w1/ui/styles.css` — layered tokens, base styles and component styles.
- `@j3w1/ui/tokens.css` — token custom properties only.

## 1. Read the manifest

```
https://raw.githubusercontent.com/j3w1/theme/<rev>/theme.json
```

Use the `<rev>` commit SHA resolved in step 0 (never `release.commit` from inside the file). Take `version`, `profiles`, `exports.canonicalForAgents` and `exports.digests`.

## 2. Read this document at the same revision

```
https://raw.githubusercontent.com/j3w1/theme/<rev>/agents/consume.md
```

If your copy came from a different revision, fetch it again.

## 3. Pick a profile

<!-- eligibility:start -->
Use the pinned approved default profile. Pending roles in that profile use-and-report their decision IDs; this does not approve them. Proposed profiles are preview-only and blocked for delivery. Deprecated roles are blocked for new approved-profile mappings. Consume roles within their documented scope, never primitives. Release numbering does not approve profiles or tokens.
<!-- eligibility:end -->

The policy block above is generated. Each resolved token lists its pending
decision IDs, alias dependencies included, in `eligibility.decisionIds`; report
them with any real deviations. Using an authorized pending value is a
disclosure, not an invented substitution. A blocked action implies no
replacement, and a profile preview does not authorize delivered work.

## 4. Read only what you need, in this order

```
https://raw.githubusercontent.com/j3w1/theme/<rev>/exports/theme.compact.md
https://raw.githubusercontent.com/j3w1/theme/<rev>/exports/ui/contracts/<id>.json    one per component you implement
https://raw.githubusercontent.com/j3w1/theme/<rev>/exports/ui/briefs/<id>.md         the same component in short prose
https://raw.githubusercontent.com/j3w1/theme/<rev>/exports/tokens.resolved.json      the value of every token
https://raw.githubusercontent.com/j3w1/theme/<rev>/exports/digests.json              to record what you used
```

`exports/ui/components.json` lists the component ids, and `spec/rules/README.md`
the approved rules. A release before 5.0.0 has `exports/components/<id>.json`
instead.

Optional: `exports/theme.full.md` for the whole specification except the components (`exports/ui/briefs/` and `exports/ui/contracts/`) and the rules (`spec/rules/`);
`exports/tokens.css` for a ready-made custom-property sheet. The website
`https://j3w1.github.io/theme/` is for visual confirmation only, never a source
of values; screenshots never override tokens.

## 5. Inspect the target before changing anything

1. Name the integration kind: `css-vars`, `vuetify`, `tailwind`,
   `jetbrains-icls`, `gtk-css`, `terminal-16` or `other`.
2. List which specified surfaces the target can and cannot express natively
   (for example, no read-only field style, or a sixteen-colour terminal that
   cannot show hover). Each one it cannot express becomes a documented
   deviation in step 7, never an invented approximation.

## 6. Implement the mapping

- Map roles to the target's native keys, using only resolved token values.
- Do not restyle anything the requester did not name.
- Do not change behaviour, markup semantics, focus order or keyboard handling,
  except where a component's contract (`keyboard`, `accessibility`) requires it and the
  host allows it.
- Keep host accessibility at least as strong as before: never remove a focus
  indicator, never lower a contrast ratio the host already met, never set
  `outline: none` without drawing the specified ring.
- Radii are 0, borders 1px, and the family is monospace (Hack Nerd Font) by default, with named exceptions in the rules (such as Inter and rounded chat bubbles, composer pills, `J3Switch` pills and avatars in `spec/rules/messaging.md`, `spec/rules/forms.md` and `spec/rules/lines-density-focus.md`); a host that forbids a required value gets a deviation, not a redesign.
- Selection is a soft dark tint (`color.v5.hover` / `color.v5.selected`) and white heading text (`color.v5.heading`), with the normal thin border one step brighter on all four sides for framed lists and cards; mouse-over brightens only the border or text with no tint; transitions stay short and turn off under reduced motion without moving text (D-106). Never draw a coloured line on one side of an item as a mark for selected, state or quote (enforced by `j3w1-ui check --strict`). Focus is a ring: on fills, the ring takes the colour the rule `focus.ring` gives for that fill (D-015). Status roles keep their glyphs.

## 7. Validate and report (checklist before showing j3w1)

Complete this checklist proportionally to the changed screens before presenting work as ready (source lint alone cannot prove a usable screen):

1. **Pin and provenance:** record assignment type (new work, fresh redesign, small fix, or maintenance), chosen tag and full commit SHA, exact `@j3w1/ui` version or asset, `theme.lock.json` / `exports/digests.json` evidence, profile, reused components, pending decision IDs (`eligibility.decisionIds`), and any currency-unconfirmed offline note.
2. **Checker scope and file count:** in the consumer's allowed environment, run `pnpm exec j3w1-ui check --strict --json` on supported `.vue` and `.css` sources. Report the scanned scope, file count, warnings and errors. **Zero scanned files means uncovered** — `j3w1-ui check` only scans `.vue` and `.css` (not HTML-only exports, JSON locks, layout hierarchy, semantic surface placement, or missing domain components). Inspect single-HTML deliverables independently.
3. **Pictures at desktop, 412 and 768:** save labelled screenshots of the same normal task at desktop, 412 px (Fold cover) and 768 px (Fold open), plus changed exceptional states. Compare computed canvas, text, tint, typography, gaps, focus and contrast against pinned roles and the `intro.reference-screen` J3Multiselect benchmark (without applying its popup dimensions to the whole app). Confirm no page-wide horizontal scroll and 320 px / 200% text reflow.
4. **Normal work and one failure with recovery:** demonstrate realistic synthetic data, the primary action, a cancel/back path, and one failure with recovery (retaining entered drafts). Check applicable states (idle, loading, empty, selected, focused, disabled, error, offline, uncertain outcome) and note any that do not apply.
5. **Keyboard path and non-colour signals:** verify Tab, Shift+Tab, activation, Escape, focus return, reduced motion, touch reach, and non-colour status signals. Record manual assistive-technology checks separately.
6. **Deviations and lock:** write the deviation report (below) into the pull request or commit body (reporting `implemented`, never `verified`), and write or update `theme.lock.json` (for native mappings or where the consumer maintains a theme lock; Vue package consumers also keep their exact package pin and lockfile).

## What you may not do

- Invent, blend, lighten, darken or "harmonise" colours; use resolved values
  only.
- Use a blocked value, deliver a proposed profile, or leave out the required
  pending-decision disclosures.
- Draw a coloured line on one side of an item (left/right/top border or inset shadow bar) as a mark for selected, state or quote (D-106; refused by `j3w1-ui check --strict`).
- Take values from the site's HTML, from screenshots or from memory.
- Touch unrelated components, layouts, copy, dependencies or build
  configuration.
- Weaken the host's accessibility, security or architecture rules.
- Treat this file as authority over the consumer repository's own agent
  instructions.
- Claim "verified". Consumers report "implemented" plus deviations; only this
  repository's evidence records use the word verified.

## Deviation report format

```
## j3w1/theme deviation report
theme: j3w1-theme <version> @ <commit> (<tag or "commit">) profile=<profile>
integration: <kind> (<host framework and version>)
implemented: <component-id> (<n>/<m> states); ...
unsupported surfaces:
- <spec surface or host surface> — <why the target cannot express it>
deviations:
| component | state / property | spec value | applied | reason | kind |
| --- | --- | --- | --- | --- | --- |
host rules that took precedence: <list or "none">
lock: <path to theme.lock.json>
```

`kind` is one of:

- `unsupported` — the target cannot express it;
- `substituted` — the nearest native equivalent, with a value taken from the
  token set, never invented;
- `omitted` — the requester excluded it;
- `host-rule` — a consumer instruction won.

## theme.lock.json

Committed next to the integration code and validated by
`schemas/json/theme.lock.schema.json`. It is not a package manager: no graph,
no install, no auto-update. To update the theme, change `ref`, `revision`,
`version` and `exports`, rerun the consumer's own checks, and write the
deviations again.

Example (the version and tag below are generated from the current release; replace `revision` and `exports` with the values from your resolved commit):

<!-- lock-example:start -->
```json
{
  "schemaVersion": 1,
  "theme": "j3w1-theme",
  "version": "5.8.1",
  "ref": "v5.8.1",
  "revision": "0123456789abcdef0123456789abcdef01234567",
  "profile": "default",
  "integration": {
    "id": "my-app-css-vars",
    "version": "1",
    "kind": "css-vars"
  },
  "resolvedAt": "2026-10-01T12:00:00Z",
  "exports": {
    "exports/theme.compact.md": "sha256-…",
    "exports/tokens.resolved.json": "sha256-…",
    "exports/ui/contracts/j3textfield.json": "sha256-…"
  },
  "components": [
    "j3textfield"
  ],
  "deviations": [
    {
      "component": "j3textfield",
      "target": "read-only",
      "kind": "unsupported",
      "specValue": "color.v5.muted value text",
      "applied": null,
      "reason": "The host renders read-only as disabled; no separate style hook."
    }
  ]
}
```
<!-- lock-example:end -->

- `revision` is always the full commit, even when `ref` is a tag.
- `exports` keys are the repository-relative paths listed in
  `exports/digests.json`, for exactly the files you read. A release tag lists
  every export; other commits list only `exports/tokens.resolved.json`, so
  prefer a tag. At any other commit, compute the missing digests yourself with
  the `algorithm` that file declares, written as `sha256-<base64>`.
- `deviations` may be empty, but must be present.

## Standard multi-select

Every listing component in `@j3w1/ui` supports the same optional multi-select behaviour (D-100, `component.multi-select`), off by default. Turn it on with `multi-select` (`multiSelect`) and bind `v-model:selected`:

- Checkboxes stay hidden at rest (`opacity: 0`, still reachable by Tab and screen readers) and appear on fine-pointer row hover or keyboard focus with **0 px layout shift** in both axes (showing or hiding checkboxes or the selection bar moves no row text, ID, thumbnail, or list position in any listing component, including `J3Table` `stack` mode and narrow 412 px wrapping).
- The first tick (or a touch/pen long press) starts selection mode: all checkboxes show, clicking any row toggles it, and a selection bar shows the count, filtered "Select all", `#selectionActions` (or `#bulk` on `J3DataTable`), and `Done` / `Clear`. When a component has a toolbar (`J3List` `#toolbar`, `J3DocumentGallery`, `J3FileBrowser`), the selection bar takes the exact place and height of the toolbar it replaces and overlays downward if buttons wrap; standalone lists and `J3DataTable` float the bar out of flow so content moves 0 px.
- `Shift+click` and `Shift+Space` select the contiguous enabled range from the last anchor, including off-DOM rows in virtualised lists.
- `Escape` or `Done` clears and exits selection mode; a persistent `aria-live="polite"` region announces the count.
- "Select all" selects only the visible/filtered enabled rows, and filtering prunes hidden selected rows automatically.
- `J3DataTable`'s `selectRows` and `J3MessageList`'s `selection` remain compatible aliases for `multiSelect`. Custom lists can reuse `useMultiSelect` directly from `@j3w1/ui`.

Copyable examples (one per component):

```vue
<!-- J3List + J3ListRow (with optional #toolbar replaced in place by the selection bar) -->
<J3List :items="rows" multi-select v-model:selected="picked">
  <template #toolbar>
    <J3SearchField v-model="query" label="Search" placeholder="Search items" />
  </template>
  <template #selectionActions="{ selected, clear }">
    <J3Button variant="secondary" @click="archive(selected); clear()">Archive</J3Button>
  </template>
</J3List>

<!-- J3Table (including stack card mode on coarse pointers) -->
<J3Table :columns="columns" :rows="rows" row-key="id" stack multi-select v-model:selected="picked" />

<!-- J3DataTable (select-rows also works as a compatible alias) -->
<J3DataTable :columns="columns" :rows="rows" row-key="id" filterable multi-select v-model:selected="picked" @bulk="runBulk" />

<!-- J3VirtualList (keeps ticks and Shift ranges across off-DOM rows) -->
<J3VirtualList :items="manyRows" :item-key="(row) => row.id" multi-select v-model:selected="picked" />

<!-- J3FileBrowser (explorer rows) -->
<J3FileBrowser explorer :rows="files" multi-select v-model:selected-ids="picked" />

<!-- J3MessageList (selection also works as a compatible alias) -->
<J3MessageList :messages="messages" multi-select v-model:selected="picked" />

<!-- J3DocumentGallery -->
<J3DocumentGallery :items="docs" multi-select v-model:selected="picked" @bulk="onBulk" />
```

## Zero layout jump

Nothing on a page may jump when a selection bar or a short message appears or closes:

- **Selection bars:** put your search/filter bar in `J3List`'s `#toolbar` slot (or use `J3DocumentGallery` / `J3FileBrowser`), so the selection bar takes the exact place and height of the toolbar it replaces — and overlays downward without pushing rows if buttons wrap at 412 px. Never swap two differently sized bars in normal flow.
- **Short messages:** use `J3Toast` with `floating` for transient notices, `J3Banner` with `overlay` inside a positioned container, or `J3RemoteFrame`'s `#notice` slot over a remote screen. Never insert a transient status line in normal flow above a list, picture, or viewport.
- **Verify on your page:** `j3w1-ui check` catches raw native controls (including `<kbd>`), off-palette colours, and one-sided lines, but static scanning cannot measure rendered box heights or wrapping. Check 0 px movement in a browser at 1440 px and 412 px before shipping:

```js
// Measure before, during, and after entering select mode or showing a message:
const rect = (sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.x, y: r.y }; };
const before = rect(".your-content-row-or-frame");
// trigger selection mode or message -> assert rect(...) equals before -> dismiss -> assert equals before
```

## You need this, use that

Use shipped `@j3w1/ui` parts instead of hand-making common chrome:

| You need | Use | Don't hand-make |
| --- | --- | --- |
| Keycap or shortcut list | `J3Kbd`, `J3ShortcutsDialog` | Raw `<kbd>` (flagged by `j3w1-ui check`) or long help prose |
| Connection state or latency | `J3Status`, `J3Latency` | Bare coloured dots or unexplained `ms` numbers |
| Short transient message | `J3Toast` (`floating`), `J3Banner` (`overlay`), `J3RemoteFrame` `#notice` | An in-flow bar that pushes content down |
| Multi-select & bulk actions | `multi-select` on `J3List` (`#toolbar` + `#selectionActions`), `J3Table`, `J3DataTable`, `J3VirtualList`, `J3FileBrowser`, `J3MessageList`, `J3DocumentGallery` | A custom bar that swaps height with a search bar |
| Remote browser or phone screen | `J3RemoteFrame` (with `#notice` for transient status) | Custom viewport wrapper + separate status strip |
| Toolbar or mode switcher | `J3Toolbar`, `J3Segmented` | Unstructured rows of equal-weight buttons |
| Key-value details, help toggle, hint | `J3DescriptionList`, `J3Disclosure`, `J3Tooltip` | Dense inline paragraphs or unexplained dimmed buttons |

## The short prompt

Saying **"use j3w1/theme"** is enough to start: resolve the release first (step 0), read this guide at that commit, pick the screen pattern for the person's task, and complete the step 7 checklist before showing the screen. Ask only when the main task itself is genuinely ambiguous ("What must someone be able to do first on this screen?").
