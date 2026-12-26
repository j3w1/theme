# j3w1 for Antigravity CLI

Use Antigravity CLI 1.6.1 or later on the machine that runs AGY. On SSH,
install there, then choose the terminal palette on the device displaying it.

## Install or update

From the root of a reviewed Git checkout with Node 24 and Git, run

```sh
node setup.mjs --ports antigravity-cli
```

In AGY, run `/theme j3w1` or choose **j3w1** from `/theme`. Setup installs
[the native theme](dist/j3w1.json) at
`~/.gemini/antigravity-cli/themes/j3w1.json`. It leaves settings untouched.
AGY saves your selection as `colorScheme` in its own settings file.
Repeat from a newer checkout to update. An identical file needs no backup.

Installing the JSON does not install the CLI. In an existing Orca terminal,
open `/theme` when idle. If `terminal (current)` is marked, select **j3w1**
and press Enter. Look for `Color scheme set to j3w1`. Other open tabs may
keep their previous choice even after the default is saved.

Without a checkout, use the [AGY import command](https://antigravity.google/docs/themes/?tab=cli)
to fetch the pinned `v5.2.0` release and activate it in one step.

```text
/theme import https://github.com/j3w1/theme/blob/v5.2.0/ports/antigravity-cli/dist/j3w1.json
```

## Check or undo

Check new output in an idle session. Look for rose prose on black,
red links, separate tool labels and readable added and removed words.
Inline code uses v5 terminal red on AGY’s gray fill. This leaves the
sixteen ANSI entries and syntax keywords unchanged. AGY can still draw
Markdown headings in cyan. The file covers 23 UI and 13 syntax colors
plus the cursor. Screen painting is off.
Use [Orca's terminal palette](../orca/README.md#android-and-remote-terminals)
or another j3w1 terminal for the canvas and ANSI colors. Explicit colors in
old output can remain. Check fenced code again in the next fresh session.
Syntax over changed words still needs live verification.

To undo, choose the previous scheme with `/theme`. Restore the backup printed
by setup if it replaced your own file, or remove only the newly installed
`j3w1.json`. No active session needs to be terminated.
