/* Parsing of spec/*.md: YAML frontmatter and the decision table. */

import { parse as parseYaml } from "yaml";
import { z } from "zod";
import { listFiles, readText } from "./fs.mjs";
import { formatIssues } from "./schema-issues.mjs";
import { docSchema } from "../../schemas/doc.mjs";

export const frontmatterPattern = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/;
export const decisionHeadingPattern = /^## (D-\d{3}) (.+)$/m;

export class SpecError extends Error {}

export const splitFrontmatter = (source, file) => {
  const match = source.match(frontmatterPattern);
  if (!match) throw new SpecError(`${file}: missing YAML frontmatter`);
  let data;
  try {
    data = parseYaml(match[1]);
  } catch (error) {
    throw new SpecError(`${file}: frontmatter is not valid YAML: ${error.message}`);
  }
  return { data, body: match[2] };
};

export const loadDoc = async (file) => {
  const { data, body } = splitFrontmatter(await readText(file), file);
  const parsed = docSchema(z).safeParse(data);
  if (!parsed.success) throw new SpecError(`${file}:\n${formatIssues(parsed.error.issues)}`);
  return { file, ...parsed.data, body };
};

export const listDocs = async () => (await listFiles("spec", { filter: (f) => /^spec\/[a-z-]+\.md$/.test(f) }));

/* Decision table from spec/decisions.md: D-nnn → { title, status, date }. */
export const loadDecisions = async () => {
  const source = await readText("spec/decisions.md");
  const decisions = new Map();
  for (const line of source.split("\n")) {
    const row = line.match(/^\| (D-\d{3}) \| (.+?) \| (proposed|accepted|rejected|superseded) \| (\S+) \| (.+?) \|$/);
    if (row) decisions.set(row[1], { title: row[2], status: row[3], date: row[4], by: row[5] });
  }
  const headings = new Set([...source.matchAll(new RegExp(decisionHeadingPattern.source, "gm"))].map(match => match[1]));
  for (const id of decisions.keys()) {
    if (!headings.has(id)) throw new SpecError(`spec/decisions.md: ${id} is in the table but has no section`);
  }
  return decisions;
};
