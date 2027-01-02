# @j3w1/ui 5.8.1 — J3CurrencyCoin brief

Theme 5.8.1 · Finance > Amounts

Import `J3CurrencyCoin` from `@j3w1/ui`.

The currency mark adds no tab stop.

Renders one circular 1:1 currency mark or an overlapping FX pair (base in front with a 2 px canvas cut ring, quote overlapped by −4 px) with role img and a spoken aria-label naming the currency or pair. Size is clamped to 16..48 px (finite negative values clamp to 16 px; omitted, 0 or non-finite values default to 28 px) and stays a fixed-pixel sprite under text scaling so coins keep crisp circular geometry beside scaled text. Known currencies show their symbol on pairs and single coins (CN¥ for yuan and JP¥ for yen so they stay distinct, or their uppercase code on a single coin when showCode is true); empty or omitted codes fall back to USD, while unknown or short non-empty codes are uppercased and sliced up to three characters scaled to fit without clipping (for example XTS renders as XTS and a renders as A). Each currency uses an approved non-direction v5 colour role (green and red are reserved for money direction only; never green, red, orange or purple) with zero literal colours. The coin is chrome, so selection defaults to off unless selectable overrides it.

[Example and API](../components/j3currencycoin.md) · [JSON contract](../contracts/j3currencycoin.json) · [Documentation](https://j3w1.github.io/theme/components/j3currencycoin/)
