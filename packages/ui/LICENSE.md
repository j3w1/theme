# Licenses

This repository carries two licenses, split by directory. Third-party and
reference material is listed at the end and is **not** relicensed here.

| Material | License |
| --- | --- |
| Code, schemas, scripts, tests, site source (`packages/`, `apps/`, `scripts/`, `schemas/`, `tests/`, `site/`, `astro.config.mjs`, `playwright.ui.config.mjs`), design tokens (`tokens/`), generated machine exports (`exports/*.json`, `exports/*.css`, `exports/digests.json`), port manifests and generated port artifacts (`ports/**`), templates (`templates/`) | MIT (below) |
| Specification prose and specimens (`docs/**`, `spec/**`, `agents/**`, `README.md`, `AGENTS.md`, `CHANGELOG.md`, `exports/*.md`, `exports/llms.txt`) | [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/) |
| Screenshots and captures under `references/**` | All rights reserved by the repository owner. Reference only; not licensed for reuse or redistribution. |
| Excerpts and catalogue entries pointing at `j3w1/1w3j` and `j3w1/j3w1.github.io` | As licensed in the source repository at the pinned revision. Nothing is relicensed by being catalogued here. |
| Fonts | Hack Nerd Font (MIT + Bitstream Vera, `fonts/hack-nerd-font/LICENSE.md`) and Inter 4.1 (SIL OFL 1.1, `fonts/inter/LICENSE.txt`) are staged under `fonts/` under their upstream licences (see `fonts/SOURCES.md`) and are not bundled inside `@j3w1/ui`. |

The name "j3w1" identifies the owner; this license grants no rights to present
derived work as the owner's own theme release.

## MIT License

Copyright (c) 2026 j3w1

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## CC BY 4.0 (summary)

You may share and adapt the prose and specimens for any purpose, including
commercially, provided you give appropriate credit ("j3w1 UI Theme Spec,
https://github.com/j3w1/theme"), link to the license, and indicate whether
changes were made. Full text: https://creativecommons.org/licenses/by/4.0/legalcode

## Third-party notices

### JsBarcode 3.12.3 (CODE128 auto-mode encoder)

The CODE128 auto-mode encoder in `packages/ui/src/primitives/barcode.ts` is
adapted from JsBarcode 3.12.3 under the MIT License:

Copyright (c) 2016 Johan Lindell (johan@lindell.me)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
