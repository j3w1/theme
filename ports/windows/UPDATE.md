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
3. Follow [Install](README.md#install) for the accepted revision and run the
   printed Test. Repeat the update and Test. Check that the journal hash,
   transaction count and installed receipt remain stable on the second pass.
4. Verify Settings Home and Explorer on the actual desktop using the cases
   below. Also check the surfaces affected by each changed package listed in
   [coverage](COVERAGE.md). Save the build, SHA, provider versions, file, expected
   result, observed result and disposition. Distinguish pass, failed, pending
   and known unsupported. Redact account information before sharing evidence.
5. Compare the current installation with the prior receipt. Preserve the capable
   installer, in-progress transactions, original values needed for uninstall and
   registered plugin paths. Run `node scripts/windows/retention.mjs` to inspect
   export ownership, retained installers and shared files. Preserve every
   journal reference. The installer reads an offline export into memory and
   compares its source, version and settings with the managed installation.
   Under the lifecycle lock, an enabled adapter with matching
   version, source digest, compiled artifact, configuration, saved settings and
   desired settings needs no mutation or new export. Changed adapters retain
   independent recovery files written from that snapshot. Source drift or an
   inconsistent snapshot stops the update. The journal records the verified unchanged
   state. Both the installer and inventory validate it against prior ownership.
   Restore -Latest skips that adapter. Uninstall continues through previous
   transactions. When offline recovery recompiles an adapter, validation uses
   its original compilation for historical ownership and its latest receipt for
   current checks. Retained runtimes inspected on the original workstation use
   the same skip before any adapter import or removal.

   Official Test verifies managed state and compatibility. Inventory checks
   the presence of referenced exports and compares available digests. Report
   missing, changed and unknown files separately. Restore -Latest and Uninstall
   were tested with simulated adapters only. Neither ran on the live workstation.
6. Update the current result in COVERAGE.md in place. Keep machine admission
   in host.json and compatibility boundaries in COMPATIBILITY.md. For a retired
   host, check other supported hosts, references, generated outputs and tests
   before removing obsolete prose or files. Historical narrative can be retrieved
   from Git. Deliver through the existing lead with exact-head CI and visual results.

| Required live case | Acceptance |
|---|---|
| Settings Home | Inspect Recommended settings, its header, the currently displayed rows (recommendations change), Cloud storage, dividers and keyboard focus. Compare each flat interior with its designated palette role. A passing Colors page does not cover Home. |
| Explorer empty pane | Confirm the preview pane is visible and inspect the frame and prompt. |
| Explorer code | Select the checkout's package.json. Wait for its recognizable text and inspect the content canvas, gutter, text and scrollbar. |
| Explorer Markdown | Select README.md and wait for a rendered heading and link. Inspect the content background and link. Return to package.json to check switching providers. |
| Other supported previews | Open an actual supported fixture for each affected handler, inspect its frame and preserve the document or image content colors. |
