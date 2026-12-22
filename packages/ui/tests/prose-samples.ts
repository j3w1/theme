// Markdown shared by the J3Prose unit tests and its Chromium fixture.

/** The v1.38 J3Prose usage sample (Usage.vue proseSample). */
export const SAMPLE = "## Packing notes\n\nEvery carton gets **one label** and *one mark*. Read [the label guide](#j3barcodelabel) or the [1688 seller page](https://www.1688.com/).\n\n- Print at `40 × 20 mm`\n- Check the code band\n\n> Labels print 1:1; never scale them.\n\n```shell\npnpm add @j3w1/ui\n```\n\n| Size | Use |\n| --- | --- |\n| 40 × 20 | Product |\n| 100 × 70 | Carton |\n\n> [!warning] Before you print\n> Load the 40 mm roll.";

/** Markdown that tries every way into the DOM v1.38's header and the C2-05 brief name. */
export const HOSTILE = [
  "<script>window.__pwned = 1</script>",
  "<img src=x onerror=\"window.__pwned = 1\"> <iframe src=\"javascript:window.__pwned=1\"></iframe>",
  "<svg onload=\"window.__pwned = 1\"><script>window.__pwned = 1</script></svg> <a href=\"javascript:window.__pwned=1\" onclick=\"window.__pwned=1\">raw</a>",
  "<div style=\"background:url(javascript:alert(1))\" onmouseover=\"window.__pwned=1\">hover</div> <math><mi xlink:href=\"javascript:alert(1)\">m</mi></math>",
  "[js](javascript:window.__pwned=1) [JS](JaVaScRiPt:window.__pwned=1) [data](data:text/html;base64,PHNjcmlwdD4=) [vb](vbscript:msgbox(1))",
  "[edge](\u0000javascript:window.__pwned=1) [inner](java\u0000script:window.__pwned=1) [tab](java\tscript:x) [bell](javascript\u0007:x)",
  "[entity](&#106;avascript:window.__pwned=1) [colon](javascript&colon;window.__pwned=1) [pct](%6Aavascript:x) [net](//evil.example) [back](\\\\evil.example)",
  "[unbalanced](https://a.b/(c) [deep](/a(b(c(d(e))))) [ok](https://en.wikipedia.org/wiki/Code_128_(barcode))",
  "[**`<b onmouseover=x>`**](https://x.y/\"onmouseover=\"alert(1)) and `<script>alert(1)</script>`",
  "> [!constructor] <img src=x onerror=alert(1)>\n> [x](javascript:alert(1))",
  "| <script>a</script> | [x](javascript:alert(1)) |\n| --- | --- |\n| <img src=x onerror=alert(1)> | `<b>` |",
  "```html\" onload=\"alert(1)\n<script>alert(1)</script>\n```",
  "- [x] <input autofocus onfocus=alert(1)>\n- [ ] [t](vbscript:x)",
  ">".repeat(300) + " deep <script>alert(1)</script>",
].join("\n\n");
