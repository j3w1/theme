// Same-origin Web Worker for interruptible native non-u RegExp search (Analyst A118, a9.1).
// Bundled by Vite as a static asset compatible with strict `worker-src 'self'` CSP (no Blob URLs).
interface RegexWorkerQuery {
  source: string;
  effective: string;
  flags: string;
  maxMatches: number;
  maxSteps: number;
  deadlineMs: number;
}

const workerScope = globalThis as unknown as {
  onmessage: ((event: MessageEvent<RegexWorkerQuery>) => void) | null;
  postMessage: (message: { matches: Array<[number, number]>; incomplete: boolean } | { started: true }) => void;
};

workerScope.onmessage = (event: MessageEvent<RegexWorkerQuery>) => {
  const { source, effective, flags, maxMatches, maxSteps, deadlineMs } = event.data;
  const re = new RegExp(effective, flags);
  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  const t0 = now();
  const matches: Array<[number, number]> = [];
  let iterations = 0;
  let incomplete = false;
  let match: RegExpExecArray | null;
  while ((match = re.exec(source)) !== null) {
    iterations += 1;
    if (now() - t0 > deadlineMs) {
      incomplete = true;
      break;
    }
    if (match[0].length === 0) {
      if (re.lastIndex >= source.length) break;
      re.lastIndex += 1;
      if (iterations > maxSteps) {
        incomplete = true;
        break;
      }
      continue;
    }
    if (matches.length >= maxMatches) {
      incomplete = true;
      break;
    }
    matches.push([match.index, match[0].length]);
  }
  if (now() - t0 > deadlineMs) {
    incomplete = true;
  }
  workerScope.postMessage({ matches, incomplete });
};
// The caller's deadline counts from here, not from the fetch and start of this file (#869).
workerScope.postMessage({ started: true });
