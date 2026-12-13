# After Windows Update

Use this procedure when the owner says “Windows updated, apply the theme”.
Start in the existing theme checkout. For per-user Codex discovery outside the
repository, copy the [skill](../../skills/windows-theme-update/SKILL.md) to
`~/.agents/skills/windows-theme-update/SKILL.md`.

1. Identify the checkout, origin, clean status, commit and any open theme-lead
   PR. Read the current installer receipt and the Windows build including UBR.
   Check installed app and preview-provider versions against the current
   [compatibility boundary](COMPATIBILITY.md). Record the installed SHA separately
   from a newer proposed SHA. Preserve running transactions and local edits.
2. From the exact reviewed checkout run `node setup.mjs --ports windows --dry-run`.
   On a fingerprint mismatch, report the measured delta to the existing lead.
   Resume Full mode once the specific revision is reviewed and checks are green.
   In parallel, check drift for installed, supported application ports.
3. For an existing Full installation, run the [read-only comparison](#compare-full-installations)
   before updating. If it reports IDENTICAL, keep the installed revision and
   continue to visual verification. Otherwise resolve any failed checks first.
   Follow [Install](README.md#install) for the accepted revision and run the
   printed Test. Repeat the update and Test. Check that the journal hash,
   transaction count and installed receipt remain stable on the second pass.
4. Verify Settings Home and Explorer on the actual desktop using the cases
   below. Also check the surfaces affected by each changed package listed in
   [coverage](COVERAGE.md). Save the build, SHA, provider versions, file, expected
   result, observed result and disposition. Distinguish pass, failed, pending
   and known unsupported. Redact account information before sharing evidence.
5. Compare the current installation with the prior receipt. Preserve the capable
   installer, in-progress transactions, original values needed for uninstall and
   registered plugin paths. Leave ambiguous files in place. Follow the supported
   cleanup lifecycle when available. Today's installer provides no prune action.
6. Update the current result in COVERAGE.md in place. Keep machine admission
   in host.json and compatibility boundaries in COMPATIBILITY.md. For a retired
   host, check other supported hosts, references, generated outputs and tests
   before removing obsolete prose or files. Historical narrative can be retrieved
   from Git. Deliver through the existing lead with exact-head CI and visual results.

## Required live checks

| Required live case | Acceptance |
|---|---|
| Settings Home | Inspect Recommended settings, its header, Sound, Display and Taskbar rows, Cloud storage, dividers and keyboard focus. Compare each flat interior with its designated palette role. A passing Colors page does not cover Home. |
| Explorer empty pane | Confirm the preview pane is visible and inspect the frame and prompt. |
| Explorer code | Select the checkout's package.json. Wait for its recognizable text and inspect the content canvas, gutter, text and scrollbar. |
| Explorer Markdown | Select README.md and wait for a rendered heading and link. Inspect the content background and link. Return to package.json to check switching providers. |
| Other supported previews | Open an actual supported fixture for each affected handler, inspect its frame and preserve the document or image content colors. |

## Compare Full installations

Run this from the clean reviewed candidate in standalone PowerShell 7.4+ with
Node 24. Use the installed Test and candidate Plan from this run only.

```powershell
$revision = git rev-parse HEAD
$state = Join-Path $env:LOCALAPPDATA 'j3w1-theme\windows'
$current = Get-Content -Raw "$state\current.json" | ConvertFrom-Json
if ($current.revision -cnotmatch '^[0-9a-f]{40}$') { throw 'Check installation receipt' }
$installer = Join-Path $state "releases\$($current.revision)\install.ps1"
$testLines = & pwsh -NoProfile -File $installer -Action Test -StateRoot $state
$testExit = $LASTEXITCODE
$planLines = & pwsh -NoProfile -File .\ports\windows\install.ps1 -Action Plan -Mode Full -SourceRoot . -Revision $revision
$planExit = $LASTEXITCODE
if ($testExit -or $planExit) { throw 'Check official Test and Plan output before proceeding' }
$evidence = @{
  candidateRevision = $revision
  testExit = $testExit
  planExit = $planExit
  test = ($testLines | Where-Object { $_ -notmatch '^Test completed\.' } | ConvertFrom-Json)
  plan = ($planLines | ConvertFrom-Json)
}
$evidence | ConvertTo-Json -Depth 40 -Compress | node scripts/windows/preflight.mjs
```

This is advisory. IDENTICAL requires matching manifests, every installed file
digest, a passing Test and a compatible Plan. A revision-only change to the
managed guard shortcut can be ignored while retaining the tested installation.
Keep lock-screen consent and visual checks in scope. DIFFERENT includes
uncertain or unreadable state. Investigate the listed differences and use the
official installer only after compatibility and recovery checks pass.
Test covers managed settings and compatibility. File accounting separately
checks recovery exports. Restore -Latest and Uninstall used simulated adapters
in the upgrade tests. Neither was exercised on the live workstation.
