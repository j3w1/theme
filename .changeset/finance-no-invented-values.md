---
"@j3w1/ui": minor
---

Finance components no longer show a status, day or period that the app did not give. J3Ledger leaves out the status of a row without one ("Recorded" before) and, in a grouped list, puts rows without a day first with no header ("Recent" before). J3PriceChart's `range` and J3TimeRange's `modelValue` have no default ("1M" before), so no range is marked; pass `range="1M"` or `model-value="1M"` to keep it.
