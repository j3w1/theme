# Docs site and content

## content.writing

**Rule:** Public text follows one writing standard: one idea per sentence, paragraphs of at most 4 lines;
three or more numbers or settings become a small table or key–value list. Inline code is only for a short
literal (≤ about 32 characters) inside a sentence; 2–3 short values are one chip each, separated by ", "; 4 or
more become a list, chip row or table; a long value that must stay whole becomes a code block with copy. Font
stacks show as a font table (family written in its own font, role, platform) with the CSS value below as one
code block. Counts read "N word" with a space and the right plural from one `Intl.PluralRules` helper. Keys
are J3Kbd; colours are swatch + token name, never raw hex in prose.

**Why:** short, structured text reads well in a compact monospace theme.

**Do / Don't:** Do write "3 files". Don't write "3files" or a paragraph of values.

**Check:** docs-lint in `scripts/site-check.mjs`, review.

## content.blocks

**Rule:** Do/Don't boxes have a neutral frame with only the ✓/✕ label coloured. Blockquotes (documents only)
are rose text with a 4 px #7d1310 rule on the left. Every tinted status part (callouts, J3Alert, toasts with a
status, status banners and tinted status cards) takes its own hue for every part: frame = the hue at about 30
%, fill = about 8 %, label and glyph = its text tone, body rose; the frame's hue matches the tint's (ΔE2000 <
10), never a red frame around another hue. Four callout kinds: Note ⓘ sky, Tip (lightbulb) green, Warning ▲
gold, Error ✕ danger.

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

**Rule:** The docs layout ships as the optional subpath `@j3w1/ui/docs`, a VitePress theme with VitePress as
an optional peer; the theme's own docs site is its first user. It holds the classic three-column layout (240
px sidebar through J3SidebarNav, content with reading text up to 760 px, 200 px "On this page"), page actions
(Copy as Markdown, View as Markdown, Edit on GitHub), the example frame with Show code, the API table,
Do/Don't, callouts, prev/next, the version switch, search, and Markdown-twin and llms.txt generation. On
phones the sidebar is a drawer and "On this page" a menu. Each docs-kit piece has its own page.

**Why:** any app's docs can look like the theme's docs with one import.

**Do / Don't:** Do build app docs on the subpath. Don't copy the docs CSS into an app.

**Check:** `browser/docs-kit.spec.mjs`, `browser/docs-nav.spec.mjs`.

## docs.pages

**Rule:** The docs site is built with VitePress from `@j3w1/ui/docs` and matches the approved look. Top bar:
logo, search (Ctrl K opens the command palette), section tabs (Docs, Components, Tokens, Icons, App themes,
Playground), version switch, GitHub, settings (gear icon); no light mode. The sidebar groups, in order:
Introduction (Introduction, Principles); Getting started (Installation, Usage with Vue, Use with agents, Build
a docs site); Foundations (Colour, Typography and fonts, Spacing and density, Motion, Icons, Scrollbars, and
Accessibility with Checklist, Contrast, and Focus and selection); Tokens; Components (the component tree);
Patterns (Forms, Tables and filters, Chat, Dashboards, Finance patterns, and Editor and terminal); App themes;
Resources (Changelog). The Introduction shows the eight principle names and one identity screen built from
real components; Build a docs site carries Getting started, Guides, Reference and Changelog templates.
Component pages run, in order: the live example with Show code (the playground opens from the "Open in
Playground" chip in the page head); Usage (the import line, Do/Don't, the "On phones" note and the anatomy);
Examples; States; Accessibility; API; Related (a compact chip row of component links, then guides and the
live-specimens link). The Playground is one page: pick a component, change its props, copy the code
(`/playground/?c=<name>`). The Tokens page is a browse-only explorer; the Icons page lists every name with its
set and its search words. Eighteen live-specimen pages (`/gallery-<group>/`) show the real components of one
task group side by side; they belong to Components, are reached from "Live specimens" on the Components
overview and from each component page, and are not in the sidebar or in previous/next. Blocks, explorer and
sign-in pages get a home in this tree before any route is added.

**Why:** a classic, predictable docs structure.

**Do / Don't:** Do keep the fixed component page order. Don't add a page outside the tree.

**Check:** `tests/site-page-map.test.js`; anchor-check and docs-lint in `scripts/site-check.mjs`.

## docs.urls

**Rule:** Every page has one canonical route under the site base; component pages live at `/components/<id>/`
with the id in lower case including the `j3` prefix, and every page has its Markdown twin at the same path +
`.md`. Old addresses keep working: `/reference/`, `/reference/contrast/`, `/reference/decisions/` and older
component paths redirect through generated redirect pages to their current destinations, and old in-page
anchors are translated in the browser with a replacing navigation. Redirects keep the query and focus
behaviour, and unknown paths reach the styled 404.

**Why:** links in issues, chats and agent files must keep working.

**Do / Don't:** Do generate the route table. Don't hand-write redirects.

**Check:** `tests/site-page-map.test.js`, `tests/site-links.test.js`.

## docs.foundation-pages

**Rule:** Foundation pages share one style: token names in light text, values in rose, scale bars in red and a
thin red frame around each specimen.

**Why:** one look across the foundations makes them read as one reference.

**Do / Don't:** Do show the token name beside its value. Don't style one foundation page differently.

**Check:** review.

## docs.agents

**Rule:** Every docs page has a Markdown twin at the same path + `.md`, linked from the page head
(`rel="alternate" type="text/markdown"`) and by "View as Markdown". The site also serves `llms.txt`,
`llms-full.txt` (every page in sidebar order) and `components.json` (name, import, props, events, slots,
tokens used, keyboard and accessibility notes, docs URL), generated from the Vue source by the same generator
as the API tables. The Use with agents page has a copy-ready prompt. A release check fails when twins,
`components.json` or llms links drift from the source.

**Why:** agents read the same truth people see.

**Do / Don't:** Do generate twins at build time. Don't hand-write API tables.

**Check:** llms-proof in `scripts/site-check.mjs`, `tests/site-agent-files.test.js`.

## docs.agent-rules

**Rule:** The repo's AGENTS.md and the generated agent files tell any agent building with the kit to reuse the
shipped components, layouts, sidebars and tokens as they are; to extend through props, slots, tokens and
scoped styles; and to run `j3w1-ui check` before finishing. The agent files are generated from the repo
sources, never written by hand; in AGENTS.md the block between the `ui-rules` markers is generated; the rest
is written by hand and points to these rules.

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
cards, a sitemap and a styled 404. Fonts are trimmed WOFF2 with `font-display: swap`; examples load on demand;
there is no layout shift. Speed budgets are checked on the built site; size budgets are reported first and
become a gate from the release candidate's measured sizes.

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
