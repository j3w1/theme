# Rules

These are the approved rules for the j3w1 theme v5 and its Vue package `@j3w1/ui`. Every
rule has a stable id, for example `button.levels`; component metadata and scripts cite that id.

Each rule has four parts:

- **Rule:** what must be true.
- **Why:** the reason in one line.
- **Do / Don't:** the short version.
- **Check:** the test that covers it, or "review" where a person judges it. `browser/…` is
  `packages/ui/tests/browser/…`, `ui/…` is `packages/ui/tests/…`, and `tests/…` is the repository's `tests/…`. "Site
  quality run" is the hosted check that opens every page of the built docs site for a release candidate. A check covers
  what a test can measure; review covers the rest of the rule.

## How to read them

- Token values live in `tokens/`, component styles in `packages/ui/src/styles/`. The approved rendering is the look:
  where a value here differs from what the released components draw, the components win and this text is corrected.
- A rule names the usual case and the exceptions that matter; a component's page has its exact values.
- Behaviour and API rules are not rendered values: where the code differs from one, the rule stands until the owner
  decides.
- The component tree changes only by the owner's decision. Nothing leaves the kit by inference.
- A narrower rule beats a general one where they meet.
- Sizes in px are the sizes at the reader's default text size. Text is written in rem and follows the reader's setting;
  boxes and lines stay in px, and marks beside text may follow it.
- Hex values name the colour. Components use the token of the matching role; brand marks and sample data keep their own
  colours (`colour.identity-exceptions`).
- A new or changed rule is the owner's decision. Record it in `spec/decisions.md`, then change the rule here, the tokens
  or components and the docs page in one pull request.

## Files

| File | Rules |
| --- | --- |
| [Principles](principles.md) | `intro.principles`, `intro.reference-screen`, `intro.extend-dont-modify` |
| [Colour](colour.md) | `colour.hues`, `colour.no-orange`, `colour.charts-no-blue`, `colour.identity-exceptions`, `colour.surfaces`, `colour.text-roles`, `colour.white-mass`, `colour.red-jobs`, `colour.selection`, `colour.contrast`, `colour.tone-separation` |
| [Type](type.md) | `type.families`, `type.files`, `type.font-guard`, `type.sizes`, `type.reading` |
| [Lines, density, shape and focus](lines-density-focus.md) | `line.where`, `line.shape`, `line.title`, `line.scroll-aware`, `density.compact`, `density.shapes`, `density.states-keep-size`, `focus.ring` |
| [Motion and phones](motion-mobile.md) | `motion.tokens`, `mobile.one-rendering`, `mobile.reach`, `mobile.layout`, `mobile.text-scaling`, `mobile.alignment` |
| [Scrolling](scrolling.md) | `scroll.bar`, `scroll.behaviour` |
| [App shell and navigation](shell-navigation.md) | `shell.sidebar`, `shell.sidebar-tree`, `shell.app-bar`, `shell.press-feedback`, `shell.drag-capture`, `nav.disclosure`, `nav.breadcrumbs-menus` |
| [Page patterns](patterns.md) | `pattern.action-card`, `pattern.action-rows`, `pattern.states`, `pattern.page-integrity`, `pattern.settings`, `pattern.phone`, `pattern.dashboards` |
| [Every component](components.md) | `component.tree`, `component.basics`, `component.a11y`, `component.vue-api`, `component.selectable`, `component.instance-marker`, `component.behaviours`, `component.multi-select` |
| [Links, buttons and copy](actions.md) | `link.text`, `link.icons`, `button.levels`, `button.states`, `button.groups`, `button.selected`, `copy.inline`, `copy.button` |
| [Forms](forms.md) | `field.look`, `field.pickers`, `field.number`, `field.choices`, `field.range`, `field.time-date`, `field.colour-file-tag`, `chip.remove` |
| [Overlays, keys and splitter](overlays-layout.md) | `overlay.look`, `overlay.dock-panel`, `overlay.sheet-drilldown`, `overlay.hovercard`, `overlay.match-highlight`, `text.keycaps`, `layout.splitter` |
| [Tables, status, feedback and charts](data-feedback.md) | `table.lines`, `table.columns`, `status.chip`, `feedback.progress`, `feedback.error`, `chart.style`, `chart.graph` |
| [Icons and brand marks](icons-brands.md) | `icon.set`, `icon.brand`, `icon.j3w1` |
| [Finance](finance.md) | `finance.money`, `finance.arrows-coins`, `finance.kit` |
| [Messaging](messaging.md) | `msg.structure`, `msg.bubble`, `msg.composer` |
| [Documents and media](documents.md) | `doc.viewers`, `doc.sheet`, `doc.pdf`, `doc.file-browser-barcode`, `doc.remote-frame` |
| [Code and developer tools](code.md) | `code.syntax-roles`, `code.punctuation`, `code.diff-terminal`, `code.highlighting`, `code.block`, `code.tools`, `code.editor-pages` |
| [Docs site and content](docs-content.md) | `content.writing`, `content.blocks`, `content.current-only`, `docskit.layout`, `docs.pages`, `docs.urls`, `docs.foundation-pages`, `docs.agents`, `docs.agent-rules`, `docs.sync`, `docs.speed-seo`, `docs.repo-markdown`, `readme.style` |
| [App themes and exports](platforms.md) | `platform.app-themes`, `platform.exports`, `platform.terminals`, `platform.release-scan`, `platform.consumer-site` |
| [Package and CI](package.md) | `pkg.shape`, `pkg.deps`, `pkg.distribution`, `pkg.cli`, `pkg.budgets`, `ci.fast-lane` |
