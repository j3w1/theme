# @j3w1/ui 5.0.0-alpha.0 — J3Money brief

Theme 4.0.0 · Finance > Amounts

Import `J3Money` from `@j3w1/ui`.

The amount adds no tab stop.

Formats a monetary balance or movement in one consistent convention across every locale: comma thousands with no spaces, dot decimals, S/ for Peruvian soles (PEN), a true minus sign (−) and the sign before the currency symbol. Movements never rely on colour alone: inflows carry a + sign in v5 money-in green, outflows a − sign in v5 money-out red, and zero, neutral, balance, category and masked amounts stay neutral in v5 money-neutral without a plus sign; disabled amounts render in v5 money-note at 38 % opacity with aria-disabled. Every figure carries a spoken aria-label (or "masked amount" when masked). Four sizes follow v1.38 on D-061 rem scales with weight 700 and tabular figures: row 12 / 16 px, list 14 / 18 px (default), card 20 / 24 px and hero 32 / 36 px (−0.02em tracking); decimals sit at 0.72em in 75 % of the amount's colour mixed with canvas, aligned to the top on card and hero. code adds a non-interactive unit chip sized with clamp(caption, 0.70em, 15 px) and centred on the digits; masked (or session privacy mode) hides the digits behind width-preserving dots (••••) with aria-hidden on the underlying number. Amount changes flash a 22 % money tint for 600 ms and skip under prefers-reduced-motion or provider motion reduce. At hero size, change renders a J3Status change pill with one directional arrow and unsigned magnitudes (hidden while masked), and sparkline renders a compact SVG trend line. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3money.md) · [JSON contract](../contracts/j3money.json) · [Documentation](https://j3w1.github.io/theme/components/j3money/)
