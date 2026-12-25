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

const SUMMARY = "rc-site-quality-summary.json";
/**
 * The summary of every job, of its newest attempt: after "re-run failed jobs" the jobs that passed keep their report of the
 * attempt before. The download puts a single report straight into the folder, several each into a folder of their own.
 */
export function readSummaries(dir) {
  const read = (file) => JSON.parse(readFileSync(file, "utf8"));
  if (!existsSync(dir)) return [];
  if (existsSync(path.join(dir, SUMMARY))) return [read(path.join(dir, SUMMARY))];
  const newest = new Map();
  for (const name of readdirSync(dir)) {
    const [, attempt, shard] = /-(\d+)-(\d+)$/.exec(name)?.map(Number) ?? [];
    if (!shard) throw new Error(`Not a site quality report: ${name}`);
    if (attempt > (newest.get(shard)?.attempt ?? 0)) newest.set(shard, { attempt, file: path.join(dir, name, SUMMARY) });
  }
  return [...newest.values()].map(({ file }) => read(file));
}

/** The verdict over the whole run. Fewer reports than needed fail it: an unread report is not a passed one. */
export function closeRun(dir, needed) {
  if (!Number.isInteger(needed) || needed < 1) throw new Error("Say how many reports the run must have.");
  const summaries = readSummaries(dir);
  const { count, pass, lines } = describeRepeats(summaries);
  const enough = summaries.length >= needed;
  const head = `Repeated views: ${count} (at most ${MAX_REPEATED_VIEWS}), from ${summaries.length} reports${enough ? "" : `, but ${needed} are needed`}.`;
  return { pass: pass && enough, text: [head, ...lines.map((line) => `- ${line}`)].join("\n") };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { pass, text } = closeRun(process.argv[2] ?? "", Number(process.argv[3]));
  process.stdout.write(`${text}\n`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
  process.exitCode = pass ? 0 : 1;
}
