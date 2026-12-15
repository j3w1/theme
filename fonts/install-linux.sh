#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum --strict -c SHA256SUMS
python3 -c '
import json,hashlib,pathlib
sums={s.split("  ")[1]:s.split("  ")[0] for s in pathlib.Path("SHA256SUMS").read_text().splitlines()}
files={f["path"]:f["sha256"] for family in json.load(open("manifest.json"))["families"] for f in family["files"]}
if not files or files!={k:v for k,v in sums.items() if k.endswith((".ttf",".woff2"))}: raise SystemExit("Font manifest does not match SHA256SUMS")
'
dest="${XDG_DATA_HOME:-$HOME/.local/share}/fonts/j3w1"
mkdir -p "$dest"
for font in */ttf/*.ttf; do
  grep -Fq "  $font" SHA256SUMS || exit 1
  cmp -s "$font" "$dest/$(basename "$font")" || install -m 644 "$font" "$dest/"
done
fc-cache "$dest"
