# Changesets

Every public change to `@j3w1/ui`, design tokens, or the `j3w1-ui` CLI carries a
changeset in this directory. The theme specification (`theme.json`) and
`@j3w1/ui` (`packages/ui/package.json`) share one release version; when
`pnpm exec changeset version` bumps `packages/ui/package.json`, set the same
version in `theme.json`, the root `package.json`, `VERSION` in
`packages/ui/src/index.ts` and `themeVersion` in every `ports/*/port.json`, and
run `node scripts/generate.mjs --release`.

## Commands

- Record a public change: `pnpm exec changeset add`
- Record a release-prep or non-releasing change: `pnpm exec changeset add --empty`
- Check status against `main`: `pnpm exec changeset status` (or `--since=origin/v5` on `v5` branches)
- Apply pending changesets: `pnpm exec changeset version`

See [docs/release.md](../docs/release.md) for SemVer boundaries and the
tag-only npm trusted-publishing release procedure.
