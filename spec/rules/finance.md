# Finance

## finance.money

**Rule:** J3Money comes in four sizes: row 12 px / 16 px, list 14/18, card 20/24, hero 32/36 (hero tracking
−0.02em), all 700 with tabular figures. One number format everywhere: 1,234,567.89 (comma thousands, no spaces
inside a number), 2.40%, a real minus (−); units keep one space (12 kg, 3.2 MB). Amounts carry sign + colour
(+$1,240.00 green, −$318.50 red, $0.00 neutral, sign before the symbol, no arrow); changes over time carry
arrow + colour with unsigned numbers ("▲ $2,960.00 (2.40%)"); never arrow and sign together. The currency
symbol has the digits' size, weight and colour. Smaller decimals split at the decimal point with the dot in
the small part: 0.72em, 700, the number's own colour at 75 %, never a second hue. The whole-number part never
splits; a headline balance shrinks to fit before anything is cut off. Masked "••••" keeps the width. An
optional currency code is a non-interactive J3Chip unit: font size 0.70em of the digits, never under 11 px or
over 15 px, padding 0.06em 0.32em, line height 1.1, never wrapped away from its value, centred on the digits'
ink within 1.5 px × text scale + one device pixel, the same geometry at every width.

**Why:** money must read exactly and the same everywhere.

**Do / Don't:** Do write −$318.50. Don't write ↓ −$318.50 or 1 234,50.

**Check:** `browser/money.spec.mjs`, `ui/money.test.ts`.

## finance.arrows-coins

**Rule:** Change arrows are solid rounded triangles 0.62em, centred on the digits' middle, 4 px gap; flat = a
dash. Currency coins: an FX pair overlaps with the base in front; labels never clip (a symbol, or the code
shrinks to fit). Finance and movement icons sit in perfect circles (24/32 px), never flattened. Forex style:
dense right-aligned numbers; a change flash that tints the value's background at 22 % of its money colour and
fades back over 600 ms, none under reduced motion; change pills, bid/ask, sparklines; market values show "as
of" freshness and warn after 15 minutes. Finance cards keep one layout at every width: the change pill stays
top-right, meta lines wrap under the title. Kits build on base components: a balance hero is a J3Card.

**Why:** finance UI follows familiar trading conventions in j3w1 colours.

**Do / Don't:** Do centre arrows on digits. Don't flatten a coin.

**Check:** `browser/money.spec.mjs`, `browser/markets.spec.mjs`.

## finance.kit

**Rule:** The Finance kit holds J3Money, J3CurrencyCoin, J3BalanceHero, J3AmountField, J3QuickActions,
J3FxRate, J3FxConverter, J3AssetRow, J3Watchlist, J3TimeRange, J3PriceChart, J3Ledger, J3Reconcile,
J3AllocationSplit, J3CashFlow, J3Budget and J3PnLCalendar. The Finance patterns page shows: a balance hero
with small decimals, a "≈" second currency, today's change and an eye that masks every amount; asset rows
(circle mark, name/code, sparkline, value over change); change pills; time-range chips; a price chart with
area fade, end dot, crosshair and zero-split colour; a key-value stat list; circular quick actions;
transactions grouped by day with day totals; watchlist tabs; a P&L calendar heat map; a budget bar and ring; a
score gauge; "as of" freshness on market values; sticky bottom actions on phones. J3AmountField takes pasted
amounts in the kit's number format; anything else keeps the old amount and shows "Use digits like 1,234.56". A
total never adds different currencies: with a mixed list it shows "—" and "Mixed currencies". Examples use
invented data only.

**Why:** a complete finance set built from the same base.

**Do / Don't:** Do mask every amount with the eye. Don't use real account data in docs.

**Check:** `browser/finance-planning.spec.mjs`, `browser/ledger-reconcile.spec.mjs`,
`browser/balance-hero.spec.mjs`, `browser/markets.spec.mjs`.
