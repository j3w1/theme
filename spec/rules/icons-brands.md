# Icons and brand marks

## icon.set

**Rule:** One kit icon set: 12 px by default and 14 px in many controls, line drawings in a rose role
(inheriting their holding text or button label at rest; #f4eeee only for selected, hovered, pressed or
contrast-critical filled states); icon drawings may be round (radius 0 is for boxes only). Kit components
bring the icons they use; every other name comes with `app.use(J3w1UI)`. A name that draws nothing warns once
in development builds. Domain icons cover carton, shipping, customs, warehouse, supplier, store, invoice, QR,
yuan, sol, exchange, coin and credit card, plus operations, sourcing platform and trade workflows (container and
barcode are drawn as marks); search tags in English, Spanish and Chinese. `gear` is the default icon for settings
(including `J3SettingsPanel` sections), `coin` is the finance icon (a modern coin with a 3D edge in `currentColor`
and a green `$` from `color.v5.money-in`, readable at rail and 16 px sizes, D-105), `home` is a simple roof-and-walls
house, and `both-ways` is the horizontal double-headed arrow for bidirectional choices. The Peruvian sol symbol is "S/"
(uppercase S plus a slash) everywhere. Icon cards show one preview (a brand swatch only when it differs) and
the usage as one code line with one copy.

**Why:** one set, searchable in the languages its users type.

**Do / Don't:** Do add only missing icons. Don't draw a sol as a dollar sign.

**Check:** `ui/icon.test.ts`, `browser/provider-icon.spec.mjs`.

## icon.brand

**Rule:** Platform, payment and store marks (1688, WeChat, WhatsApp, Taobao, Tmall, Alipay, AliWangwang,
Facebook, Instagram, TikTok, Xiaohongshu, Pinduoduo, JD, Telegram, Yape, Plin, Visa, Mastercard, American
Express, PayPal, Google Play, App Store, Android, iOS, Windows, GitHub and the rest of the payment set) follow
the real logo, some as simplified outlines, letters outlined to paths, and ship as drawn. With "Brand colour"
on they use their brand colours (only on the mark; Tmall uses the theme red); off, they use the single theme
colour, except the black-and-white marks (such as TikTok, Apple, X and GitHub), which are white. AliWangwang
is its classic blue #1675cb. GitHub is the cat mark, distinct from the merge icon. The hover preview and
swatch follow the same mode. J3PlatformMark draws them; an app adds its own marks with `registerMarks`. A
brand name without a registered mark shows a neutral grid glyph. The artwork register in the repo records each
mark's source, version and licence and keeps the Android robot's attribution.

**Why:** people recognise a service by its real mark.

**Do / Don't:** Do record the source of every mark. Don't recolour a mark beyond its official reverse version.

**Check:** `ui/marks.test.ts`, `browser/marks.spec.mjs`.

## icon.j3w1

**Rule:** The j3w1 logo is the stacked "j3 / wi" mark in dark red #98040e, with the dots on the j and the i
also red (never rose), trimmed to its ink, from one traced SVG with straight edges; every raster is rendered
from it. It appears in the top bar, the home hero, the favicon set (ICO 16–256 transparent, PNG 32/192/512,
SVG, an opaque 180 px Apple touch icon on black), the README header and the social image, and as `J3Icon
name="j3w1"`. Never on a tile or with added margin, except the opaque iOS icon.

**Why:** one mark, used the same way everywhere.

**Do / Don't:** Do use the trimmed SVG. Don't pad the mark.

**Check:** review.
