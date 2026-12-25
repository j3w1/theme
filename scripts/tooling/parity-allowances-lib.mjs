// Pure library for A61.1 parity allowance auditing, release-gate checking, and permanent-differences generation.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { closeSync, constants as fsConstants, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync, writeSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  DPRS,
  extractRulings,
  isNamedEntry,
  isNotComparableEntry,
  isOrZeroPin,
  isPassAtZeroPin,
  isRunnerClassPin,
  parseProfileName,
  Refusal,
  repoRoot,
  runnerClassOf,
  snapshotPlainData,
  TEXT_SCALES,
  TOUCH_WIDTH,
  validateComponent,
  WIDTHS,
} from "./parity-lib.mjs";
import { validateFrameList } from "../../site/lib/page-check.mjs";

export const DEFAULT_PARITY_DIR = path.join(repoRoot, "packages/ui/tests/parity");
export const DEFAULT_FRAME_FILE = path.join(repoRoot, "tests/page-allow/_frame.json");
export const DEFAULT_OUT_PATH = path.join(repoRoot, "exports/parity/permanent-differences.md");
export const DEFAULT_REPO = "j3w1/theme";

const USAGE = `Usage: node scripts/tooling/parity-allowances.mjs
  [--dir <packages/ui/tests/parity>] [--out <exports/parity/permanent-differences.md>]
  [--evidence <parity-output-dir>] [--images-out <dir-outside-exports>]
  [--repo <owner/repo>] [--no-write] [--json]`;

const sha256Hex = buf => createHash("sha256").update(buf).digest("hex");

function realish(target) {
  let current = path.resolve(target);
  const rest = [];
  while (!existsSync(current)) {
    rest.unshift(path.basename(current));
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return path.join(realpathSync(current), ...rest);
}

const inside = (child, parent) => {
  const relative = path.relative(parent, child);
  return !(relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative));
};

export function readUiVersion(root = repoRoot) {
  const pkg = JSON.parse(readFileSync(path.join(root, "packages/ui/package.json"), "utf8"));
  if (typeof pkg?.version !== "string" || !pkg.version.trim()) {
    throw new Refusal("packages/ui/package.json is missing a version");
  }
  return pkg.version.trim();
}

export function parseAllowancesArgs(argv, { root = repoRoot } = {}) {
  const options = {
    dir: path.join(root, "packages/ui/tests/parity"),
    out: path.join(root, "exports/parity/permanent-differences.md"),
    evidence: null,
    imagesOut: null,
    repoName: DEFAULT_REPO,
    write: true,
    json: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    const value = () => {
      if (i + 1 >= argv.length || argv[i + 1].startsWith("--")) {
        throw new Refusal(`${flag} needs a value\n${USAGE}`);
      }
      return argv[++i];
    };
    if (flag === "--dir") options.dir = path.resolve(value());
    else if (flag === "--out") options.out = path.resolve(value());
    else if (flag === "--evidence") options.evidence = path.resolve(value());
    else if (flag === "--images-out") options.imagesOut = path.resolve(value());
    else if (flag === "--repo") options.repoName = value();
    else if (flag === "--no-write") options.write = false;
    else if (flag === "--json") options.json = true;
    else throw new Refusal(`Unknown argument ${flag}\n${USAGE}`);
  }
  if (options.imagesOut && !options.evidence) {
    throw new Refusal("--images-out requires --evidence <dir>");
  }
  if (options.imagesOut) {
    const exportsDir = realish(path.join(root, "exports"));
    const resolvedImages = realish(options.imagesOut);
    if (inside(resolvedImages, exportsDir)) {
      throw new Refusal(`--images-out ${resolvedImages} must be outside exports/ (no PNGs in exports/)`);
    }
  }
  return options;
}

/** Extracts comment text from JS source without tripping on string or template literals. */
function extractComments(source) {
  const comments = [];
  let i = 0;
  const n = source.length;
  while (i < n) {
    const ch = source[i];
    const next = source[i + 1];
    if (ch === "/" && next === "/") {
      const start = i + 2;
      i += 2;
      while (i < n && source[i] !== "\n") i++;
      comments.push(source.slice(start, i));
      continue;
    }
    if (ch === "/" && next === "*") {
      const start = i + 2;
      i += 2;
      while (i < n && !(source[i] === "*" && source[i + 1] === "/")) i++;
      comments.push(source.slice(start, i));
      i += 2;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      const quote = ch;
      i++;
      while (i < n && source[i] !== quote) {
        if (source[i] === "\\") i += 2;
        else i++;
      }
      i++;
      continue;
    }
    i++;
  }
  return comments;
}

const COMMENT_ALLOWANCE_RE =
  /\b(?:allow(?:ance|ed)|removal\s+trigger|interim\s+pin|temporary\s+pin|waiv(?:ed|er))\b/i;
const NOT_ALLOW_LISTED_RE =
  /\b(?:no\s+allowance\s+(?:is\s+)?needed|needs?\s+no\s+allow(?:ance|\s+entry)|not\s+allow-?listed|without\s+allow-?listing|no\s+difference\s+is\s+allow-?listed)\b/gi;

/**
 * Flags any affirmative comment-only allowance, removal trigger, interim pin, or waiver in parity descriptions
 * (A61.1). Negation phrases strip only themselves so an earlier negation in a block comment never hides an
 * affirmative allowance later in the same comment, and populated allow[] entries never excuse comment-only ones.
 */
export function scanCommentOnlyAllowances(source, spec, fileLabel = spec?.id ?? "unknown") {
  const hits = [];
  for (const comment of extractComments(source)) {
    const cleaned = comment.replace(NOT_ALLOW_LISTED_RE, " ").trim();
    if (!cleaned) continue;
    if (COMMENT_ALLOWANCE_RE.test(cleaned)) {
      hits.push(`${fileLabel}: comment-only allowance text must live in allow[] ("${cleaned.replace(/\s+/g, " ").slice(0, 120)}")`);
    }
  }
  return hits;
}

const numAsc = (a, b) => a - b;

function countScopeSlots(scope) {
  let profileSlots = 0;
  for (const w of scope.widths) {
    for (const t of scope.touch) {
      if (t && w !== TOUCH_WIDTH) continue;
      profileSlots += scope.dprs.length * scope.scales.length;
    }
  }
  return scope.states.length * profileSlots;
}

function entryKind(entry) {
  if (isNotComparableEntry(entry)) return "not-comparable";
  if (isNamedEntry(entry)) return "named";
  if ("pixels" in entry) return "pixels";
  if ("rectDelta" in entry) return "rectDelta";
  if ("shift" in entry) return "shift";
  return "value";
}

function intersectList(arrayValues, scalarValue, fallbackValues, sortFn = null) {
  let list = arrayValues ? [...arrayValues] : [...fallbackValues];
  if (scalarValue !== undefined) {
    list = list.filter(v => v === scalarValue);
  }
  if (sortFn) list.sort(sortFn);
  return list;
}

function deriveScope(spec, entry, kind) {
  const allStates = Object.keys(spec.states ?? {});
  const scalarState = entry.state && entry.state !== "*" ? entry.state : undefined;
  const states = intersectList(entry.scope?.states, scalarState, allStates);

  if (kind === "pixels") {
    const widths = new Set();
    const dprs = new Set();
    const scales = new Set();
    const touch = new Set();
    for (const name of Object.keys(entry.pixels)) {
      const p = parseProfileName(name);
      if (!p) continue;
      widths.add(p.width);
      dprs.add(p.dpr);
      scales.add(p.scale);
      touch.add(p.touch);
    }
    return {
      component: spec.id,
      states,
      widths: [...widths].sort(numAsc),
      dprs: [...dprs].sort(numAsc),
      scales: [...scales].sort(numAsc),
      touch: [...touch].sort((a, b) => Number(a) - Number(b)),
    };
  }

  const defaultDprs = kind === "rectDelta" ? DPRS.filter(d => !Number.isInteger(d)) : DPRS;
  const widths = intersectList(entry.scope?.widths, entry.width, WIDTHS, numAsc);
  const dprs = intersectList(entry.scope?.dprs, entry.dpr, defaultDprs, numAsc);
  const scales = intersectList(entry.scope?.scales, entry.scale, TEXT_SCALES, numAsc);
  const defaultTouch = widths.includes(TOUCH_WIDTH) ? [false, true] : [false];
  const touch = intersectList(entry.scope?.touch, entry.touch, defaultTouch, (a, b) => Number(a) - Number(b));
  // A191: a state with a pointer limit is captured on that pointer type only, so each state gets its own profiles.
  const perState = states.map(state => {
    const only = spec.states[state]?.pointer?.only;
    return {
      states: [state], dprs, scales,
      widths: only === "touch" ? widths.filter(w => w === TOUCH_WIDTH) : widths,
      touch: only ? touch.filter(t => t === (only === "touch")) : touch,
    };
  }).filter(scope => countScopeSlots(scope) > 0);
  if (!states.some(state => spec.states[state]?.pointer)) return { component: spec.id, states, widths, dprs, scales, touch };
  return {
    component: spec.id,
    states: perState.flatMap(scope => scope.states),
    widths: widths.filter(w => perState.some(scope => scope.widths.includes(w))),
    dprs, scales,
    touch: touch.filter(t => perState.some(scope => scope.touch.includes(t))),
    slots: perState.reduce((sum, scope) => sum + countScopeSlots(scope), 0),
  };
}

function pickRepresentativePin(pins, state) {
  if (!pins.length) return null;
  const preferred = [
    "w1440-dpr1-s1",
    "w1440-dpr1-s2",
    "w1280-dpr1-s1",
    "w1024-dpr1-s1",
    "w1440-dpr1.25-s1",
  ];
  for (const name of preferred) {
    const found = pins.find(p => p.profile === name);
    if (found) return { state, ...found };
  }
  const dpr1 = pins.find(p => parseProfileName(p.profile)?.dpr === 1);
  if (dpr1) return { state, ...dpr1 };
  return { state, ...pins[0] };
}

export function normalizeEntry(spec, entry, fileRel) {
  const kind = entryKind(entry);
  const { slots, ...scope } = deriveScope(spec, entry, kind);
  const rulings = extractRulings(entry.ruling);
  const pins = kind === "pixels"
    ? Object.keys(entry.pixels).sort().map(profile => {
        const pin = entry.pixels[profile];
        if (isRunnerClassPin(pin)) {
          const byRunnerClass = {};
          let repBranch = null;
          for (const cls of Object.keys(pin.byRunnerClass).sort()) {
            const branch = pin.byRunnerClass[cls];
            if (isPassAtZeroPin(branch)) {
              byRunnerClass[cls] = { passAtZero: true };
            } else {
              const norm = {
                v138Size: branch.v138Size,
                kitSize: branch.kitSize,
                v138Sha256: branch.v138Sha256 ?? null,
                kitSha256: branch.kitSha256,
                changed: branch.changed ?? null,
                maxChannelDelta: branch.maxChannelDelta ?? null,
              };
              byRunnerClass[cls] = norm;
              if (!repBranch) repBranch = norm;
            }
          }
          return {
            profile,
            v138Size: repBranch?.v138Size ?? null,
            kitSize: repBranch?.kitSize ?? null,
            v138Sha256: repBranch?.v138Sha256 ?? null,
            kitSha256: repBranch?.kitSha256 ?? null,
            changed: repBranch?.changed ?? null,
            maxChannelDelta: repBranch?.maxChannelDelta ?? null,
            byRunnerClass,
          };
        }
        return {
          profile,
          v138Size: pin.v138Size,
          kitSize: pin.kitSize,
          v138Sha256: pin.v138Sha256 ?? null,
          kitSha256: pin.kitSha256,
          changed: pin.changed ?? null,
          maxChannelDelta: pin.maxChannelDelta ?? null,
          ...(isOrZeroPin(pin) ? { orZero: true } : {}),
        };
      })
    : [];
  const missingV138Sha256Count = pins.filter(p =>
    p.byRunnerClass
      ? Object.values(p.byRunnerClass).some(b => !b.passAtZero && !b.v138Sha256)
      : !p.v138Sha256,
  ).length;
  const count = kind === "pixels"
    ? pins.length
    : entry.count ?? slots ?? countScopeSlots(scope);
  const representative = kind === "pixels"
    ? pickRepresentativePin(pins, scope.states[0] ?? "*")
    : null;
  let detail = null;
  if (kind === "value") detail = { part: entry.part, property: entry.property, v138: entry.v138, kit: entry.kit };
  else if (kind === "rectDelta") detail = { part: entry.part, property: entry.property, rectDelta: entry.rectDelta };
  else if (kind === "shift") detail = { dx: entry.shift.dx, dy: entry.shift.dy };
  else if (kind === "not-comparable") detail = { reason: entry.reason };

  return {
    id: `${spec.id}/${entry.id}`,
    entryId: entry.id,
    file: fileRel.split(path.sep).join("/"),
    component: spec.id,
    componentName: spec.kit.component,
    kind,
    ruling: rulings.join(", ") || entry.ruling,
    rulings,
    rulingText: entry.ruling,
    cause: typeof entry.cause === "string" && entry.cause.trim() ? entry.cause.trim() : null,
    removalTrigger: entry.removalTrigger,
    scope,
    count,
    pins,
    missingV138Sha256Count,
    representative,
    detail,
  };
}

const FRAME_ID = "docs-page-frame";

/** The accepted differences of the docs pages' top bar (A396) and breadcrumb (A491), as entries of the same shape. */
function frameEntries(file, root) {
  const fileRel = inside(file, root) ? path.relative(root, file) : file;
  let list;
  try {
    list = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(`Cannot read ${fileRel}: ${error.message}`);
  }
  return validateFrameList(list, { file: fileRel }).map((entry) => {
    const pins = Object.keys(entry.profiles).sort().map((profile) => {
      const { rect, changed, v138Sha256, kitSha256 } = entry.profiles[profile];
      const size = `${rect[2]}x${rect[3]}`;
      return { profile, v138Size: size, kitSize: size, v138Sha256, kitSha256, changed, maxChannelDelta: null };
    });
    const profiles = pins.map(({ profile }) => parseProfileName(profile));
    const each = (key) => [...new Set(profiles.map((profile) => profile[key]))];
    return {
      id: `${FRAME_ID}/${entry.id}`,
      entryId: entry.id,
      file: fileRel.split(path.sep).join("/"),
      component: FRAME_ID,
      componentName: entry.kind === "box" ? "Docs page breadcrumb" : "Docs page top bar",
      kind: "pixels",
      ruling: entry.ruling,
      rulings: [entry.ruling],
      rulingText: entry.ruling,
      // A532: the two pages whose breadcrumb names differ are part of this one entry.
      cause: [entry.cause.trim(), ...Object.entries(entry.names ?? {}).map(([page, { cause, ruling }]) => `On ${page} (${ruling}): ${cause.trim()}.`)].join(" "),
      removalTrigger: entry.removalTrigger,
      scope: {
        states: ["page"],
        widths: each("width").sort(numAsc),
        dprs: each("dpr").sort(numAsc),
        scales: each("scale").sort(numAsc),
        touch: each("touch").sort(),
      },
      count: pins.length,
      pins,
      missingV138Sha256Count: 0,
      representative: pickRepresentativePin(pins, "page"),
      detail: null,
    };
  });
}

let importNonce = 0;

/** Loads, strictly validates, and normalizes every parity allow entry in `dir`, and those of the frame file. */
export async function collectAllowances({
  dir = DEFAULT_PARITY_DIR,
  root = repoRoot,
  frameFile = path.resolve(dir) === DEFAULT_PARITY_DIR ? DEFAULT_FRAME_FILE : null,
} = {}) {
  const resolvedDir = path.resolve(dir);
  if (!existsSync(resolvedDir) || !statSync(resolvedDir).isDirectory()) {
    throw new Refusal(`Parity directory does not exist: ${resolvedDir}`);
  }
  const files = readdirSync(resolvedDir).filter(f => f.endsWith(".mjs")).sort();
  const entries = [];
  const schemaErrors = [];
  const commentOnlyErrors = [];

  for (const file of files) {
    const id = file.replace(/\.mjs$/, "");
    const fullPath = path.join(resolvedDir, file);
    const fileRel = inside(fullPath, root) ? path.relative(root, fullPath) : fullPath;
    const source = readFileSync(fullPath, "utf8");
    let rawSpec;
    try {
      const url = pathToFileURL(fullPath);
      url.searchParams.set("v", String(++importNonce));
      rawSpec = (await import(url.href)).default;
    } catch (error) {
      schemaErrors.push(`${fileRel}: failed to import (${error.message})`);
      continue;
    }
    let spec;
    try {
      // Single-read immutable snapshot prevents getter/TOCTOU mutations between validation and normalization.
      spec = snapshotPlainData(rawSpec, id);
      validateComponent(spec, id, { strictAllowances: true });
    } catch (error) {
      schemaErrors.push(`${fileRel}: ${error.message}`);
      continue;
    }
    const commentHits = scanCommentOnlyAllowances(source, spec, fileRel);
    commentOnlyErrors.push(...commentHits);
    for (const entry of spec.allow) {
      entries.push(normalizeEntry(spec, entry, fileRel));
    }
  }

  if (frameFile && existsSync(frameFile)) {
    try {
      entries.push(...frameEntries(frameFile, root));
    } catch (error) {
      schemaErrors.push(error.message);
    }
  }

  entries.sort((a, b) => a.component.localeCompare(b.component) || a.entryId.localeCompare(b.entryId));
  return { filesChecked: files.length, entries, schemaErrors, commentOnlyErrors };
}

const REPO_NAME_RE = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;
const GITHUB_REST_TIMEOUT_MS = 15_000;

function redactToken(text, token) {
  const clean = String(text ?? "").trim().split("\n")[0];
  if (!token) return clean;
  return clean.replaceAll(token, "[redacted]");
}

const CLOSED_ISSUE_STATES = new Set(["OPEN", "CLOSED", "UNKNOWN", "ERROR"]);

function normalizeIssueState(rawState) {
  const upper = typeof rawState === "string" ? rawState.trim().toUpperCase() : "";
  return CLOSED_ISSUE_STATES.has(upper) ? upper : "UNKNOWN";
}

function sanitizeIssueResult(result, token) {
  const out = {
    issue: Number.isInteger(result.issue) && result.issue > 0 ? result.issue : null,
    state: normalizeIssueState(result.state),
    title: typeof result.title === "string" ? redactToken(result.title, token) : null,
    url: typeof result.url === "string" ? redactToken(result.url, token) : null,
  };
  if (result.error !== undefined) {
    out.error = redactToken(result.error, token);
  }
  return out;
}

function isValidRepoName(repoName) {
  if (typeof repoName !== "string" || !REPO_NAME_RE.test(repoName)) return false;
  const [owner, repo] = repoName.split("/");
  return owner !== "." && owner !== ".." && repo !== "." && repo !== "..";
}

async function fetchIssueStateRest(issueNumber, { repoName, fetchImpl, env }) {
  const token = String(env?.GH_TOKEN ?? "").trim();
  const safeIssue = Number.isInteger(issueNumber) && issueNumber > 0 ? issueNumber : null;
  if (!isValidRepoName(repoName)) {
    return sanitizeIssueResult(
      { issue: safeIssue, state: "ERROR", title: null, url: null, error: "invalid repo name" },
      token,
    );
  }
  if (safeIssue === null) {
    return sanitizeIssueResult(
      { issue: null, state: "ERROR", title: null, url: null, error: "invalid issue number" },
      token,
    );
  }
  if (typeof fetchImpl !== "function") {
    return sanitizeIssueResult(
      { issue: safeIssue, state: "ERROR", title: null, url: null, error: "gh is absent and fetch is unavailable" },
      token,
    );
  }
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "j3w1-theme-parity-allowances",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const response = await fetchImpl(`https://api.github.com/repos/${repoName}/issues/${safeIssue}`, {
      headers,
      redirect: "error",
      signal: AbortSignal.timeout(GITHUB_REST_TIMEOUT_MS),
    });
    if (!response?.ok) {
      return sanitizeIssueResult(
        { issue: safeIssue, state: "ERROR", title: null, url: null, error: `GitHub REST HTTP ${response?.status ?? "unknown"}` },
        token,
      );
    }
    const parsed = await response.json();
    if (!parsed || typeof parsed !== "object" || typeof parsed.state !== "string" || !parsed.state.trim()) {
      return sanitizeIssueResult(
        { issue: safeIssue, state: "ERROR", title: null, url: null, error: "GitHub REST response missing issue state" },
        token,
      );
    }
    return sanitizeIssueResult(
      {
        issue: safeIssue,
        state: parsed.state,
        title: null,
        url: null,
      },
      token,
    );
  } catch (error) {
    return sanitizeIssueResult(
      {
        issue: safeIssue,
        state: "ERROR",
        title: null,
        url: null,
        error: redactToken(error?.message ?? error, token) || "GitHub REST issue lookup failed",
      },
      token,
    );
  }
}

export async function defaultCheckIssueState(
  issueNumber,
  {
    repoName = DEFAULT_REPO,
    execFile = execFileSync,
    fetchImpl = globalThis.fetch,
    env = process.env,
  } = {},
) {
  const token = String(env?.GH_TOKEN ?? "").trim();
  const safeIssue = Number.isInteger(issueNumber) && issueNumber > 0 ? issueNumber : null;
  try {
    const raw = execFile(
      "gh",
      ["issue", "view", String(issueNumber), "--repo", repoName, "--json", "state,title,url"],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
    const parsed = JSON.parse(raw);
    return sanitizeIssueResult(
      {
        issue: safeIssue,
        state: parsed?.state,
        title: typeof parsed?.title === "string" ? parsed.title : null,
        url: typeof parsed?.url === "string" ? parsed.url : null,
      },
      token,
    );
  } catch (error) {
    if (error?.code === "ENOENT") {
      return fetchIssueStateRest(issueNumber, { repoName, fetchImpl, env });
    }
    const stderr = redactToken(error?.stderr ?? error?.message ?? "", token);
    return sanitizeIssueResult(
      {
        issue: safeIssue,
        state: "ERROR",
        title: null,
        url: null,
        error: stderr || "gh issue view failed",
      },
      token,
    );
  }
}

function findEvidencePair(evidenceDir, entry) {
  const rep = entry.representative;
  const candidates = [
    { baseDir: path.join(evidenceDir, entry.component), dir: path.join(evidenceDir, entry.component, rep.state, rep.profile) },
    { baseDir: evidenceDir, dir: path.join(evidenceDir, rep.state, rep.profile) },
  ];
  for (const { baseDir, dir } of candidates) {
    const v138Path = path.join(dir, "v138.png");
    const kitPath = path.join(dir, "kit.png");
    if (existsSync(v138Path) && existsSync(kitPath)) {
      return { v138Path, kitPath, baseDir };
    }
  }
  return null;
}

function readEvidenceRunnerClass(baseDir) {
  const summaryPath = path.join(baseDir, "summary.json");
  if (!existsSync(summaryPath)) return { runnerClass: null, error: null };
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(summaryPath, "utf8"));
  } catch (error) {
    return { runnerClass: null, error: `unreadable summary.json at ${summaryPath} (${error.message})` };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { runnerClass: null, error: `invalid summary.json at ${summaryPath} (expected JSON object)` };
  }
  const env = parsed.environment;
  if (!env || typeof env !== "object" || Array.isArray(env)) {
    return { runnerClass: null, error: `invalid summary.json at ${summaryPath} (missing environment)` };
  }
  const hasExplicit = Object.hasOwn(env, "runnerClass") && env.runnerClass !== undefined;
  let explicitClass = null;
  if (hasExplicit) {
    explicitClass = typeof env.runnerClass === "string" ? runnerClassOf(env.runnerClass) : null;
    if (!explicitClass) {
      return { runnerClass: null, error: `summary.json at ${summaryPath} has missing or unrecognized environment.runnerClass` };
    }
  }
  const osKernel = Array.isArray(env.os) && typeof env.os[2] === "string" ? env.os[2] : null;
  const osClass = osKernel ? runnerClassOf(osKernel) : null;
  if (explicitClass && osClass && explicitClass !== osClass) {
    return { runnerClass: null, error: `summary.json at ${summaryPath} runnerClass "${explicitClass}" contradicts kernel "${osKernel}"` };
  }
  const resolved = explicitClass ?? osClass;
  if (!resolved) {
    return { runnerClass: null, error: `summary.json at ${summaryPath} records no recognized runner class` };
  }
  return { runnerClass: resolved, error: null };
}

function assertOutsideExports(targetPath, exportsDir, label) {
  const resolved = realish(targetPath);
  if (inside(resolved, exportsDir)) {
    throw new Refusal(`${label} ${resolved} must be outside exports/ (no PNGs in exports/)`);
  }
  return resolved;
}

function writeVerifiedBytesSafe(destDir, filename, bytes, exportsDir) {
  assertOutsideExports(destDir, exportsDir, "--images-out");
  if (existsSync(destDir) && lstatSync(destDir).isSymbolicLink()) {
    throw new Refusal(`--images-out directory ${destDir} must not be a symlink`);
  }
  mkdirSync(destDir, { recursive: true });
  const realDir = realpathSync(destDir);
  if (inside(realDir, exportsDir)) {
    throw new Refusal(`--images-out directory ${destDir} resolves inside exports/ (${realDir})`);
  }
  const destPath = path.join(realDir, filename);
  try {
    if (lstatSync(destPath).isSymbolicLink()) {
      throw new Refusal(`--images-out target ${destPath} must not be a symlink`);
    }
  } catch (error) {
    if (error instanceof Refusal) throw error;
    if (error?.code !== "ENOENT") throw error;
  }
  const flags = fsConstants.O_WRONLY | fsConstants.O_CREAT | fsConstants.O_TRUNC | (fsConstants.O_NOFOLLOW ?? 0);
  const fd = openSync(destPath, flags, 0o644);
  try {
    let offset = 0;
    while (offset < bytes.length) {
      offset += writeSync(fd, bytes, offset, bytes.length - offset);
    }
  } finally {
    closeSync(fd);
  }
  return destPath;
}

export function resolvePairedImages({ permanentEntries, evidenceDir, imagesOutDir, outPath, root = repoRoot }) {
  const resolvedEvidence = path.resolve(evidenceDir);
  if (!existsSync(resolvedEvidence) || !statSync(resolvedEvidence).isDirectory()) {
    throw new Refusal(`--evidence directory does not exist: ${resolvedEvidence}`);
  }
  const exportsDir = realish(path.join(root, "exports"));
  if (imagesOutDir) {
    assertOutsideExports(imagesOutDir, exportsDir, "--images-out");
  }
  const imagesByEntryId = new Map();
  const evidenceErrors = [];
  const mdDir = outPath ? path.dirname(path.resolve(outPath)) : process.cwd();

  for (const entry of permanentEntries) {
    const rep = entry.representative;
    if (!rep) continue;
    const pair = findEvidencePair(resolvedEvidence, entry);
    if (!pair) {
      evidenceErrors.push(`${entry.id}: missing paired evidence PNGs for ${rep.state}/${rep.profile} under ${resolvedEvidence}`);
      continue;
    }
    const v138Bytes = readFileSync(pair.v138Path);
    const kitBytes = readFileSync(pair.kitPath);
    const actualV138 = sha256Hex(v138Bytes);
    const actualKit = sha256Hex(kitBytes);
    let matchedV138 = rep.v138Sha256;
    let matchedKit = rep.kitSha256;
    if (rep.byRunnerClass) {
      const { runnerClass: evidenceRunnerClass, error: summaryError } = readEvidenceRunnerClass(pair.baseDir);
      if (summaryError) {
        evidenceErrors.push(`${entry.id}: ${summaryError}`);
        continue;
      }
      const candidates = evidenceRunnerClass
        ? (Object.hasOwn(rep.byRunnerClass, evidenceRunnerClass) ? [[evidenceRunnerClass, rep.byRunnerClass[evidenceRunnerClass]]] : [])
        : Object.entries(rep.byRunnerClass);
      const match = candidates.find(([, branch]) => !branch.passAtZero && branch.v138Sha256 === actualV138 && branch.kitSha256 === actualKit);
      if (!match) {
        evidenceErrors.push(`${entry.id}: paired PNG SHA-256 mismatch at ${rep.state}/${rep.profile} (got v1.38 ${actualV138}, kit ${actualKit}${evidenceRunnerClass ? ` for runner class ${evidenceRunnerClass}` : ""})`);
        continue;
      }
      matchedV138 = match[1].v138Sha256;
      matchedKit = match[1].kitSha256;
    } else {
      if (![rep.v138Sha256].flat().includes(actualV138)) {
        evidenceErrors.push(`${entry.id}: v1.38 PNG SHA-256 mismatch at ${rep.state}/${rep.profile} (expected ${[rep.v138Sha256].flat().join(" or ")}, got ${actualV138})`);
        continue;
      }
      matchedV138 = actualV138;
      // A291: evidence of an orZero pin may show the form without changed pixels, where both crops are the same.
      if (rep.orZero && actualKit === rep.v138Sha256) matchedKit = actualKit;
      // A386: evidence may show either of two exact kit forms.
      if (Array.isArray(rep.kitSha256) && rep.kitSha256.includes(actualKit)) matchedKit = actualKit;
      if (actualKit !== matchedKit) {
        evidenceErrors.push(`${entry.id}: kit PNG SHA-256 mismatch at ${rep.state}/${rep.profile} (expected ${[rep.kitSha256].flat().join(" or ")}, got ${actualKit})`);
        continue;
      }
    }
    let finalV138 = pair.v138Path;
    let finalKit = pair.kitPath;
    if (imagesOutDir) {
      const compDir = path.join(path.resolve(imagesOutDir), entry.component);
      const base = `${entry.entryId}-${rep.state}-${rep.profile}`;
      // Write the exact in-memory verified buffers directly (no second file read TOCTOU, O_NOFOLLOW symlink guard).
      finalV138 = writeVerifiedBytesSafe(compDir, `${base}-v138.png`, v138Bytes, exportsDir);
      finalKit = writeVerifiedBytesSafe(compDir, `${base}-kit.png`, kitBytes, exportsDir);
    }
    imagesByEntryId.set(entry.id, {
      v138Path: finalV138,
      kitPath: finalKit,
      v138Rel: path.relative(mdDir, finalV138).split(path.sep).join("/"),
      kitRel: path.relative(mdDir, finalKit).split(path.sep).join("/"),
      profile: rep.profile,
      state: rep.state,
      v138Sha256: matchedV138,
      kitSha256: matchedKit,
    });
  }
  return { imagesByEntryId, evidenceErrors };
}

const mdCell = value => String(value ?? "").replaceAll("|", "\\|").replace(/\r?\n/g, " ").trim();

function formatScopeSummary(scope) {
  const states = scope.states.join(", ");
  const widths = scope.widths.length === WIDTHS.length ? "all widths" : `w ${scope.widths.join("/")}`;
  const dprs = scope.dprs.length === DPRS.length ? "all DPRs" : `DPR ${scope.dprs.join("/")}`;
  const scales = scope.scales.length === TEXT_SCALES.length ? "all scales" : `s ${scope.scales.join("/")}`;
  const touch = scope.touch.length === 2 ? "pointer+touch" : scope.touch[0] ? "touch" : "pointer";
  return `states: ${states}; ${widths}; ${dprs}; ${scales}; ${touch}`;
}

function formatPairedColumn(entry, imagesByEntryId) {
  const sometimes = entry.representative?.orZero ? ` · sometimes (${entry.representative.changed} px or 0 px)` : "";
  const img = imagesByEntryId?.get(entry.id);
  if (img) {
    return `![v1.38 ${entry.component} ${img.state} ${img.profile}](${img.v138Rel}) ![kit ${entry.component} ${img.state} ${img.profile}](${img.kitRel}) (\`${img.profile}\`, v1.38 \`${img.v138Sha256}\`, kit \`${img.kitSha256}\`)${sometimes}`;
  }
  if (entry.representative) {
    const r = entry.representative;
    if (r.byRunnerClass) {
      const parts = Object.keys(r.byRunnerClass).sort().map(cls => {
        const b = r.byRunnerClass[cls];
        return b.passAtZero ? `${cls}: pass at 0 px` : `${cls}: v1.38 \`${b.v138Sha256}\` · kit \`${b.kitSha256}\``;
      });
      return `\`${r.state}/${r.profile}\` · ${parts.join(" / ")}`;
    }
    return `\`${r.state}/${r.profile}\` · v1.38 ${[r.v138Sha256].flat().map(form => `\`${form}\``).join(" or ")} · kit ${[r.kitSha256].flat().map(form => `\`${form}\``).join(" or ")}${sometimes}`;
  }
  if (entry.kind === "value" && entry.detail) {
    return `value pin (\`${entry.detail.part}.${entry.detail.property}\`: \`${entry.detail.v138}\` -> \`${entry.detail.kit}\`)`;
  }
  if (entry.kind === "rectDelta" && entry.detail) {
    const delta = entry.detail.rectDelta > 0 ? `+${entry.detail.rectDelta}` : String(entry.detail.rectDelta);
    return `rect delta (\`${entry.detail.part}.${entry.detail.property}\` ${delta} px)`;
  }
  if (entry.kind === "shift" && entry.detail) {
    return `shifted compare (dx=${entry.detail.dx}, dy=${entry.detail.dy}, 0 changed pixels after shift)`;
  }
  if (entry.kind === "not-comparable" && entry.detail) {
    return `not comparable (\`${entry.detail.reason}\`)`;
  }
  return "named allowance (no pinned crops)";
}

/** Deterministic Markdown list of permanent parity differences for j3w1 sign-off (A61.1). */
export function renderPermanentDifferencesMarkdown({ entries, version, imagesByEntryId = new Map() }) {
  const permanent = entries
    .filter(e => e.removalTrigger === "permanent")
    .sort((a, b) => a.component.localeCompare(b.component) || a.entryId.localeCompare(b.entryId));
  const lines = [
    "# Permanent parity differences",
    "",
    `Generated from \`packages/ui/tests/parity/*.mjs\` and \`tests/page-allow/_frame.json\` for \`@j3w1/ui\` \`${version}\` (A61.1).`,
    "",
    // No totals here: a count changes with every entry and conflicts on every merge (#607).
    "Temporary issue-triggered allowances are excluded and block release until their trigger issues close.",
    "",
  ];
  if (!permanent.length) {
    lines.push("No permanent parity differences are declared.", "");
    return lines.join("\n");
  }
  lines.push(
    "| Entry | Component | Ruling | Plain difference | Scope | Count | Paired before / after |",
    "|---|---|---|---|---|---|---|",
  );
  for (const entry of permanent) {
    lines.push(
      `| \`${mdCell(entry.id)}\` | ${mdCell(entry.componentName)} | ${mdCell(entry.ruling)} | ${mdCell(entry.cause ?? entry.rulingText)} | ${mdCell(formatScopeSummary(entry.scope))} | ${entry.count} | ${mdCell(formatPairedColumn(entry, imagesByEntryId))} |`,
    );
  }
  lines.push("");
  return lines.join("\n");
}

/** Runs the full A61.1 allowances check and optionally writes exports/parity/permanent-differences.md. */
export async function runAllowances({
  dir = DEFAULT_PARITY_DIR,
  out = DEFAULT_OUT_PATH,
  evidence = null,
  imagesOut = null,
  repoName = DEFAULT_REPO,
  write = true,
  checkIssueState = defaultCheckIssueState,
  version = readUiVersion(),
  root = repoRoot,
  frameFile = undefined,
} = {}) {
  if (imagesOut && !evidence) {
    throw new Refusal("--images-out requires --evidence <dir>");
  }
  if (imagesOut) {
    const exportsDir = realish(path.join(root, "exports"));
    const resolvedImages = realish(imagesOut);
    if (inside(resolvedImages, exportsDir)) {
      throw new Refusal(`--images-out ${resolvedImages} must be outside exports/ (no PNGs in exports/)`);
    }
  }
  const collected = await collectAllowances({ dir, root, frameFile });
  const { filesChecked, entries, schemaErrors, commentOnlyErrors } = collected;
  const permanentEntries = entries.filter(e => e.removalTrigger === "permanent");
  const temporaryEntries = entries.filter(e => typeof e.removalTrigger === "number");

  const uniqueIssues = [...new Set(temporaryEntries.map(e => e.removalTrigger))].sort(numAsc);
  const triggerByIssue = new Map();
  const triggers = [];
  const openTriggers = [];
  const problems = [...schemaErrors, ...commentOnlyErrors];

  for (const issue of uniqueIssues) {
    let info;
    try {
      info = await checkIssueState(issue, { repoName });
    } catch (error) {
      info = { issue, state: "ERROR", error: String(error?.message ?? error).split("\n")[0] };
    }
    const normalized = {
      issue,
      state: String(info?.state ?? "UNKNOWN").toUpperCase(),
      title: info?.title ?? null,
      url: info?.url ?? null,
      ...(info?.error ? { error: info.error } : {}),
    };
    triggerByIssue.set(issue, normalized);
    triggers.push(normalized);
    if (normalized.state !== "CLOSED") openTriggers.push(normalized);
  }

  for (const entry of temporaryEntries) {
    const info = triggerByIssue.get(entry.removalTrigger);
    if (!info || info.state !== "CLOSED") {
      const detail = info?.error ? `${info.state}: ${info.error}` : (info?.state ?? "UNKNOWN");
      const missingNote = entry.missingV138Sha256Count
        ? ` (${entry.missingV138Sha256Count} pin${entry.missingV138Sha256Count === 1 ? "" : "s"} also missing v138Sha256 pending #${entry.removalTrigger})`
        : "";
      problems.push(`Temporary allowance ${entry.id} (${entry.ruling}) waits on issue #${entry.removalTrigger} (${detail})${missingNote}`);
    } else if (entry.missingV138Sha256Count > 0) {
      problems.push(
        `Allowance ${entry.id} (${entry.ruling}) still has ${entry.missingV138Sha256Count} pin${entry.missingV138Sha256Count === 1 ? "" : "s"} missing v138Sha256 even though trigger issue #${entry.removalTrigger} is CLOSED`,
      );
    }
  }

  let imagesByEntryId = new Map();
  let evidenceErrors = [];
  if (evidence) {
    const resolved = resolvePairedImages({
      // The frame file pins the pixels of a place on a page, not an image file.
      permanentEntries: permanentEntries.filter(({ component }) => component !== FRAME_ID),
      evidenceDir: evidence,
      imagesOutDir: imagesOut,
      outPath: out,
      root,
    });
    imagesByEntryId = resolved.imagesByEntryId;
    evidenceErrors = resolved.evidenceErrors;
    problems.push(...evidenceErrors);
  }

  const canWrite = write && out && schemaErrors.length === 0 && commentOnlyErrors.length === 0 && evidenceErrors.length === 0;
  const markdown = renderPermanentDifferencesMarkdown({ entries, version, imagesByEntryId });
  if (canWrite) {
    mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    writeFileSync(path.resolve(out), markdown, "utf8");
  }

  const pass = problems.length === 0;
  return {
    pass,
    version,
    filesChecked,
    summary: {
      total: entries.length,
      permanent: permanentEntries.length,
      temporary: temporaryEntries.length,
      openTriggers: openTriggers.length,
      schemaErrors: schemaErrors.length,
      commentOnlyErrors: commentOnlyErrors.length,
      evidenceErrors: evidenceErrors.length,
    },
    entries,
    permanentEntries,
    temporaryEntries,
    triggers,
    openTriggers,
    schemaErrors,
    commentOnlyErrors,
    evidenceErrors,
    problems,
    outPath: canWrite ? path.resolve(out) : null,
    markdown,
  };
}
