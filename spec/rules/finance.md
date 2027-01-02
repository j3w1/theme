# Finance

## finance.money

**Rule:** J3Money comes in four sizes: row 12 px / 16 px, list 14/18, card 20/24, hero 32/36 (hero tracking
−0.02em), all 700 with tabular figures. One number format everywhere and in every locale, for money, charts,
counts, inputs and numbers in text: 1,234,567.89 (comma thousands, no spaces inside a number), 2.40%, a real
minus (−); units keep one space (12 kg, 3.2 MB). The provider's locale changes dates, times and sorting, not
numbers. Movements carry sign + colour (+$1,240.00
green, −$318.50 red, $0.00 neutral, sign before the symbol, no arrow); balances and plain totals stay neutral
without a plus, while net totals of movements (a J3Ledger day, J3CashFlow, a J3PnLCalendar month) and the
amount left in J3Budget carry sign and colour; changes over time carry arrow + colour with unsigned numbers
("▲ $2,960.00 (2.40%)"); never arrow and sign together. The currency symbol has the digits' size, weight and
colour. Smaller decimals split at the decimal point with the dot in the small part: 0.72em, 700, a dimmer tone
of the number's own colour, never a second hue. The whole-number part never splits; the balance in
J3BalanceHero shrinks to fit before it scrolls. Masked "••••" keeps the width. An optional currency code is a
small quiet unit chip: font size 0.70em of the digits, never under 11 px or over 15 px, padding 0.06em 0.32em,
line height 1.1, centred on the digits; its text never wraps, and in a narrow column the chip moves below the
figure.

**Why:** money must read exactly and the same everywhere.

**Do / Don't:** Do write −$318.50. Don't write ↓ −$318.50 or 1 234,50.

**Check:** `browser/money.spec.mjs`, `ui/money.test.ts`.

## finance.arrows-coins

**Rule:** Change arrows are solid rounded triangles 0.62em, centred on the digits' middle, with a small gap;
flat = a dash. Currency coins are 16 to 48 px (28 px by default); an FX pair overlaps with the base in front;
labels never clip (a symbol, or the code shrinks to fit). Coins use distinct non-direction roles (never green,
red, orange or purple; green and red appear on money only for direction, D-108) and differ by colour, symbol
(`CN¥` for yuan, `JP¥` for yen, matching `HK$` and `S$`), code and hairline ring. Coins and movement icons sit
in perfect circles, never flattened. Amounts in rows and tables are right-aligned; a share column and tables with mixed currencies
are not. When a live amount changes, J3Money tints its background at 22 % of its money colour, holds it 600 ms
and fades it over 600 ms; J3FxRate tints its whole card instead; no tint under reduced motion. J3FxRate,
J3FxConverter, J3Watchlist, J3PriceChart and, with `asOf`, J3BalanceHero show "as of" freshness; J3FxRate and
J3FxConverter warn by themselves after 15 minutes, the others through `stale`. Finance cards reflow when their
container is narrow, and meta lines wrap under the title. Kits build on base components: J3BalanceHero uses
J3PageHeader inside the card frame.

**Why:** finance UI follows familiar trading conventions in j3w1 colours.

**Do / Don't:** Do centre arrows on digits. Don't flatten a coin.

**Check:** `browser/money.spec.mjs`, `browser/markets.spec.mjs`.

## finance.kit

**Rule:** The Finance kit holds J3Money, J3CurrencyCoin, J3BalanceHero, J3AmountField, J3QuickActions,
J3FxRate, J3FxConverter, J3AssetRow, J3Watchlist, J3TimeRange, J3PriceChart, J3Ledger, J3Reconcile,
J3AllocationSplit, J3CashFlow, J3Budget and J3PnLCalendar. The Finance patterns page shows: a balance hero
with small decimals, a "≈" second currency, today's change and an eye that masks every J3Money amount; asset
rows (circle mark, name/code, sparkline, value over change); change pills; time-range chips; a price chart
with area fade, end dot, crosshair and a colour split at the start price or a given baseline; a key-value stat
list; circular quick actions; transactions grouped by day with day totals; watchlist tabs; a P&L calendar heat
map; a budget bar and ring; a score gauge; "as of" freshness on market values; sticky bottom actions on
phones. J3AmountField and J3FxConverter take pasted amounts in the kit's number format, and in the format
named by `pasteLocale`; anything else, or a text with two readings, keeps the old amount and shows an example
of the right format. In J3AmountField a negative one becomes 0. A total never adds different currencies: with
a mixed list it shows "—", read as "Mixed currencies", and J3Ledger shows one total per currency. A component
never fills in a missing rate, fee, time, source, period or state: it leaves the part out or shows its empty
state. Examples use invented data only.

**Why:** a complete finance set built from the same base.

**Do / Don't:** Do mask every amount on the page with the eye. Don't use real account data in docs.
Don't give a prop a sample value as its default.

**Check:** `browser/finance-planning.spec.mjs`, `browser/ledger-reconcile.spec.mjs`,
`browser/balance-hero.spec.mjs`, `browser/markets.spec.mjs`, `ui/markets.test.ts`,
`ui/finance-planning.test.ts`, `ui/reconcile.test.ts`.
