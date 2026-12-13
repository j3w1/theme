---
name: windows-theme-update
description: Apply or verify the j3w1 Windows theme after a Windows update. Use when the owner says “Windows updated, apply the theme” or asks to refresh Full mode on z11.
---

Locate the existing j3w1/theme checkout at C:\Dev\theme on z11. Verify its
Git origin and status. Read ports/windows/UPDATE.md and follow that procedure.
If the installed checkout predates the guide, read it from a reviewed revision
using git show without switching the installed checkout. If no reviewed guide
is available, use ports/windows/README.md and consult the existing theme lead.
Report both the official Test and live Settings Home and real-file Explorer
preview results. Respect the installer’s host checks and recovery ownership.
