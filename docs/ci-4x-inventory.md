# 4.x removal review on v5

**Job A keeps the Astro portal.** Rows marked **deferred to D2 cutover**
name the replacement and checks required before removal. D2 must preserve
any behavior still missing from that replacement. KEEP identifies a live dependency or
retained contract. Keep every retained feature test until its replacement passes, even
when the old runner is deferred. Never turn a missing suite into a pass.

**#746 removed the rest of the 4.0 source:** the component specs and demos,
the recipes, `site/src/styles/` and what only served them. Those rows read
**removed (#746)**. The tables otherwise stay as the record of the review.

## Scope and scan

At the Job A baseline I enumerated tracked paths with `git ls-files`, resolved
relative imports (including extensionless TS, side effects, dynamic imports
and CSS imports), then checked names and paths with `git grep` across tests,
scripts, package manifests, workflows, generated outputs and documentation.
I checked route discovery, filesystem reads, config defaults, shell commands,
globs and generated references separately. The tables group paths only when
they share the same disposition. Braces expand to each named path. Paths in
the portal tables are relative to `site/src/` unless explicitly rooted.

This is a static scan. It cannot rule out external links, downstream use of
published URLs, or computed imports. Preserve the public base, anchors,
downloads and pinned historical data until equivalent checks pass.

- The only workflow, `.github/workflows/ci.yml`, has **no direct portal
  build, Pages deploy, root Playwright or dist-test step**. The workflow still
  reaches portal files through `validate`, `check` and the Linux shards.
  Together the shards cover the root `tests/*.test.js` glob used by
  `pnpm test`, including source, coverage and evidence contracts. The input list in `scripts/lib/evidence.mjs` also
  includes site files, tests and root configs. Removal can stale evidence.
- `tests/site-source.test.js`, `tests/chrome-controls.test.js`,
  `tests/encoding.test.js` and the private-material checks scan directories
  or tracked files. These apply in addition to individual imports below.
  Replace their input roots and require positive fixture counts before
  moving source. `pages/components/[id].astro` also globs all styles.
- `README.md`, `AGENTS.md` (included by `CLAUDE.md`), `docs/ci.md`,
  `templates/component/README.md` and `spec/decisions.md` discuss portal
  source, checks or commands. Update current instructions at cutover.
  Preserve historical decisions, attribution in both licenses, published
  links in `agents/consume.md` and release history in `CHANGELOG.md`.
  Version 4.0.0 in the root manifest is still validated against `theme.json`
  and the changelog. The UI package has its own version.

## Job A removals

The reverse scan at `8dd58d8d` covered tracked imports, package scripts,
generators, workflows, tests, docs and the evidence inputs. The React examples
named on the deferred portal and in the changelog are labels and historical
source paths. No source imports either package. The evidence digest includes
the root manifest, Astro config and site integration, so earlier evidence may
be stale after a manifest edit. It has no package-specific React input.

| Removed | Reason and peer scan | Retained checks |
| --- | --- | --- |
| `package.json` root dev dependency `react-dom` | `pnpm why -r` found only the direct declaration. Removing it also pruned its sole-use dependency `scheduler` from `pnpm-lock.yaml`. | Frozen install, Vue build, typecheck, unit tests and `ui:pack`. |
| `package.json` root dev dependency `react` | Only `react-dom` required the peer. After pnpm removed both, neither remains in the lockfile or `pnpm why -r`. | The packed manifest has Vue and optional Shiki peers. The unchanged `clean-install-proof` installs that archive in a Vue/Vite app with no React input and checks the built app in Chromium. |

## Entry points and build integrations

| Decision | Repository path or key | Dependencies and reason | Replacement or condition |
| --- | --- | --- | --- |
| deferred to D2 cutover | `astro.config.mjs`, `package.json` scripts `dev`, `preview` | Astro CLI discovers this config, which owns the site directories, base and integrations. Root `build` already builds and packs the Vue library. | D2 prerendered site build, dev server and preview under `/theme/`. Retire together when replacement portal dev, preview, build and base-path checks pass. Preserve `build`. |
| deferred to D2 cutover | Root `tsconfig.json`, `package.json` dev dependencies `astro`, `@astrojs/markdown-remark` | Root config extends Astro and includes site sources. Astro config uses the Markdown processor. UI has its own TS config. Selector names the root config as a control. | D2 site TypeScript configuration and prerendered Markdown pages. After Astro removal, verify the new content parser, anchors, typecheck and frozen install. Refresh control list and lockfile. |
| deferred to D2 cutover | `site/integrations/verification.mjs` | Only Astro config imports this empty hook. The portal build failed with and without it on missing 4.x imports, including the retired consumer examples and component inputs. | Keep the hook and registration until a portal build succeeds without them. Preserve evidence contracts below. |
| deferred to D2 cutover | `site/integrations/{copy-exports,rehype-spec,shiki-theme}.mjs` | Astro config loads all three for kit and port downloads, headings and highlighting. Dist consistency and reference tests consume results. | D2 versioned downloads, canonical links and prerendered kit examples. Require byte-equal downloads, stable anchors, pinned sources and token-based highlighting in the new build. |
| deferred to D2 cutover | `site/integrations/{hex-swatches,release-comparisons}.mjs` | Astro post-processing hooks use hex helpers and release renderers. Dist and browser suites exercise their output. | D2 theme explorer and versioned comparison pages. Replace hooks after swatch, copy fidelity, comparison routes and historical rendering checks pass. Keep the shared libraries. |
| deferred to D2 cutover | `site/public/{favicon.svg,robots.txt}` | Copied by Astro through `publicDir`. The layout references the icon. | D2 SEO assets, including the icon and robots policy. Reuse or explicitly replace both static URLs and verify under the base path. |
| removed (#746) | `site/recipes.json` | Only the 4.x recipe generator and its tests read it. | `packages/ui/examples/` and the contracts in `exports/ui/contracts/`. |
| KEEP | `site/releases.json` | `validators.mjs` checks it. | Migrate the validator before any relocation. |

## Portal implementation

D2 owns the Astro implementation rows below. Their replacement conditions
are outstanding. The Vue library alone does not
provide these pages. Astro discovers the 25 files under `pages/` as routes.

| Decision | Path | Dependencies and reason | Replacement or condition |
| --- | --- | --- | --- |
| deferred to D2 cutover | `content.config.ts`, `layouts/SiteLayout.astro`, `lib/{base,revision,theme,usage}.ts` | Pages and components load collections, base paths, pinned revisions and usage. Layout imports retired UI controls CSS and choice enhancement. | D2 kit-only page shell, canonical route table and version directory. New shell with accessible navigation, static normative content, pinned links and route checks. |
| deferred to D2 cutover | `pages/{404,index,reference}.astro`, `pages/reference/{contrast,decisions,fixtures}.astro`, `pages/{foundations,implement}/index.astro` | Astro routes, layout, legacy hashes, hub/portal tests and public documentation. | D2 home, reference redirects, accessibility sections and real 404. Match links, redirects, reference anchors, keyboard navigation, no-JS, contrast and fixture assertions. |
| deferred to D2 cutover | `pages/components/{index,[id]}.astro`, `pages/agents/index.astro`, `pages/recipes/{index,[id]}.astro` | Component page emits retired registration, CSS and copy commands. Agent and recipe pages consume generated kit and recipe files. | D2 component redirects, kit examples and playground links. Verify public Vue imports and tested install instructions, component states, instance isolation, downloads and attribution. |
| deferred to D2 cutover | `pages/patterns/{index,validation-recovery/index}.astro`, `pages/ports/{index,[id]}.astro`, `pages/releases/{index,[...comparison]}.astro` | Form, port and release routes bind generated patterns, catalogue and comparison data. | D2 blocks, port downloads and version navigation with fallback. Pass recovery/focus, mapping status, download and historical diff tests. |
| deferred to D2 cutover | `pages/tokens/{index,[token]}.astro`, `pages/tokens/{inspector,query}.json.ts`, `pages/{search,search-index}.json.ts` | Inspector, usage and search clients read these static routes. | D2 browse-only theme explorer and prerendered search links. Preserve searchable static data, token links, usage, keyboard access and payload bounds. |
| deferred to D2 cutover | `components/{ComponentSection,ContrastReport,CoverageLedger,DocSection,Eligibility,FamilySection,FoundationSpecimens,StateMatrix,SupportTable,Toc,TokenTable}.astro` | Reference, component and foundations pages compose these views. ComponentSection uses StateMatrix, Eligibility and ContrastReport. | D2 kit-only documentation pages with accessibility sections and theme explorer. Check every state, table, eligibility rule and coverage label against exports, including without scripts. |
| deferred to D2 cutover | `components/{FormWorkflow,NonExamples,SourceLink,StressFixtures}.astro`, `components/fields/{Checkbox,SelectField,TextField}.astro` | Pattern, fixtures, tokens, agent, recipe, reference, release and component pages. | D2 kit-only examples, blocks and playground fixtures. Exercise equivalent form controls, source links, stress cases and negative examples before retirement. |
| deferred to D2 cutover | `scripts/{main,density,filter,print,profile,reset,search,storage,toc}.ts`, `scripts/legacy-hash.ts` | Component detail and reference load main. Main and reset share preferences and storage. Home and reference load legacy hashes. | D2 kit navigation and client translation of legacy hashes. Cover persistence, reset, profile and density, filters, print, navigation and historical links. |
| deferred to D2 cutover | `scripts/{search-index,search-loader,portal-search,inspector,usage}.ts` | Search routes build the index. Shell uses portal search and inspector. Token index uses usage. Loader shared with search. Inspector imports a removed hover helper. | D2 explorer browsing, canonical links and interaction latency checks. Verify lazy data, search links, hover/focus/touch, copy, keyboard and usage queries. |
| deferred to D2 cutover | `scripts/{agent-kit,clipboard,copy,recipe-copy,ports-filter,release-picker,release-comparison}.ts` | Agents, layout and recipes share clipboard code. Ports and release pages import their own filters, picker and diff controls. | D2 linked playground, version directory and download controls. Pass copy failure and exact-byte tests, port filtering, revision and comparison assertions. |
| deferred to D2 cutover | `scripts/form-workflow.mjs`, `scripts/validation-recovery.ts` | Recovery page loads the TS client, which imports a bridge to a removed UI subpath. | D2 interactive kit blocks and playground recovery examples. Port focus recovery, validation, submission and reset tests first. |
| deferred to D2 cutover | `styles/{chrome,print,hex-swatches,form-tools,releases}.css` | Layout, reference/component, recovery and release pages. Form CSS imports component rules. | D2 kit styles for prerendered pages, blocks and version navigation. Verify print, swatches, accessibility and visual states in replacement pages. |
| deferred to D2 cutover | `styles/{base,site}.css` | Layout and reference views. Historical rendering reads these paths at pinned revisions. Foundations and decisions describe global behavior. | D2 kit page shell and version rollback checks. Preserve historical reads and test global defaults before retiring the live styles. |
| removed (#746) | `styles/components/*.css`, `styles/partials/{button,field}.css`, `styles/{themed-controls,recipe-foundation}.css` | Validators, decision and chrome tests, recipe generation and CSS closure used these. | `packages/ui/src/styles/`, checked by `tests/css-prefix.test.js` and the browser specs. |
| removed (#746) | `styles/tokens.generated.css` | Generated copy of `exports/tokens.css` plus the density block. | `exports/tokens.css`, and `packages/ui/dist/tokens.css` with the density block. |

## Test runners, contracts and helpers

The following paths are repository-relative again. The root package script
`test:browser` runs the root specs, independently of `test:all`; #726 removed
`test:dist` and the tests of the 4.0 site. The [current pipeline](ci.md) lists the active configs.

| Decision | Path or key | Dependencies and reason | Replacement or condition |
| --- | --- | --- | --- |
| deferred to D2 cutover | Root `playwright.config.mjs`, root `package.json` script `test:browser`, `tests/browser/serve-dist.mjs`, `scripts/tooling/{cli,static-server}.mjs` | Root Playwright loads the config, port parser and dist server, which imports the static server. No active UI or port config uses that chain. | D2 browser checks against the prerendered site and versioned routes. Replace together after equivalent base-path, desktop, narrow, zoom, no-JS and evidence tests run. Preserve the UI package's own `test:browser`. |
| removed (#726) | Root `package.json` script `test:dist` and dependency `es-module-lexer` | Script selects all dist tests. Payload test imports the lexer. | Tested the removed 4.0 site. #726 names the replacement or gap for each file. |
| removed (#726) | `tests/dist/{base-paths,consistency,hex-swatches,payload,portal,private-material-dist,reference-hub,release-comparison}.test.js` | Root dist glob. Reference hub reads anchor fixture. Active source checks alone cannot establish built-output properties. | Tested the removed 4.0 site. `tests/fixtures/reference-anchors.txt` stays: `tests/site-links.test.js` reads it. #726 names the replacement or gap for each file. |
| removed (#726) | `tests/browser/{choice-helper,chrome-controls,eligibility,hex-swatches,hover-popups,page,portal,ports,recipes,reference-hub,release-comparison,spec-tables,usage}.spec.js` | Root Playwright discovery. Choice, hover and portal still load retired UI modules. Other specs assert portal behavior. | Tested the removed 4.0 site. #726 names the replacement or gap for each file. |
| removed (#726) | `tests/browser/components/{admin-form,button,checkbox,code-editor,decision-alignment,dialog,menu,radio-group,select,table,tabs,text-field}.spec.js` | Root Playwright, plus `coverageOf` in `generators.mjs` probes component filenames for `testImplemented`. | Tested the removed 4.0 site. #726 names the replacement or gap for each file. |
| removed (#726) | `tests/browser/{helpers,tokens}.mjs`, `tests/ui/choice-helper.mjs` | Deferred page/component specs load helpers and tokens. Choice, portal, comparison, usage and recovery use the choice helper. | Tested the removed 4.0 site. #726 names the replacement or gap for each file. |
| KEEP | `tests/evidence-reporter.mjs`, `scripts/lib/evidence.mjs`, `schemas/evidence.mjs`, `tests/evidence-scope.test.js` | Deferred config and active unit test import reporter. Reporter checks scope and subject. Generator emits evidence schema. | Keep invalid-scope rejection, digest freshness and manual protocol rules. |
| KEEP | `tests/browser/{verification,evidence-fixture}.mjs`, `tests/browser/windows-{markdown,search}.spec.js`, `playwright.ui.config.mjs`, `packages/ui/playwright.config.mjs`, `packages/ui/tests/**` | Active `ui-browser`, UI unit tests and selector fixture discovery. | Continue running, including on the replacement branch. |
| KEEP | `tests/*.test.js`, `tests/helpers/**`, port fixtures, native sources and headers | Active package glob, transitive helpers, PowerShell fixtures and Windows compiler inputs. Site source, controls, hex, evidence and release tests remain live. | Migrate assertions before retiring any source they check. Keep all port contracts. |
| KEEP | `scripts/lib/{hex-html,hex-literals,port-presentation,usage,usage-query,usage-generator}.mjs` | Site hooks, unit tests, token clients, release renderer, export and Telegram generators. | Preserve swatches, escaped catalogue links, usage and artifact generation. |
| removed (#746) | `scripts/lib/{css-closure,recipe-css,recipe-generator,recipe-markup,release-rendering,specimen-markup,specimen-fixtures}.mjs`, `schemas/{component,recipe,playground}.mjs` | Served only the 4.x specs, demos, recipes and their rendering. | The shipped components and their browser specs. |
| removed (#746) | `tokens/profiles/{heritage-ansi,extended}.tokens.json`, and every 4.x role and primitive in `tokens/*.tokens.json` | The kit, the site and the nine ports read only 5.0 roles (D-095). | `color.v5.*`, `v5.*` and the few names D-095 keeps. |
| KEEP | `scripts/lib/{release-comparison,task-kit-source}.mjs`, `schemas/release-comparison.mjs` | Compare pinned releases from Git, including the 4.x contracts at those pins. | Keep pin and digest integrity. |
| KEEP | `scripts/lib/{form-builder,form-fields,form-model,patterns,validation-recovery}.mjs` | Form unit tests, pattern validation/generation and recovery views. | Keep model transitions, field rendering and generated contracts. |
| KEEP | `spec/**`, `tokens/**`, `theme.json`, `exports/**`, `schemas/json/**`, `ports/**` | Versioned inputs, installer pins and generated output. Their release version alone is no deletion signal. | Preserve source, schemas, generated bytes and drift checks. |

Before removing a group, rerun the reverse scan on its candidate diff,
check package scripts and lockfile together, regenerate, validate and run the
retained suites and replacement tests. A deferred test or an empty glob is
insufficient evidence for removal.
