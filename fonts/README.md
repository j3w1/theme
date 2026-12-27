# Theme fonts

Hack Nerd Font sets the interface, reading text and code. Choose Hack Nerd Font Mono for single-cell terminal grids. Inter sets people's messages. Its web face matches Hack’s x-height at the same size.

Chinese text uses the system’s own Chinese font. fonts.css names it J3 CJK and draws it at 110%, so 12 px text shows Chinese at about 13 px. No Chinese font file is included.

Load fonts.css with the adjacent family folders. Web pages use trimmed Hack WOFF2 (`woff2/`) and variable Inter 4.1. The Orca plugin bundles full-glyph Hack Nerd Font WOFF2 (`woff2-full/`) with prompt icons. Desktop apps use full static TTFs. The manifest records sources, licences and checksums.

## Install for your account

Run from the package root. Both installers verify the files and manifest first. Running them again skips identical files.

- Windows in PowerShell — `.\fonts\install-windows.ps1`
- Linux with Python 3 and fontconfig — `sh fonts/install-linux.sh`

Reopen your apps. On Windows sign out and back in for all apps to pick up the fonts.
