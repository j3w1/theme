---
name: windows-theme-update
description: Apply or verify the j3w1 Windows theme after a Windows update. Use when the owner says “Windows updated, apply the theme” or asks to refresh Full mode.
---

Identify the current Windows host with hostname. Locate its existing checkout
using git rev-parse --show-toplevel, then check the local Dev folder on the
system drive and the user's source and project directories if needed. Verify
the origin is github.com/j3w1/theme and inspect worktrees and local changes.
Use the existing canonical checkout. Resolve ambiguity with the existing
theme lead. Read ports/windows/UPDATE.md and follow that procedure.
If the installed checkout predates the guide, read it from a reviewed revision
using git show without switching the installed checkout. If no reviewed guide
is available, use ports/windows/README.md and consult the existing theme lead.
Report both the official Test and live Settings Home and real-file Explorer
preview results. Respect the installer’s host checks and recovery ownership.
