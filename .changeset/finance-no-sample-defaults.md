---
"@j3w1/ui": minor
---

Finance components no longer fill a missing prop with sample data. If your app relied on one of these defaults, pass the value yourself.

- `J3FxRate`: `rate`, `asOf`, `source` and `ageMinutes` have no default. Without `rate` the card shows "No rate quoted". The line with bid, ask and spread shows only when you pass both `bid` and `ask`.
- `J3FxConverter`: `rates`, `asOf`, `source`, `ageMinutes` and `feePct` have no default, and `amount` starts at 0. Without a rate for the pair it shows "—" and Convert is off. Without `feePct` no fee is taken and the fee line is left out.
- `J3Watchlist`: `asOf` and `source` have no default. An item without a name shows its code.
- `J3PriceChart`: `title` and `asOf` have no default. Without `title` the accessible name is "Price chart".
- `J3AssetRow`: `name` has no default. Without it the row shows its code.
- `J3Budget`: `limit` and `period` have no default, and `label` is "Budget". Without `limit` the card shows "No budget cap set".
- `J3PnLCalendar`: `month` has no default, and `startOffset` is 0, so day 1 sits under Sunday.
- `J3Reconcile`: without `state` the pair reads "Unmatched", not "Matched", and has no default note.

"As of" and its dot are left out when there is no time. A stale quote without a time reads "⚠ Stale" and its source.
