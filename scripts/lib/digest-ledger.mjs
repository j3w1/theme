import { digestMap, exists, listFiles, readText, stableJson, writeOrCheck } from "./fs.mjs";

const DIGESTS = "exports/digests.json";
/* The one entry read at any commit: the port installers verify it. */
const BRANCH_DIGESTS = ["exports/tokens.resolved.json"];

/* The digest ledger. A release lists every export. Other commits list only
   BRANCH_DIGESTS, because a digest per export puts every pair of branches
   that touch the same export in conflict (#607). Each export is still
   compared with its source by the generator that writes it. */
export const digestLedger = async (manifest, { release = false } = {}) => {
  const files = release ? await listFiles("exports", { filter: (f) => f !== DIGESTS }) : BRANCH_DIGESTS;
  return { schemaVersion: 1, theme: manifest.name, version: manifest.version, algorithm: "sha256 over the file bytes with LF line endings, base64", files: await digestMap(files) };
};

export const digestsGenerator = {
  name: "digests",
  async run({ manifest, check, release = false }) {
    const full = await digestLedger(manifest, { release: true });
    // An exact release ledger stays until an export changes, so a release
    // commit passes the same generate and check as any other commit.
    const keep = release || ((await exists(DIGESTS)) && (await readText(DIGESTS)) === stableJson(full));
    const ledger = keep ? full : await digestLedger(manifest);
    const changed = (await writeOrCheck(DIGESTS, stableJson(ledger), { check })) ? [DIGESTS] : [];
    return { files: [DIGESTS], changed, note: `${Object.keys(ledger.files).length} files${keep ? " (release)" : ""}` };
  },
};
