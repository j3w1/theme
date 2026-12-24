# Type

## type.families

**Rule:** Monospace stack: "Hack Nerd Font", "Hack Nerd Font Mono", the CJK stack, monospace; weights 400 and
700 only; Hack has no other weight, so 500 and 600 are never written. Chinese text uses the system's own
Chinese font through the face "J3 CJK" at 110 % size, defined in `fonts.css` without a font file of its own;
Chinese line height is 1.6 on the provider when its language is Chinese and on elements marked with a Chinese
`lang`, while components keep their own line height and caption size. Inter (`--font-sans`) is the only
proportional family and is used only for people's own words: bubble bodies, their translations, quoted replies
and the chat-list preview line, size-matched to Hack by x-height, tabular numbers on. Code in a message stays
Hack; names, times, ticks and chrome in the conversation stay Hack. J3BarcodeLabel alone keeps Arial /
Microsoft YaHei to match printed carton labels.

**Why:** one voice for the interface, a readable face for what people write.

**Do / Don't:** Do render a message body in Inter. Don't use Inter for UI labels.

**Check:** `tests/fonts.test.js`, `browser/cjk.spec.mjs`.

## type.files

**Rule:** Fonts ship in the repo under `fonts/`: README.md, manifest.json, fonts.css, one folder for Hack and
one for Inter, each with LICENSE, ttf/ and woff2/, and one SHA256SUMS. Hack Nerd Font and Inter 4.1
(InterVariable roman and italic for the web; static 400, 500, 600 and 700 with italics as TTF for installs).
Web copies are WOFF2 (Hack trimmed, Inter as the variable font), self-hosted, `font-display: swap`, no CDN.
One install step for Windows and one for Linux, each safe to rerun. App themes that set a font set Hack Nerd
Font.

**Why:** agents and installers need the files, not a link.

**Do / Don't:** Do verify the checksum on install. Don't load fonts from a CDN.

**Check:** `tests/fonts.test.js`.

## type.font-guard

**Rule:** A font import into the repo adds font files only (TTF, WOFF2) and their licence, under `fonts/`,
with no file above 3 MB. The manifest, SHA256SUMS and the files agree; each family folder holds its LICENSE
beside the files; `fonts.css` uses only local relative URLs; AGENTS.md carries the one line that fonts live
there. The guard is tested with imports that must fail.

**Why:** a font import is the easiest place to smuggle a large or foreign file into the repo.

**Do / Don't:** Do update the manifest and sums with the files. Don't link a font from a CDN.

**Check:** `tests/fonts.test.js`, `tests/private-material.test.js`.

## type.sizes

**Rule:** Page title 22 px / 1.3; H2 18 px bold; H3 15 px bold; H4 13 px bold (all 1.3); lead 14 px / 1.6;
body 13 px / 1.6; caption 11 px; most UI labels and control text 11.5 px (12 to 14 px in some controls, such
as tabs, checkboxes, links, text areas and number fields); keys 11 px; inline code about 12.6 px; code blocks
and editor 12 px / 20 px; terminal 12 px / 18 px. In reading text and page headers H1 to H4 are never smaller
or lighter than body text; pop-up titles are 13 px bold and the outline's heading is 11 px. These are the
sizes at the reader's default text size: text sizes are written in rem (approved px / 16), so text follows the
reader's setting; coins, chart labels and the barcode are drawings with their own scale. The kit never sets
the page's root font size.

**Why:** a short scale keeps compact pages readable.

**Do / Don't:** Do use the role sizes. Don't set a one-off font size.

**Check:** `browser/text.spec.mjs`, `browser/prose.spec.mjs`, `tests/v5-token-projection.test.js`.

## type.reading

**Rule:** Markdown renders through J3Prose. Measure 72 characters, 80 above 1440 px viewports (`--measure`);
code, tables, examples, charts and demos may be wider. J3Prose usually puts 12 px between paragraphs and
blocks and 6 px between list items; bullets sit inside the text column. Docs pages add the page rhythm: an H2
sits 32 px below the previous section, its title line 8 px under the text and the content 12 px under the
line; an H3 has 24 px above and 8 px below. Some pages are closer: the gallery pages have 26 px between
sections, Scrollbars 24 px, and the API part of the Components overview 12 px above and below an H3.

**Why:** a fixed measure and rhythm make long pages easy to read.

**Do / Don't:** Do let examples run wide. Don't stretch paragraphs to the full column.

**Check:** `browser/prose.spec.mjs`; docs page rhythm by review.
