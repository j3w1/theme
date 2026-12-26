#!/usr/bin/env python3
"""Deterministically build (or --check) the Hack Nerd Font web WOFF2 subsets
from the verified upstream TTFs in fonts/hack-nerd-font/ttf/.

Run with fonttools[woff] available, e.g.:
  uv run --with 'fonttools[woff]' python3 scripts/build-hack-woff2.py --check
"""

from __future__ import annotations

import argparse
from hashlib import sha256
from pathlib import Path
import sys
import tempfile

from fontTools import subset
from fontTools.ttLib import TTFont

REPO_ROOT = Path(__file__).resolve().parent.parent
TTF_DIR = REPO_ROOT / "fonts" / "hack-nerd-font" / "ttf"
WOFF2_DIR = REPO_ROOT / "fonts" / "hack-nerd-font" / "woff2"
FULL_WOFF2_DIR = REPO_ROOT / "fonts" / "hack-nerd-font" / "woff2-full"
FULL_WOFF2_FACES = (
    "HackNerdFont-Regular",
    "HackNerdFont-Bold",
    "HackNerdFont-Italic",
    "HackNerdFont-BoldItalic",
)

# Typography, Latin, Greek, Cyrillic, combining marks, math, box drawing,
# and theme-used symbol codepoints (U+27DC).
UNICODE_CODEPOINTS = (
    set(range(0x20, 0x530))
    | set(range(0x1E00, 0x2000))
    | set(range(0x2000, 0x2600))
    | {0x27DC}
)


def digest(path: Path) -> str:
    return sha256(path.read_bytes()).hexdigest()


def subset_ttf_to_woff2(ttf_path: Path, dest_path: Path) -> None:
    font = TTFont(ttf_path, recalcTimestamp=False)
    opts = subset.Options()
    opts.name_IDs = ["*"]
    opts.hinting = True
    subsetter = subset.Subsetter(options=opts)
    subsetter.populate(unicodes=UNICODE_CODEPOINTS.intersection(font.getBestCmap()))
    subsetter.subset(font)
    font.flavor = "woff2"
    font.save(dest_path)


def full_ttf_to_woff2(ttf_path: Path, dest_path: Path) -> None:
    font = TTFont(ttf_path, recalcTimestamp=False)
    font.flavor = "woff2"
    font.save(dest_path)


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--check",
        action="store_true",
        help="Verify committed WOFF2 subsets match fresh builds byte-for-byte.",
    )
    args = parser.parse_args(argv)

    ttfs = sorted(TTF_DIR.glob("*.ttf"))
    if not ttfs:
        print(f"No TTF files found under {TTF_DIR}", file=sys.stderr)
        return 1

    if args.check:
        mismatches = []
        with tempfile.TemporaryDirectory(prefix="j3w1-hack-woff2-") as tmp:
            tmp_dir = Path(tmp)
            for ttf in ttfs:
                expected = WOFF2_DIR / f"{ttf.stem}.woff2"
                if not expected.exists():
                    mismatches.append(f"missing {expected.relative_to(REPO_ROOT)}")
                    continue
                built = tmp_dir / f"{ttf.stem}.woff2"
                subset_ttf_to_woff2(ttf, built)
                if digest(built) != digest(expected):
                    mismatches.append(
                        f"mismatch {expected.relative_to(REPO_ROOT)}: "
                        f"built {digest(built)} != committed {digest(expected)}"
                    )
            for face in FULL_WOFF2_FACES:
                ttf = TTF_DIR / f"{face}.ttf"
                expected = FULL_WOFF2_DIR / f"{face}.woff2"
                if not expected.exists():
                    mismatches.append(f"missing {expected.relative_to(REPO_ROOT)}")
                    continue
                built = tmp_dir / f"{face}.full.woff2"
                full_ttf_to_woff2(ttf, built)
                if digest(built) != digest(expected):
                    mismatches.append(
                        f"mismatch {expected.relative_to(REPO_ROOT)}: "
                        f"built {digest(built)} != committed {digest(expected)}"
                    )
        if mismatches:
            for item in mismatches:
                print(item, file=sys.stderr)
            return 1
        print(
            f"Verified {len(ttfs)} Hack WOFF2 subsets and "
            f"{len(FULL_WOFF2_FACES)} full WOFF2 faces match byte-for-byte."
        )
        return 0

    WOFF2_DIR.mkdir(parents=True, exist_ok=True)
    FULL_WOFF2_DIR.mkdir(parents=True, exist_ok=True)
    for ttf in ttfs:
        dest = WOFF2_DIR / f"{ttf.stem}.woff2"
        subset_ttf_to_woff2(ttf, dest)
        print(f"Wrote {dest.relative_to(REPO_ROOT)} ({dest.stat().st_size} bytes, {digest(dest)[:12]})")
    for face in FULL_WOFF2_FACES:
        ttf = TTF_DIR / f"{face}.ttf"
        dest = FULL_WOFF2_DIR / f"{face}.woff2"
        full_ttf_to_woff2(ttf, dest)
        print(f"Wrote {dest.relative_to(REPO_ROOT)} ({dest.stat().st_size} bytes, {digest(dest)[:12]})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
