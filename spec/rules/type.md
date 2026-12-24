# Type

## type.families

**Rule:** Monospace stack: "Hack Nerd Font", "Hack Nerd Font Mono", the CJK stack, monospace; weights 400 and
700 only (500/600 map to 700). Chinese text uses the system's own Chinese font through the face "J3 CJK" at
110 % size, defined in `fonts.css` without a font file of its own; Chinese line height is 1.6 on the provider
when its language is Chinese and on elements marked with a Chinese `lang`, while components keep their own
line height and caption size. Inter (`--font-sans`) is the only proportional family and is used only for
people's own words: bubble bodies, quoted replies and the chat-list preview line, size-matched to Hack by
x-height, tabular numbers on. Code in a message stays Hack; names, times, ticks and chat chrome stay Hack.
J3BarcodeLabel alone keeps Arial / Microsoft YaHei to match printed carton labels.

**Why:** one voice for the interface, a readable face for what people write.

**Do / Don't:** Do render a message body in Inter. Don't use Inter for UI labels.

**Check:** `tests/fonts.test.js`, `browser/cjk.spec.mjs`.

## type.files

**Rule:** Fonts ship in the repo under `fonts/`: README.md, manifest.json, fonts.css, one folder per family
with LICENSE, ttf/ and woff2/, and one SHA256SUMS. Hack Nerd Font and Inter 4.1 (InterVariable roman and
italic for the web; static 400, 500, 600 and 700 with italics as TTF for installs). Web copies are trimmed
WOFF2, self-hosted, `font-display: swap`, no CDN. One install step for Windows and one for Linux, each safe to
rerun and verified on both systems. All app themes set Hack Nerd Font.

**Why:** agents and installers need the files, not a link.

**Do / Don't:** Do verify the checksum on install. Don't load fonts from a CDN.

**Check:** `tests/fonts.test.js`.

## type.font-guard

**Rule:** A font import into the repo adds font files only (TTF, WOFF2) and their licence, under `fonts/`,
with no file above 3 MB. The manifest, SHA256SUMS and the files agree; each family folder holds its LICENSE
beside the files; `fonts.css` uses only local relative URLs; AGENTS.md carries the one line that fonts live
there. The guard has negative tests (an extra file type, a missing licence, a checksum mismatch, a remote URL)
that must fail.

**Why:** a font import is the easiest place to smuggle a large or foreign file into the repo.

**Do / Don't:** Do update the manifest and sums with the files. Don't link a font from a CDN.

**Check:** `tests/fonts.test.js`.

## type.sizes

**Rule:** Page title 22 px / 1.3; H2 18 px bold; H3 15 px bold; H4 13 px bold (all 1.3); lead 14 px / 1.6;
body 13 px / 1.6; caption 11 px; UI labels and control text 11.5 px; keys 11 px; inline code about 12.6 px;
code blocks, terminal and editor 12 px / 20 px. Headings are never smaller or lighter than body text. These
are the sizes at the reader's default text size: every font size and text line height is written in rem
(approved px / 16), so text follows the reader's setting. The kit never sets the page's root font size.

**Why:** a short scale keeps compact pages readable.

**Do / Don't:** Do use the role sizes. Don't set a one-off font size.

**Check:** `browser/text.spec.mjs`, `browser/prose.spec.mjs`, `tests/v5-token-projection.test.js`.

## type.reading

**Rule:** Every reading area renders through J3Prose. Measure 72 characters, 80 above 1440 px viewports
(`--measure`); code, tables, examples, charts and demos may be wider. J3Prose itself puts 12 px between blocks
and around headings. Docs pages add the page rhythm: an H2 sits 32 px below the previous section, its title
line 8 px under the text and the content 12 px under the line; an H3 has 24 px above and 8 px below, and an H4
or label 16 px above and 6 px below (no space above when it opens a section). Paragraphs 12 px apart, list
items 6 px; list markers sit inside the text column; 4 px grid.

**Why:** a fixed measure and rhythm make long pages easy to read.

**Do / Don't:** Do let examples run wide. Don't stretch paragraphs to the full column.

**Check:** `browser/prose.spec.mjs`; docs page rhythm by review.
