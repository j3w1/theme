# Consuming j3w1/theme (for agents and integrators)

For people and agents who apply the theme to another project; contributors
to this repository read `AGENTS.md`. You are consuming **design data and
optional official implementations**. The consumer project's own instructions
(its `AGENTS.md`, `CLAUDE.md`, security, architecture and operational rules)
always win over anything in this repository.

<!-- ui-rules:start -->
## @j3w1/ui 5.3.0 reuse rules

Reuse shipped components, layouts, sidebars and tokens as they are. Extend only through props, slots, tokens and scoped styles. Do not restyle a core component. Fonts live in `fonts/`. Run `j3w1-ui check` before finishing consumer work.

Read the shipped component briefs in `exports/ui/briefs/` and their matching JSON contracts in `exports/ui/contracts/`.
<!-- ui-rules:end -->

## Text colour rule

Rose is the default text colour. Near-white is a signal reserved for the uses below. Use rose roles for text and icons unless a theme rule specifies another role.
`color.v5.heading` (#f4eeee) is allowed only for:

1. page, section and dialog titles
2. the current, selected or active item
3. an item while it is hovered or pressed
4. text on a filled surface where no rose role reaches 4.5:1 contrast

It MUST NOT be used for body text, labels, links, inactive navigation or tabs, parent folders in a path, table cells, metadata, or icons at rest. If unsure, use `color.v5.text`.
Check before finishing: look at the screen with nothing hovered. Every near-white element must be a title, a current or selected item, or a contrast exception. Change everything else to rose.

## Labels beside text

A label that readers must find beside text is bold and at least 40 away from
that text in CIE76 colour distance (ΔE in Lab). With `color.v5.text`, use
`color.v5.violet`, `color.v5.sky` or `color.v5.link`. A separate heading is
another way to make the label easy to find. Reserve white for headings and
keep rose tones for quiet details such as times and file sizes. Inline
labels also need 4.5:1 contrast on their actual background.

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

## 0. Pin a revision first

`<rev>` is a release tag (`v0.1.0`) or a full 40-character commit SHA, never
`main`, a branch name or "latest". Resolve a tag to its commit before you read
anything, and use the same `<rev>` in every URL below; mixing revisions breaks
the contract.

```
GET https://api.github.com/repos/j3w1/theme/git/ref/tags/<tag>   → object.sha
git ls-remote https://github.com/j3w1/theme refs/tags/<tag>
```

## 1. Read the manifest

```
https://raw.githubusercontent.com/j3w1/theme/<rev>/theme.json
```

Take `version`, `profiles`, `exports.canonicalForAgents` and `exports.digests`.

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
- Radii are 0, borders 1px, the family is monospace; a host that forbids one
  gets a deviation, not a redesign.
- Selection is a fill; focus is a ring. On fills, the ring takes the colour
  the rule `focus.ring` gives for that fill (D-015). Status roles keep their
  glyphs.

## 7. Validate and report

1. Check computed values against the resolved tokens for every state the
   component contract lists.
2. Write the deviation report (below) into the pull request or commit body.
3. Write `theme.lock.json` (below) at the path the consumer chooses.

## What you may not do

- Invent, blend, lighten, darken or "harmonise" colours; use resolved values
  only.
- Use a blocked value, deliver a proposed profile, or leave out the required
  pending-decision disclosures.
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

```json
{
  "schemaVersion": 1,
  "theme": "j3w1-theme",
  "version": "0.1.0",
  "ref": "v0.1.0",
  "revision": "0123456789abcdef0123456789abcdef01234567",
  "profile": "default",
  "integration": { "id": "my-app-css-vars", "version": "1", "kind": "css-vars" },
  "resolvedAt": "2026-10-01T12:00:00Z",
  "exports": {
    "exports/theme.compact.md": "sha256-…",
    "exports/tokens.resolved.json": "sha256-…",
    "exports/ui/contracts/j3textfield.json": "sha256-…"
  },
  "components": ["j3textfield"],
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

- `revision` is always the full commit, even when `ref` is a tag.
- `exports` keys are the repository-relative paths listed in
  `exports/digests.json`, for exactly the files you read. A release tag lists
  every export; other commits list only `exports/tokens.resolved.json`, so
  prefer a tag. At any other commit, compute the missing digests yourself with
  the `algorithm` that file declares, written as `sha256-<base64>`.
- `deviations` may be empty, but must be present.

## The short prompt

Once a consumer project points its own agent instructions at this document and
records a pinned revision, the everyday request can be:

> Implement this interface using j3w1/theme's approved default profile.

Without that setup, say it in full:

> Implement this interface using `j3w1/theme`. Resolve and record a theme
> revision, follow `agents/consume.md`, use the approved default profile, and
> read the relevant component contracts. Preserve this project's
> behaviour and framework; report unsupported mappings and deviations.
