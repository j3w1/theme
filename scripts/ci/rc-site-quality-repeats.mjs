// The repeated views of a whole site quality run (A537). Each job of the matrix sees only its own pages, so this adds up
// their summaries. Without imports from the repository: the closing job runs it straight after its checkout.
import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** More views than this in need of a repeat are not a flicker: then something else is wrong, and the run fails. */
export const MAX_REPEATED_VIEWS = 10;

/** One line per repeated view: which picture was the pinned one in each attempt, with its count and strongest channel. */
export function describeRepeats(summaries) {
  const views = summaries.flatMap(({ repeatedViews }) => {
    if (!Array.isArray(repeatedViews)) throw new Error("A site quality summary does not say which views were repeated.");
    return repeatedViews;
  });
  const lines = views.map(({ page, view, attempts }) => `${page} ${view}: ${attempts.map(({ changed, maxChannelDelta, v138Exact, siteExact }, i) =>
    `attempt ${i + 1} ${changed} px, delta ${maxChannelDelta}, v1.38 ${v138Exact ? "exact" : "differs"}, site ${siteExact ? "exact" : "differs"}`).join("; ")}`);
  return { count: views.length, pass: views.length <= MAX_REPEATED_VIEWS, lines };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const dir = process.argv[2];
  const files = dir && existsSync(dir) ? readdirSync(dir).map((name) => path.join(dir, name, "rc-site-quality-summary.json")).filter((file) => existsSync(file)) : [];
  const { count, pass, lines } = describeRepeats(files.map((file) => JSON.parse(readFileSync(file, "utf8"))));
  const text = [`Repeated views: ${count} (at most ${MAX_REPEATED_VIEWS}), from ${files.length} reports.`, ...lines.map((line) => `- ${line}`)].join("\n");
  process.stdout.write(`${text}\n`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
  process.exitCode = pass ? 0 : 1;
}
