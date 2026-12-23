#!/usr/bin/env node
/* Regenerates every committed artifact derived from the sources, or with
   --check verifies that the committed copies are current. Generated files
   are committed (D-012) so agents can read exports at a tag without building;
   CI runs --check so they cannot drift.

   Order matters: tokens feed contrast and components, components feed docs
   and coverage, everything feeds digests, and README blocks come last. The
   generators share one context: what an earlier generator computed (source
   digest, coverage, contrast pairs, ports) is read by the later ones.

   --only=<name> runs a single generator for a quick local look. Its output
   is not a complete regeneration: the digests are stale until a full run.
   --release writes the full digest ledger a release tag must carry; with
   --check it requires it (docs/release.md). */

import { validateAll } from "./lib/validators.mjs";
import { preflightTokenTables } from "./lib/exports.mjs";
import { GENERATORS } from "./lib/generators.mjs";
import { PORT_EMITTERS } from "./lib/port-artifacts.mjs";

const check = process.argv.includes("--check");
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);

let context;
try {
  // Generation can rebuild absent artifacts; validation and --check still
  // require them. All source manifests, paths and mappings are validated.
  context = await validateAll({ requirePortArtifacts: check, generatedPortFormats: Object.keys(PORT_EMITTERS) });
  preflightTokenTables(context);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
context.check = check;
context.release = process.argv.includes("--release");

let failures = 0;
for (const generator of GENERATORS) {
  if (only && generator.name !== only) continue;
  try {
    const result = await generator.run(context);
    const changed = result?.changed ?? [];
    const orphans = result?.orphans ?? [];
    const note = [result?.note, changed.length ? `${changed.length} ${check ? "stale" : "written"}` : null, orphans.length ? `${orphans.length} orphan${check ? "" : " removed"}` : null].filter(Boolean).join(", ");
    console.log(`${check ? "checked" : "generated"} ${generator.name}${note ? `: ${note}` : ""}`);
    if (check && (changed.length || orphans.length)) {
      failures += 1;
      for (const f of changed) console.error(`  stale: ${f}`);
      for (const f of orphans) console.error(`  orphan: ${f}`);
    }
  } catch (error) {
    failures += 1;
    console.error(`${generator.name}: ${error.message}`);
  }
}
const command = context.release ? "node scripts/generate.mjs --release" : "npm run generate";
if (only && !check) console.error(`only ${only} ran; run ${command} to bring the digests back in line`);
if (check && failures) console.error(`generated files are out of date — run ${command}`);
process.exit(failures ? 1 : 0);
