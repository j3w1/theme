# Docs site and content

## content.writing

**Rule:** Public text across the whole docs site (introduction, getting started, foundations, rules, patterns, app themes and component pages) is written for people only; agent instructions, implementation wiring, test facts and exhaustive API details live in the repository (`agents/consume.md`, `exports/ui/briefs/`, `exports/ui/contracts/`). Public text follows one writing standard: one idea per sentence, paragraphs of at most 4 lines (doc page descriptions ≤ 25 words, leads ≤ 30 words, paragraphs ≤ 40 words, bullets ≤ 25 words); component page text stays short (`purpose` ≤ 25 words, `usage` ≤ 30 words without prop/event lists, `onPhones` ≤ 30 words, each Do/Don't item ≤ 25 words, each anatomy part/note ≤ 30 words, each accessibility note ≤ 30 words, each key description ≤ 20 words) with no pixel sizes, no `v-model`/`update:` bindings, and no agent-instruction prose. Each rule is said once. Three or more numbers or settings become a small table or key–value list. Inline code is only for a short literal (≤ about 32 characters) inside a sentence; 2–3 short values are one chip each, separated by ", "; 4 or more become a list, chip row or table; a long value that must stay whole becomes a code block with copy. Font stacks show as a font table (family written in its own font, role, platform) with the CSS value below as one code block. Counts read "N word" with a space and the right plural. Keys are J3Kbd; colours are swatch + token name, never raw hex in prose.

**Why:** short, structured text reads well in a compact monospace theme, and keeping agent detail in repository files avoids cluttering human pages.

**Do / Don't:** Do write "3 files" and keep component usage to one or two short sentences. Don't write "3files", paste prop/event lists into usage, or write agent instructions on docs pages.

**Check:** review; docs-lint in `scripts/site-check.mjs` enforces the page-text length and human-only rules, finds internal labels, and checks for raw colours in the site's own styles.

## content.blocks

**Rule:** Do/Don't boxes have a neutral frame with only the ✓/✕ label coloured. Blockquotes (documents only)
are rose text with a 4 px #7d1310 rule on the left. Every tinted status box (callouts, J3Alert, toasts with a
status and status banners) takes its own hue for every part: frame = the hue at about 30 %, fill = about 8 %,
label and glyph = its text tone, body rose; the frame has the hue of the tint, never a red frame around
another hue. J3Status chips have a tint without a frame by default. Four callout kinds: Note ⓘ sky, Tip
(lightbulb) green, Warning ▲ gold, Error ✕ danger; Markdown text also has Success ✓ green.

**Why:** each block type is recognisable without extra colour.

**Do / Don't:** Do frame a Note in sky. Don't put a red frame around a Tip.

**Check:** `browser/prose.spec.mjs`, review.

## content.current-only

**Rule:** Public docs show only the selected release: no decision numbers, internal version labels, review
names, "new" badges, before/after comparisons or pages about moving from older versions. Examples use invented
data only.

**Why:** docs describe the product, not its history.

**Do / Don't:** Do put history in the changelog. Don't badge components as new.

**Check:** docs-lint in `scripts/site-check.mjs`.

## docskit.layout

**Rule:** The docs kit ships in optional subpaths. `@j3w1/ui/docs` holds the parts and needs no VitePress.
`@j3w1/ui/docs/vitepress` is the docs layout as a VitePress theme, with VitePress as an optional peer; the
theme's own docs site is its first user. An app sets its name, tabs, sidebar, search items, versions, edit
link and repository in `themeConfig`, and wraps its config in `defineDocsConfig` from `@j3w1/ui/docs/vitepress-config`. The kit holds the classic three-column layout (240
px sidebar through J3SidebarNav, content up to 760 px, 200 px "On this page"), page actions (Copy page as
Markdown, View as Markdown, Edit on GitHub), the example frame with Show code, the API table, Do/Don't,
callouts, prev/next, the version switch, search, and Markdown-twin and llms.txt generation. Below 1200 px "On
this page" becomes a Contents menu; on narrow screens the sidebar becomes a drawer. Each docs-kit piece has
its own page.

**Why:** any app's docs can look like the theme's docs with one import.

**Do / Don't:** Do build app docs on `@j3w1/ui/docs/vitepress`. Don't copy the docs CSS into an app.

**Check:** `browser/docs-kit.spec.mjs`, `browser/docs-nav.spec.mjs`, `ui/docs-vitepress.test.ts`,
`ui/docs-vitepress-config.test.ts`, and the two-page docs site in the `clean-install-proof` job.

## docs.pages

**Rule:** The docs site is built with VitePress from `@j3w1/ui/docs` and matches the approved look. Top bar:
logo, search (Ctrl K opens the command palette), section tabs (Docs, Components, Tokens, Icons, App themes,
Playground), version switch, GitHub, settings (gear icon); no light mode. The sidebar groups, in order:
Introduction (Introduction, Principles); Getting started (Installation, Usage with Vue, Use with agents, Build
a docs site); Foundations (Colour, Typography & fonts, Spacing and density, Motion, Icons, Scrollbars, and
Accessibility with Checklist, Contrast, and Focus and selection); Tokens; Components (the component tree);
Patterns (Forms, Tables and filters, Chat, Dashboards, Finance patterns, and Editor and terminal); App themes;
Resources (Changelog). The Introduction shows the eight principle names and one identity screen built from
real components; Build a docs site carries Getting started, Guides, Reference and Changelog templates.
Component pages run, in order: the live example with Show code (the playground opens from "Open in Playground"
in the page head and on the example frame); Usage (the import line, Do/Don't, the "On phones" note and the
anatomy); Examples; States; Accessibility; API; Related (a compact row of component links, then guides and the
live-specimens link). The Playground is one page: pick a component, change its props, copy the code
(`/playground/?c=<name>`). The Tokens page is a browse-only explorer; the Icons page lists every name with its
set and its search words. Eighteen live-specimen pages (`/gallery-<group>/`) show the real components of one
task group side by side; they belong to Components, are reached from "Live specimens" on the Components
overview and from each component page, and are not in the sidebar or in previous/next. Blocks, explorer and
sign-in pages get a home in this tree before any route is added.

**Why:** a classic, predictable docs structure.

**Do / Don't:** Do keep the fixed component page order. Don't add a page outside the tree.

**Check:** `tests/site-docs-data.test.js` (every route is generated from the canonical list); anchor-check and docs-lint in
`scripts/site-check.mjs`; review.

## docs.urls

**Rule:** Every page has one canonical route under the site base; component pages live at `/components/<id>/`
with the id in lower case including the `j3` prefix, and every page has its Markdown twin at the same path +
`.md` (the home page's is `index.md`). Unknown paths reach the styled 404 page with recovery links under the
site base.

**Why:** predictable, generated routes keep links in docs and agent files reliable.

**Do / Don't:** Do generate the route table from the canonical list. Don't hand-write page paths or break the
404 recovery links.

**Check:** `tests/site-docs-data.test.js`, `tests/site-links.test.js`, `tests/browser/site-links.spec.js`.

## docs.foundation-pages

**Rule:** Foundation pages share one style: token names in light text, values in rose, scale bars in red and a
thin red frame around each specimen.

**Why:** one look across the foundations makes them read as one reference.

**Do / Don't:** Do show the token name beside its value. Don't style one foundation page differently.

**Check:** review.

## docs.agents

**Rule:** Every docs page has a Markdown twin at the same path + `.md` (the home page's is `index.md`), linked
from the page head (`rel="alternate" type="text/markdown"`); "View as Markdown" shows the same text in the
page. Every page (and the site as a whole) also gives plain, visible links — prerendered in static HTML so agents
find them without JavaScript, with no agent prose on the page — to the matching repository export for that
component, rule or port and to `agents/consume.md`, always pinned to the release tag (`v<version>`), never `main`.
The site also serves `llms.txt` (one short list of links to the repository files at the released version)
and `components.json` (name, import, props, events, slots, tokens used, keyboard and accessibility notes, docs
URL), generated from the component metadata, like the API tables. The site does not publish `llms-full.txt`;
the Use with agents page stays a few lines linking to the repository files. A release check fails when twins,
`components.json` or `llms.txt` drift from the source.

**Why:** agents read the same truth people see.

**Do / Don't:** Do generate twins at build time. Don't hand-write API tables.

**Check:** llms-proof in `scripts/site-check.mjs`, `tests/site-agent-files.test.js`.

## docs.agent-rules

**Rule:** The repo's AGENTS.md and the generated agent files tell any agent building with the kit to reuse the
shipped components, layouts, sidebars and tokens as they are; to extend through props, slots, tokens and
scoped styles; and to run `j3w1-ui check` before finishing. The agent files are generated from the repo
sources; in AGENTS.md and `agents/consume.md` only the blocks between markers are, and the rest is written by
hand. AGENTS.md points to these rules.

**Why:** agents must build with the kit, not around it.

**Do / Don't:** Do point agents at the generated briefs. Don't let an agent restyle a core component.

**Check:** `pnpm run check` (freshness), separate from `j3w1-ui check` (consumer compliance).

## docs.sync

**Rule:** The repo is the single source. Tokens, components and their docs change together in one pull
request; docs pages, Markdown twins, llms files, `components.json`, API tables and the agent files are
generated from it. The site deploys from each release tag; the site shows the selected release, and earlier
releases stay reachable through the version switch.

**Why:** changes made later stay in step across repo and site.

**Do / Don't:** Do change a rule where it is enforced. Don't edit generated files.

**Check:** `pnpm run check`, `tests/site-versions.test.js`.

## docs.speed-seo

**Rule:** Pages are prerendered static HTML with real URLs, titles, descriptions, canonical links, social
cards, a sitemap and a styled 404. Fonts are WOFF2 with `font-display: swap`; examples load on demand; layout
shift stays at or below 0.05. Speed budgets and the sizes of styles, scripts and pages are checked on the
built site; the size budgets are set again from the release candidate's measured sizes.

**Why:** fast, findable docs serve people and agents.

**Do / Don't:** Do prerender every page. Don't ship a client-only shell.

**Check:** `tests/site-seo.test.js`, `scripts/site-speed.mjs`.

## docs.repo-markdown

**Rule:** Every Markdown file in the repo is kept, rewritten to the selected release, merged into another or
deleted; each file's fate is listed before the release. The README's content follows `readme.style`.

**Why:** stale repo notes mislead agents as much as stale docs.

**Do / Don't:** Do record each file's fate. Don't leave an old guide in place.

**Check:** review.

## readme.style

**Rule:** The README opens with the j3w1 mark and shield badges (#c81a1a on black), then a short showcase of
PNG screenshots taken from the built docs, install steps, links to the docs and agent files, and one line per
app theme.

**Why:** the first screen of the repo shows the product.

**Do / Don't:** Do use screenshots of the real site. Don't list every port's setup in the README.

**Check:** `tests/readme-prep.test.js`, review.
