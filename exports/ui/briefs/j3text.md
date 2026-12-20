# @j3w1/ui 5.0.0-alpha.0 — J3Text brief

Theme 5.0.0-alpha.0 · Text and content > Text

Import `J3Text` from `@j3w1/ui`.

The text adds no tab stop.

Renders the text in the element its kind names: h1 to h4 for headings, p, strong, small, code, pre or em, else a span, so assistive technology gets the real heading level and emphasis; pick the kind for its meaning, not its size. The default slot replaces text; a number text is shown with grouped digits in the provider locale and a true minus sign, and with neither the text is a dash. It sets no margin. Headings are bold at 1.3 line height: h1 22 px, h2 18 px, h3 15 px, h4 13 px; small is the 11 px caption on a 16 px line; strong is bold, em italic, code and pre use the mono face and pre keeps its spaces and line breaks. Other kinds take their size and line height from where they sit. The normal tone is the rest body in v5 text rose, except that a normal heading (h1 to h4) takes v5 heading, the same ink as bright; violet is v5 violet, and the status tones colour any kind: ok v5 green, warn v5 gold, danger v5 danger, info v5 sky, quiet v5 muted. A J3Status state as the tone takes that state's tone (failed is danger, waiting is warn). Colour adds emphasis only: say a status in the words too. truncate keeps the text on one line and ends it with an ellipsis where its box is narrower, so give it a block or a flex or grid cell to fill, and keep the whole text reachable some other way (a tooltip or a details view). lang marks text in another language. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3text.md) · [JSON contract](../contracts/j3text.json) · [Documentation](https://j3w1.github.io/theme/components/j3text/)
